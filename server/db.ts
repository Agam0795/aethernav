import { MongoClient, Db, Collection } from 'mongodb';

let client: MongoClient | null = null;
let db: Db | null = null;
let lastConnectError: string | null = null;
let isConnecting = false;

export interface DbStatus {
  configured: boolean;
  connected: boolean;
  database: string;
  error?: string;
}

export function getDbName(): string {
  return process.env.MONGODB_DB_NAME || 'aethernav';
}

function sanitizeErrorMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || 'Connection failed');
  // Strip any accidental connection URI or credentials from error strings
  return msg.replace(/mongodb(\+srv)?:\/\/[^@\s]+@/gi, 'mongodb$1://<redacted>@').slice(0, 240);
}

export async function connectMongo(): Promise<Db | null> {
  const uri = process.env.MONGODB_URI;
  if (!uri || !uri.trim()) {
    lastConnectError = 'MONGODB_URI is not configured.';
    return null;
  }

  if (db) return db;
  if (isConnecting) return null;

  isConnecting = true;
  try {
    const nextClient = new MongoClient(uri.trim(), {
      serverSelectionTimeoutMS: 6000,
      connectTimeoutMS: 6000,
      maxPoolSize: 10,
    });
    await nextClient.connect();
    const dbName = getDbName();
    await nextClient.db(dbName).command({ ping: 1 });
    client = nextClient;
    db = nextClient.db(dbName);
    lastConnectError = null;
    console.log(`MongoDB Atlas connected (database: ${dbName})`);
    return db;
  } catch (err) {
    lastConnectError = sanitizeErrorMessage(err);
    console.warn(`MongoDB Atlas unavailable (${lastConnectError}). Continuing with browser localStorage fallback.`);
    return null;
  } finally {
    isConnecting = false;
  }
}

export async function getDb(): Promise<Db | null> {
  if (db) return db;
  return connectMongo();
}

export async function getDbStatus(): Promise<DbStatus> {
  const configured = Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim());
  const database = getDbName();
  if (!configured) {
    return { configured: false, connected: false, database, error: 'MONGODB_URI is not configured.' };
  }
  if (!db) {
    await getDb();
  }
  if (!db) {
    return {
      configured: true,
      connected: false,
      database,
      error: lastConnectError || 'Not connected yet.',
    };
  }
  try {
    await db.command({ ping: 1 });
    return { configured: true, connected: true, database };
  } catch (err) {
    db = null;
    lastConnectError = sanitizeErrorMessage(err);
    return { configured: true, connected: false, database, error: lastConnectError };
  }
}

export async function getPlannerTripsCollection(): Promise<Collection<any> | null> {
  const activeDb = await getDb();
  if (!activeDb) return null;
  return activeDb.collection('planner_trips');
}

export async function getWaymarkTripsCollection(): Promise<Collection<any> | null> {
  const activeDb = await getDb();
  if (!activeDb) return null;
  return activeDb.collection('waymark_trips');
}

export async function closeMongo(): Promise<void> {
  if (client) {
    await client.close().catch(() => {});
    client = null;
    db = null;
  }
}
