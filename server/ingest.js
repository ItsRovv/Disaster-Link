// ──────────────────────────────────────────────────────────────────────────────
// Live hazard ingestion
//
// Public, key-free, official feeds:
//   • USGS Earthquake Hazards Program  — real-time earthquakes around the PH
//   • GDACS (EU/UN)                    — global disaster alerts, filtered to PH
//   • Open-Meteo                       — rainfall, wind, temperature + river
//                                        discharge per municipality
//
// No synthetic events are ever produced here. If a feed is down, the last
// successfully ingested snapshot stays in SQLite and the run is marked failed.
// ──────────────────────────────────────────────────────────────────────────────
import { db } from './db.js';
import { MUNICIPALITIES, MUNICIPALITY_COORDINATES } from '../src/data/constants.js';

const PH_BBOX = { minLat: 4, maxLat: 22, minLon: 114, maxLon: 130 };
const PH_STRICT = { minLat: 5, maxLat: 21, minLon: 116, maxLon: 127 };
const UA = 'DisasterLink/1.0 (Sorsogon civic deployment; local dev)';

const HAZARD_UPSERT = db.prepare(`
  INSERT INTO hazards (id, source, event_type, title, description, severity, lat, lng, place, magnitude, depth_km, url, started_at, fetched_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    title = excluded.title,
    description = excluded.description,
    severity = excluded.severity,
    magnitude = excluded.magnitude,
    url = excluded.url,
    fetched_at = excluded.fetched_at
`);

const RUN_UPSERT = db.prepare(`
  INSERT INTO ingest_runs (source, last_run, ok, message, item_count)
  VALUES (?, ?, ?, ?, ?)
  ON CONFLICT(source) DO UPDATE SET
    last_run = excluded.last_run,
    ok = excluded.ok,
    message = excluded.message,
    item_count = excluded.item_count
`);

function recordRun(source, ok, message, count = 0) {
  RUN_UPSERT.run(source, new Date().toISOString(), ok ? 1 : 0, message, count);
}

async function fetchText(url, timeoutMs = 20000) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: '*/*' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).host}`);
  return res.text();
}

async function fetchJson(url, timeoutMs = 20000) {
  const text = await fetchText(url, timeoutMs);
  return JSON.parse(text);
}

const inBox = (lat, lng, box) =>
  lat >= box.minLat && lat <= box.maxLat && lng >= box.minLon && lng <= box.maxLon;

function severityForMagnitude(mag) {
  if (mag >= 6.5) return 'critical';
  if (mag >= 5.5) return 'high';
  if (mag >= 4.5) return 'medium';
  return 'low';
}

// ── USGS earthquakes ─────────────────────────────────────────────────────────
async function ingestUSGS() {
  const starttime = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const url =
    'https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson' +
    `&starttime=${starttime}&minmagnitude=2.5&orderby=time&limit=300` +
    `&minlatitude=${PH_BBOX.minLat}&maxlatitude=${PH_BBOX.maxLat}` +
    `&minlongitude=${PH_BBOX.minLon}&maxlongitude=${PH_BBOX.maxLon}`;

  const data = await fetchJson(url);
  const features = Array.isArray(data.features) ? data.features : [];
  const now = new Date().toISOString();
  let count = 0;

  for (const feature of features) {
    const [lng, lat, depth] = feature.geometry?.coordinates || [];
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const props = feature.properties || {};
    const mag = Number(props.mag);
    const place = props.place || 'Philippine region';
    const startedAt = new Date(props.time).toISOString();
    const severity = severityForMagnitude(mag);
    const id = `usgs:${feature.id}`;

    HAZARD_UPSERT.run(
      id,
      'usgs',
      'earthquake',
      `M${Number.isFinite(mag) ? mag.toFixed(1) : '?'} earthquake — ${place}`,
      `Recorded by the USGS Earthquake Hazards Program at a depth of ${Number.isFinite(depth) ? Math.round(depth) : '?'} km.`,
      severity,
      lat,
      lng,
      place,
      Number.isFinite(mag) ? mag : null,
      Number.isFinite(depth) ? depth : null,
      props.url || null,
      startedAt,
      now
    );
    count++;

    // Turn significant, fresh, Philippine earthquakes into an official bulletin.
    if (
      Number.isFinite(mag) &&
      mag >= 5 &&
      Date.now() - props.time < 24 * 3600 * 1000 &&
      inBox(lat, lng, PH_STRICT)
    ) {
      const title = `Magnitude ${mag.toFixed(1)} earthquake — ${place}`;
      const content =
        `The USGS Earthquake Hazards Program recorded a magnitude ${mag.toFixed(1)} earthquake ` +
        `at a depth of ${Number.isFinite(depth) ? Math.round(depth) : '?'} km near ${place} ` +
        `(${lat.toFixed(3)}°N, ${lng.toFixed(3)}°E) on ` +
        `${new Date(props.time).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })}. ` +
        `If you felt the shaking: check your home for cracks, stay clear of damaged structures, ` +
        `expect possible aftershocks, and follow PHIVOLCS advisories. ` +
        `This bulletin is generated automatically from the USGS real-time feed.`;

      db.prepare(`
        INSERT OR IGNORE INTO announcements
          (title, content, posted_by, role, priority, calamity_type, affected_areas, source, source_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        title,
        content,
        'USGS Earthquake Hazards Program (automated)',
        'agency',
        mag >= 6 ? 'critical' : 'high',
        'earthquake',
        JSON.stringify([place]),
        'usgs',
        id,
        startedAt
      );
    }
  }

  recordRun('usgs', true, `${count} earthquake events in the past 7 days`, count);
  return count;
}

