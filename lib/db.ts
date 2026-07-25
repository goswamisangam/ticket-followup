import { promises as fs } from "fs";
import path from "path";
import { kv } from "@vercel/kv";
import type { DbShape, Settings } from "./types";

const DB_PATH = path.join(process.cwd(), "data", "db.json");
const KV_KEY = "ticket-followup-tracker:db";

export const DEFAULT_SETTINGS: Settings = {
  maxFollowUps: 4,
  windowStart: "18:00",
  windowEnd: "19:00",
  snoozeMinutes: 20,
  notifyBrowser: true,
};

const EMPTY_DB: DbShape = { tickets: [], settings: DEFAULT_SETTINGS };

// Local dev has no persistent writable disk once deployed to Vercel, so
// production (where Vercel KV env vars are present) reads/writes a KV entry
// instead of the local JSON file.
function useKv(): boolean {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

async function ensureDbFile(): Promise<void> {
  try {
    await fs.access(DB_PATH);
  } catch {
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(EMPTY_DB, null, 2), "utf-8");
  }
}

async function readDbFromFile(): Promise<Partial<DbShape>> {
  await ensureDbFile();
  const raw = await fs.readFile(DB_PATH, "utf-8");
  return JSON.parse(raw) as Partial<DbShape>;
}

async function writeDbToFile(data: DbShape): Promise<void> {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export async function readDb(): Promise<DbShape> {
  const parsed = useKv() ? ((await kv.get(KV_KEY)) as Partial<DbShape> | null) ?? {} : await readDbFromFile();
  return {
    tickets: parsed.tickets ?? [],
    settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
  };
}

export async function writeDb(data: DbShape): Promise<void> {
  if (useKv()) {
    await kv.set(KV_KEY, data);
  } else {
    await writeDbToFile(data);
  }
}
