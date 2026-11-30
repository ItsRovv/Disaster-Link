// ──────────────────────────────────────────────────────────────────────────────
// Map configuration: 2026 basemaps with a monthly refresh key, plus the Windy
// weather overlay (official embed widget — no API key required).
// ──────────────────────────────────────────────────────────────────────────────

const now = new Date();

/** Current year, used in labels and attribution so the map never reads stale. */
export const IMAGERY_YEAR = now.getFullYear();

/**
 * Version key that changes on the first day of every month. It is appended to
 * the satellite tile URL, so browsers and the tile CDN request fresh imagery
 * each month instead of reusing cached tiles from a previous month.
 */
export const IMAGERY_VERSION = `${IMAGERY_YEAR}-${String(now.getMonth() + 1).padStart(2, '0')}`;

export const IMAGERY = {
  provider: 'Esri World Imagery',
  year: IMAGERY_YEAR,
  version: IMAGERY_VERSION,
  monthLabel: now.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' }),
};

export const BASEMAPS = {
  street: {
    label: 'Street',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
  satellite: {
    label: 'Satellite',
    // Esri refreshes World Imagery continuously; the monthly version key forces
    // clients to pick up the newest published mosaic.
    url: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?v=${IMAGERY_VERSION}`,
    attribution: `Tiles &copy; Esri, Maxar, Earthstar Geographics &middot; ${IMAGERY_YEAR} imagery`,
  },
  topo: {
    label: 'Terrain',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM &middot; style &copy; OpenTopoMap',
  },
};

// ── Windy ────────────────────────────────────────────────────────────────────
// The embed widget renders Windy's live ECMWF model (wind, rain, temperature,
// clouds, waves). Windy's data APIs require a key; the widget is the supported
// no-key integration and is what we use for visual weather analysis.
export const WINDY_CENTER = { lat: 12.85, lon: 123.98, zoom: 8 };

export const WINDY_OVERLAYS = [
  { id: 'wind', label: 'Wind' },
  { id: 'rain', label: 'Rain' },
  { id: 'temp', label: 'Temperature' },
  { id: 'clouds', label: 'Clouds' },
  { id: 'waves', label: 'Waves' },
];

export function windyEmbedUrl(overlay = 'wind', { width = 560, height = 320 } = {}) {
  const params = new URLSearchParams({
    lat: String(WINDY_CENTER.lat),
    lon: String(WINDY_CENTER.lon),
    detailLat: String(WINDY_CENTER.lat),
    detailLon: String(WINDY_CENTER.lon),
    width: String(width),
    height: String(height),
    zoom: String(WINDY_CENTER.zoom),
    level: 'surface',
    overlay,
    product: 'ecmwf',
    menu: '',
    message: '',
    marker: 'true',
    calendar: 'now',
    pressure: '',
    type: 'map',
    location: 'coordinates',
    detail: 'true',
    metricWind: 'km/h',
    metricTemp: '°C',
    metricRain: 'mm',
    radarRange: '-1',
  });
  return `https://embed.windy.com/embed2.html?${params.toString()}`;
}

export const WINDY_SITE_URL = `https://www.windy.com/?${WINDY_CENTER.lat},${WINDY_CENTER.lon},${WINDY_CENTER.zoom}`;