// ── GDACS global alerts (XML/RSS) ────────────────────────────────────────────
function decodeEntities(value) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function readTag(block, name) {
  const match = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return match ? decodeEntities(match[1].trim()) : null;
}

const GDACS_TYPES = {
  EQ: 'earthquake',
  TC: 'typhoon',
  FL: 'flood',
  WF: 'fire',
  VO: 'volcanic',
};

async function ingestGDACS() {
  const xml = await fetchText('https://www.gdacs.org/xml/rss.xml', 45000);
  const items = xml.split(/<item>/i).slice(1);
  const now = new Date().toISOString();
  let count = 0;

  for (const raw of items) {
    const block = raw.split(/<\/item>/i)[0];
    const code = (readTag(block, 'gdacs:eventtype') || '').toUpperCase();
    const type = GDACS_TYPES[code];
    if (!type) continue;

    const isCurrent = (readTag(block, 'gdacs:iscurrent') || '').toLowerCase();
    if (isCurrent === 'false') continue;

    const point = readTag(block, 'georss:point');
    if (!point) continue;
    const [lat, lng] = point.split(/\s+/).map(Number);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (!inBox(lat, lng, PH_BBOX)) continue;

    const eventId = (readTag(block, 'link') || '').match(/eventid=(\d+)/)?.[1];
    const link = readTag(block, 'link') || null;
    const title = (readTag(block, 'title') || `${type} alert`).replace(/\.$/, '');
    const description = readTag(block, 'description') || null;
    const level = (readTag(block, 'gdacs:alertlevel') || '').toLowerCase();
    const severity = level.includes('red')
      ? 'critical'
      : level.includes('orange')
      ? 'high'
      : level.includes('green')
      ? 'medium'
      : 'low';
    const startedRaw = readTag(block, 'gdacs:fromdate') || readTag(block, 'pubDate');
    const startedAt = startedRaw && !Number.isNaN(Date.parse(startedRaw))
      ? new Date(startedRaw).toISOString()
      : null;

    HAZARD_UPSERT.run(
      `gdacs:${code}:${eventId || `${lat.toFixed(2)},${lng.toFixed(2)}`}`,
      'gdacs',
      type,
      title.slice(0, 220),
      description,
      severity,
      lat,
      lng,
      description?.match(/in ([^,.]+)/)?.[1] || null,
      null,
      null,
      link,
      startedAt,
      now
    );
    count++;
  }

  recordRun('gdacs', true, `${count} active GDACS alerts near the Philippines`, count);
  return count;
}

