// ──────────────────────────────────────────────────────────────────────────────
// SQLite storage for DisasterLink
// Uses Node's built-in node:sqlite driver (Node 22+), no native build step.
// ──────────────────────────────────────────────────────────────────────────────
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const dataDir = path.join(here, 'data');
fs.mkdirSync(dataDir, { recursive: true });

export const dbPath = process.env.DB_PATH || path.join(dataDir, 'disasterlink.db');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'resident',
    municipality  TEXT,
    barangay      TEXT,
    created_at    TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reports (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    type          TEXT NOT NULL,
    title         TEXT NOT NULL,
    description   TEXT NOT NULL,
    location      TEXT NOT NULL,
    municipality  TEXT,
    barangay      TEXT,
    lat           REAL NOT NULL,
    lng           REAL NOT NULL,
    status        TEXT NOT NULL DEFAULT 'unverified',
    priority      TEXT NOT NULL DEFAULT 'medium',
    reported_by   TEXT NOT NULL,
    reporter_role TEXT NOT NULL DEFAULT 'resident',
    user_id       INTEGER REFERENCES users(id),
    upvotes       INTEGER NOT NULL DEFAULT 0,
    image_url     TEXT,
    source        TEXT NOT NULL DEFAULT 'community',
    external_id   TEXT UNIQUE,
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_reports_created ON reports(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_reports_status  ON reports(status);

  CREATE TABLE IF NOT EXISTS report_votes (
    report_id INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    voter     TEXT NOT NULL,
    PRIMARY KEY (report_id, voter)
  );

  CREATE TABLE IF NOT EXISTS announcements (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    title         TEXT NOT NULL,
    content       TEXT NOT NULL,
    posted_by     TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'lgu',
    priority      TEXT NOT NULL DEFAULT 'high',
    calamity_type TEXT,
    typhoon_signal INTEGER,
    affected_areas TEXT NOT NULL DEFAULT '[]',
    source        TEXT NOT NULL DEFAULT 'app',
    source_id     TEXT UNIQUE,
    user_id       INTEGER REFERENCES users(id),
    created_at    TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_announcements_created ON announcements(created_at DESC);

  CREATE TABLE IF NOT EXISTS hazards (
    id          TEXT PRIMARY KEY,
    source      TEXT NOT NULL,
    event_type  TEXT NOT NULL,
    title       TEXT NOT NULL,
    description TEXT,
    severity    TEXT NOT NULL DEFAULT 'medium',
    lat         REAL NOT NULL,
    lng         REAL NOT NULL,
    place       TEXT,
    magnitude   REAL,
    depth_km    REAL,
    url         TEXT,
    started_at  TEXT,
    fetched_at  TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS weather (
    municipality          TEXT PRIMARY KEY,
    rainfall_mm           REAL,
    rain_24h_mm           REAL,
    wind_kmh              REAL,
    temp_c                REAL,
    river_discharge_max   REAL,
    updated_at            TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS ingest_runs (
    source     TEXT PRIMARY KEY,
    last_run   TEXT NOT NULL,
    ok         INTEGER NOT NULL,
    message    TEXT,
    item_count INTEGER NOT NULL DEFAULT 0
  );
`);

export function toUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    municipality: row.municipality,
    barangay: row.barangay,
    createdAt: row.created_at,
  };
}

export function toReport(row) {
  if (!row) return null;
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    description: row.description,
    location: row.location,
    municipality: row.municipality,
    barangay: row.barangay,
    coordinates: [row.lat, row.lng],
    status: row.status,
    priority: row.priority,
    reportedBy: row.reported_by,
    reporterRole: row.reporter_role,
    timestamp: row.created_at,
    updatedAt: row.updated_at,
    upvotes: row.upvotes,
    imageUrl: row.image_url,
    source: row.source,
  };
}

export function toAnnouncement(row) {
  if (!row) return null;
  let affectedAreas = [];
  try { affectedAreas = JSON.parse(row.affected_areas || '[]'); } catch { affectedAreas = []; }
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    postedBy: row.posted_by,
    role: row.role,
    priority: row.priority,
    calamityType: row.calamity_type,
    typhoonSignal: row.typhoon_signal,
    affectedAreas,
    timestamp: row.created_at,
    source: row.source,
  };
}

export function toHazard(row) {
  return {
    id: row.id,
    source: row.source,
    type: row.event_type,
    title: row.title,
    description: row.description,
    severity: row.severity,
    coordinates: [row.lat, row.lng],
    place: row.place,
    magnitude: row.magnitude,
    depthKm: row.depth_km,
    url: row.url,
    startedAt: row.started_at,
    fetchedAt: row.fetched_at,
  };
}
