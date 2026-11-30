// ──────────────────────────────────────────────────────────────────────────────
// DisasterLink API
// Express REST + Socket.IO realtime + SQLite persistence.
// ──────────────────────────────────────────────────────────────────────────────
import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Server as SocketServer } from 'socket.io';
import cors from 'cors';

import { db, toUser, toReport, toAnnouncement, toHazard } from './db.js';
import {
  hashPassword,
  verifyPassword,
  issueToken,
  optionalAuth,
  requireAuth,
  requireRole,
} from './auth.js';
import { startIngestion } from './ingest.js';
import {
  DISASTER_TYPES,
  MUNICIPALITIES,
  CRITICAL_DISASTER_TYPES,
  HIGH_DISASTER_TYPES,
} from '../src/data/constants.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const PORT = Number(process.env.PORT || 4000);

const ROLES = new Set(['resident', 'barangay', 'lgu', 'agency']);
const OFFICIAL_ROLES = new Set(['barangay', 'lgu', 'agency']);
const OFFICIAL_ACCESS_CODE = process.env.OFFICIAL_ACCESS_CODE || 'SORSOGON-DRRM-2026';
const STATUSES = new Set(['unverified', 'verified', 'false_alarm']);
const PRIORITIES = new Set(['critical', 'high', 'medium', 'low']);

const app = express();
const server = http.createServer(app);
const io = new SocketServer(server, {
  cors: { origin: true, credentials: true },
});

app.set('trust proxy', 1);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '2mb' }));
// Populate req.user from the bearer token for every request; role guards build on it.
app.use(optionalAuth);

// ── Small helpers ────────────────────────────────────────────────────────────
const bad = (res, status, error) => res.status(status).json({ error });
const text = (value, max = 2000) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

function derivePriority(type, requested) {
  if (PRIORITIES.has(requested)) return requested;
  if (CRITICAL_DISASTER_TYPES.has(type)) return 'critical';
  if (HIGH_DISASTER_TYPES.has(type)) return 'high';
  return 'medium';
}

const reportQuery = db.prepare('SELECT * FROM reports ORDER BY created_at DESC LIMIT 300');
const announcementQuery = db.prepare('SELECT * FROM announcements ORDER BY created_at DESC LIMIT 100');
const hazardQuery = db.prepare('SELECT * FROM hazards ORDER BY COALESCE(started_at, fetched_at) DESC LIMIT 250');
const weatherQuery = db.prepare('SELECT * FROM weather ORDER BY rainfall_mm DESC');

const snapshot = {
  reports: () => reportQuery.all().map(toReport),
  announcements: () => announcementQuery.all().map(toAnnouncement),
  hazards: () => hazardQuery.all().map(toHazard),
  weather: () =>
    weatherQuery.all().map((row) => ({
      municipality: row.municipality,
      rainfallMm: row.rainfall_mm,
      rain24hMm: row.rain_24h_mm,
      windKmh: row.wind_kmh,
      tempC: row.temp_c,
      riverDischargeMax: row.river_discharge_max,
      updatedAt: row.updated_at,
    })),
};

function reportById(id) {
  return toReport(db.prepare('SELECT * FROM reports WHERE id = ?').get(id));
}

// Simple in-memory throttle for anonymous report submissions.
const reportHits = new Map();
function reportRateLimited(ip) {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const hits = (reportHits.get(ip) || []).filter((t) => now - t < windowMs);
  if (hits.length >= 30) return true;
  hits.push(now);
  reportHits.set(ip, hits);
  return false;
}

// ── Health & bootstrap ───────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'disasterlink-api',
    time: new Date().toISOString(),
    database: { reports: db.prepare('SELECT COUNT(*) c FROM reports').get().c },
    realtime: io.engine.clientsCount,
  });
});

app.get('/api/bootstrap', (_req, res) => {
  res.json({
    reports: snapshot.reports(),
    announcements: snapshot.announcements(),
    hazards: snapshot.hazards(),
    weather: snapshot.weather(),
    feeds: db.prepare('SELECT * FROM ingest_runs ORDER BY source').all(),
    serverTime: new Date().toISOString(),
  });
});

app.get('/api/feeds/status', (_req, res) => {
  res.json({
    feeds: db.prepare('SELECT * FROM ingest_runs ORDER BY source').all(),
    hazards: db.prepare('SELECT COUNT(*) c FROM hazards').get().c,
  });
});

