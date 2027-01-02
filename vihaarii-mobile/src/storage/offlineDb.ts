import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SQLite from 'expo-sqlite';
import type { DownloadedSnapshot, Trip } from '@/models';

const DB_NAME = 'vihaarii_offline.db';
const SCHEMA_VERSION = 1;
const WEB_FALLBACK_KEY = 'vihaarii.offline-snapshots.web.v1';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS meta (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS trip_snapshots (
          trip_id TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          destination TEXT NOT NULL,
          revision INTEGER NOT NULL,
          size_bytes INTEGER NOT NULL,
          saved_at INTEGER NOT NULL,
          schema_version INTEGER NOT NULL,
          payload TEXT NOT NULL
        );
      `);
      await db.runAsync(
        'INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)',
        'schema_version',
        String(SCHEMA_VERSION)
      );
      return db;
    })();
  }
  return dbPromise;
}

function estimateByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

async function readWebSnapshots(): Promise<Record<string, DownloadedSnapshot>> {
  try {
    const raw = await AsyncStorage.getItem(WEB_FALLBACK_KEY);
    return raw ? (JSON.parse(raw) as Record<string, DownloadedSnapshot>) : {};
  } catch {
    return {};
  }
}

export async function listOfflineSnapshots(): Promise<DownloadedSnapshot[]> {
  if (Platform.OS === 'web') {
    const record = await readWebSnapshots();
    return Object.values(record).sort((a, b) => b.savedAt - a.savedAt);
  }
  const db = await getDb();
  const rows = await db.getAllAsync<{
    trip_id: string;
    title: string;
    destination: string;
    revision: number;
    size_bytes: number;
    saved_at: number;
    schema_version: number;
    payload: string;
  }>('SELECT * FROM trip_snapshots ORDER BY saved_at DESC');

  const result: DownloadedSnapshot[] = [];
  for (const row of rows) {
    try {
      const trip = JSON.parse(row.payload) as Trip;
      result.push({
        tripId: row.trip_id,
        title: row.title,
        destination: row.destination,
        revision: row.revision,
        sizeBytes: row.size_bytes,
        savedAt: row.saved_at,
        schemaVersion: row.schema_version,
        trip,
      });
    } catch {
      // Skip corrupted snapshot row rather than crashing offline open.
    }
  }
  return result;
}

/**
 * Atomic snapshot save: validates payload before replacing any previous valid snapshot.
 */
export async function saveOfflineSnapshot(trip: Trip): Promise<DownloadedSnapshot> {
  if (!trip.id || !trip.title) {
    throw new Error('Cannot download an incomplete trip snapshot.');
  }
  const payload = JSON.stringify(trip);
  // Verify round-trip JSON before committing.
  JSON.parse(payload);
  const sizeBytes = estimateByteLength(payload);
  const savedAt = Date.now();

  const snapshot: DownloadedSnapshot = {
    tripId: trip.id,
    title: trip.title,
    destination: trip.destination,
    revision: trip.revision,
    sizeBytes,
    savedAt,
    schemaVersion: SCHEMA_VERSION,
    trip,
  };

  if (Platform.OS === 'web') {
    const current = await readWebSnapshots();
    current[trip.id] = snapshot;
    await AsyncStorage.setItem(WEB_FALLBACK_KEY, JSON.stringify(current));
    return snapshot;
  }

  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      `INSERT OR REPLACE INTO trip_snapshots
       (trip_id, title, destination, revision, size_bytes, saved_at, schema_version, payload)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      trip.id,
      trip.title,
      trip.destination,
      trip.revision,
      sizeBytes,
      savedAt,
      SCHEMA_VERSION,
      payload
    );
  });
  return snapshot;
}

export async function removeOfflineSnapshot(tripId: string): Promise<void> {
  if (Platform.OS === 'web') {
    const current = await readWebSnapshots();
    delete current[tripId];
    await AsyncStorage.setItem(WEB_FALLBACK_KEY, JSON.stringify(current));
    return;
  }
  const db = await getDb();
  await db.runAsync('DELETE FROM trip_snapshots WHERE trip_id = ?', tripId);
}

export async function clearAllOfflineSnapshots(): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(WEB_FALLBACK_KEY);
    return;
  }
  const db = await getDb();
  await db.runAsync('DELETE FROM trip_snapshots');
}

export function formatSnapshotSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