// ── Open-Meteo weather + river discharge ─────────────────────────────────────
async function ingestWeather() {
  const munis = MUNICIPALITIES.filter((m) => MUNICIPALITY_COORDINATES[m]);
  const lat = munis.map((m) => MUNICIPALITY_COORDINATES[m][0]).join(',');
  const lng = munis.map((m) => MUNICIPALITY_COORDINATES[m][1]).join(',');

  const forecastUrl =
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${lat}&longitude=${lng}` +
    '&current=temperature_2m,precipitation,wind_speed_10m' +
    '&daily=precipitation_sum&timezone=Asia%2FManila&forecast_days=1';

  const floodUrl =
    'https://flood-api.open-meteo.com/v1/flood' +
    `?latitude=${lat}&longitude=${lng}` +
    '&daily=river_discharge_max&forecast_days=1';

  const [forecastRaw, floodRaw] = await Promise.all([
    fetchJson(forecastUrl),
    fetchJson(floodUrl).catch(() => null),
  ]);

  const forecast = Array.isArray(forecastRaw) ? forecastRaw : [forecastRaw];
  const flood = floodRaw == null ? [] : Array.isArray(floodRaw) ? floodRaw : [floodRaw];
  const now = new Date().toISOString();

  const upsert = db.prepare(`
    INSERT INTO weather (municipality, rainfall_mm, rain_24h_mm, wind_kmh, temp_c, river_discharge_max, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(municipality) DO UPDATE SET
      rainfall_mm = excluded.rainfall_mm,
      rain_24h_mm = excluded.rain_24h_mm,
      wind_kmh = excluded.wind_kmh,
      temp_c = excluded.temp_c,
      river_discharge_max = excluded.river_discharge_max,
      updated_at = excluded.updated_at
  `);

  let count = 0;
  munis.forEach((municipality, index) => {
    const point = forecast[index];
    if (!point?.current) return;
    const river = flood[index]?.daily?.river_discharge_max?.[0];
    upsert.run(
      municipality,
      num(point.current.precipitation),
      num(point.daily?.precipitation_sum?.[0]),
      num(point.current.wind_speed_10m),
      num(point.current.temperature_2m),
      num(river),
      now
    );
    count++;
  });

  recordRun('open-meteo', true, `${count} municipalities updated`, count);
  return count;
}

function num(value) {
  return Number.isFinite(value) ? value : null;
}

// ── Runners ──────────────────────────────────────────────────────────────────
export async function runHazards() {
  const [usgs, gdacs] = await Promise.allSettled([ingestUSGS(), ingestGDACS()]);
  if (usgs.status === 'rejected') recordRun('usgs', false, usgs.reason?.message || 'ingest failed');
  if (gdacs.status === 'rejected') recordRun('gdacs', false, gdacs.reason?.message || 'ingest failed');
  return { usgs, gdacs };
}

export async function runWeather() {
  try {
    const count = await ingestWeather();
    return count;
  } catch (error) {
    recordRun('open-meteo', false, error.message || 'ingest failed');
    throw error;
  }
}

/**
 * Kick off ingestion and refresh on a schedule.
 * `onUpdated('hazards' | 'weather')` fires after each successful cycle so the
 * caller can push the fresh snapshot over Socket.IO.
 */
export function startIngestion(onUpdated = () => {}) {
  const everyHazard = 5 * 60 * 1000;
  const everyWeather = 10 * 60 * 1000;

  const tickHazards = () =>
    runHazards()
      .then(() => onUpdated('hazards'))
      .catch((error) => console.error('[ingest] hazards failed:', error.message));

  const tickWeather = () =>
    runWeather()
      .then(() => onUpdated('weather'))
      .catch((error) => console.error('[ingest] weather failed:', error.message));

  tickHazards();
  tickWeather();

  const hazardTimer = setInterval(tickHazards, everyHazard);
  const weatherTimer = setInterval(tickWeather, everyWeather);
  hazardTimer.unref();
  weatherTimer.unref();

  return () => {
    clearInterval(hazardTimer);
    clearInterval(weatherTimer);
  };
}