// ── Auth ─────────────────────────────────────────────────────────────────────
app.post('/api/auth/register', async (req, res, next) => {
  try {
    const name = text(req.body?.name, 80);
    const email = text(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const role = ROLES.has(req.body?.role) ? req.body.role : 'resident';
    const municipality = MUNICIPALITIES.includes(req.body?.municipality)
      ? req.body.municipality
      : null;
    const barangay = text(req.body?.barangay, 80) || null;
    const officialCode = text(req.body?.officialCode, 80);

    if (name.length < 2) return bad(res, 400, 'Enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad(res, 400, 'Enter a valid email address.');
    if (password.length < 8) return bad(res, 400, 'Password must be at least 8 characters.');
    if (OFFICIAL_ROLES.has(role) && officialCode !== OFFICIAL_ACCESS_CODE) {
      return bad(res, 403, 'Official accounts require a valid office access code.');
    }

    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (exists) return bad(res, 409, 'An account with that email already exists.');

    const hash = await hashPassword(password);
    const info = db
      .prepare(`
        INSERT INTO users (name, email, password_hash, role, municipality, barangay, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(name, email, hash, role, municipality, barangay, new Date().toISOString());

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(info.lastInsertRowid));
    res.status(201).json({ token: issueToken(user), user: toUser(user) });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const email = text(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return bad(res, 401, 'Incorrect email or password.');
    }
    res.json({ token: issueToken(user), user: toUser(user) });
  } catch (error) {
    next(error);
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: toUser(req.user) });
});

// ── Reports ──────────────────────────────────────────────────────────────────
app.get('/api/reports', (_req, res) => {
  res.json({ reports: snapshot.reports() });
});

app.post('/api/reports', optionalAuth, (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (!req.user && reportRateLimited(ip)) {
    return bad(res, 429, 'Too many reports from this connection. Please try again later.');
  }

  const body = req.body || {};
  const type = Object.prototype.hasOwnProperty.call(DISASTER_TYPES, body.type) ? body.type : null;
  const title = text(body.title, 140);
  const description = text(body.description, 4000);
  const municipality = MUNICIPALITIES.includes(body.municipality) ? body.municipality : null;
  const barangay = text(body.barangay, 80) || null;
  const location =
    text(body.location, 200) ||
    [barangay, municipality].filter(Boolean).join(', ');

  const [rawLat, rawLng] = Array.isArray(body.coordinates) ? body.coordinates : [];
  const lat = Number(rawLat);
  const lng = Number(rawLng);

  if (!type) return bad(res, 400, 'Choose a valid incident type.');
  if (title.length < 3) return bad(res, 400, 'Give the report a short title.');
  if (description.length < 5) return bad(res, 400, 'Describe what is happening.');
  if (!municipality) return bad(res, 400, 'Choose a municipality.');
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return bad(res, 400, 'Pin the incident location on the map.');
  if (lat < 4 || lat > 22 || lng < 114 || lng > 130) {
    return bad(res, 400, 'The pinned location is outside the monitored area.');
  }

  const now = new Date().toISOString();
  const reportedBy = req.user ? req.user.name : text(body.reportedBy, 80) || 'Anonymous';
  const reporterRole = req.user ? req.user.role : 'resident';

  const info = db
    .prepare(`
      INSERT INTO reports
        (type, title, description, location, municipality, barangay, lat, lng, status, priority,
         reported_by, reporter_role, user_id, upvotes, image_url, source, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'unverified', ?, ?, ?, ?, 0, ?, 'community', ?, ?)
    `)
    .run(
      type,
      title,
      description,
      location,
      municipality,
      barangay,
      lat,
      lng,
      derivePriority(type, body.priority),
      reportedBy,
      reporterRole,
      req.user?.id ?? null,
      text(body.imageUrl, 500) || null,
      now,
      now
    );

  const report = reportById(Number(info.lastInsertRowid));
  io.emit('report:new', report);
  res.status(201).json({ report });
});

app.patch('/api/reports/:id/status', requireRole('barangay', 'lgu', 'agency'), (req, res) => {
  const id = Number(req.params.id);
  const status = req.body?.status;
  if (!STATUSES.has(status)) return bad(res, 400, 'Unknown status.');
  if (!db.prepare('SELECT id FROM reports WHERE id = ?').get(id)) return bad(res, 404, 'Report not found.');

  db.prepare('UPDATE reports SET status = ?, updated_at = ? WHERE id = ?').run(
    status,
    new Date().toISOString(),
    id
  );
  const report = reportById(id);
  io.emit('report:updated', report);
  res.json({ report });
});

app.post('/api/reports/:id/vote', optionalAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM reports WHERE id = ?').get(id)) return bad(res, 404, 'Report not found.');

  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const voter = req.user
    ? `user:${req.user.id}`
    : `ip:${crypto.createHash('sha256').update(ip).digest('hex').slice(0, 24)}`;

  db.prepare('INSERT OR IGNORE INTO report_votes (report_id, voter) VALUES (?, ?)').run(id, voter);
  const upvotes = db.prepare('SELECT COUNT(*) c FROM report_votes WHERE report_id = ?').get(id).c;
  db.prepare('UPDATE reports SET upvotes = ? WHERE id = ?').run(upvotes, id);

  const report = reportById(id);
  io.emit('report:updated', report);
  res.json({ report });
});

// ── Announcements ────────────────────────────────────────────────────────────
app.get('/api/announcements', (_req, res) => {
  res.json({ announcements: snapshot.announcements() });
});

app.post(
  '/api/announcements',
  requireRole('barangay', 'lgu', 'agency'),
  (req, res) => {
    const body = req.body || {};
    const title = text(body.title, 160);
    const content = text(body.content, 6000);
    if (title.length < 4) return bad(res, 400, 'Add a headline for the announcement.');
    if (content.length < 10) return bad(res, 400, 'Write the announcement body.');

    const priority = PRIORITIES.has(body.priority) ? body.priority : 'high';
    const calamityType = Object.prototype.hasOwnProperty.call(DISASTER_TYPES, body.calamityType)
      ? body.calamityType
      : null;
    const affectedAreas = Array.isArray(body.affectedAreas)
      ? body.affectedAreas.map((area) => text(area, 80)).filter(Boolean).slice(0, 30)
      : [];
    const typhoonSignal = Number.isFinite(Number(body.typhoonSignal))
      ? Number(body.typhoonSignal)
      : null;

    const info = db
      .prepare(`
        INSERT INTO announcements
          (title, content, posted_by, role, priority, calamity_type, typhoon_signal,
           affected_areas, source, user_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'app', ?, ?)
      `)
      .run(
        title,
        content,
        req.user.name,
        req.user.role,
        priority,
        calamityType,
        typhoonSignal,
        JSON.stringify(affectedAreas),
        req.user.id,
        new Date().toISOString()
      );

    const announcement = toAnnouncement(
      db.prepare('SELECT * FROM announcements WHERE id = ?').get(Number(info.lastInsertRowid))
    );
    io.emit('announcement:new', announcement);
    res.status(201).json({ announcement });
  }
);

// ── Live hazard / weather snapshots ──────────────────────────────────────────
app.get('/api/hazards', (_req, res) => {
  res.json({
    hazards: snapshot.hazards(),
    feeds: db.prepare('SELECT * FROM ingest_runs ORDER BY source').all(),
  });
});

app.get('/api/weather', (_req, res) => {
  res.json({ weather: snapshot.weather() });
});

// ── Realtime ─────────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  socket.emit('bootstrap', {
    reports: snapshot.reports(),
    announcements: snapshot.announcements(),
    hazards: snapshot.hazards(),
    weather: snapshot.weather(),
    serverTime: new Date().toISOString(),
  });
});

startIngestion((kind) => {
  if (kind === 'hazards') io.emit('hazards:updated', snapshot.hazards());
  if (kind === 'weather') io.emit('weather:updated', snapshot.weather());
});

// ── Static production build (optional) ───────────────────────────────────────
const distDir = path.join(root, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^\/(?!api\/|socket\.io\/).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((_req, res) => res.status(404).json({ error: 'Not found.' }));

app.use((error, _req, res, _next) => {
  console.error('[api]', error);
  res.status(500).json({ error: 'Internal server error.' });
});

server.listen(PORT, () => {
  console.log(`[api] DisasterLink API listening on http://localhost:${PORT}`);
  console.log(`[api] REST /api · realtime Socket.IO /socket.io`);
});
