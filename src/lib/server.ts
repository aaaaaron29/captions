import "server-only";
import { timingSafeEqual } from "node:crypto";
import { Redis } from "@upstash/redis";
import { del } from "@vercel/blob";
import { memoryRedis } from "./memory-redis";
import type { Job } from "./types";

// CAPTION_DROP_DEMO=1 runs the whole app locally with no Upstash or Blob (development only)
export const DEMO = process.env.CAPTION_DROP_DEMO === "1" && process.env.NODE_ENV !== "production";

export const redis = (DEMO ? memoryRedis : Redis.fromEnv()) as unknown as Redis;

const DAY = 86_400;
export const JOB_TTL = 30 * DAY;
export const WORKER_ONLINE_WINDOW = 75; // seconds; the worker checks in every 15s
export const AUDIO_KEEP_DAYS = 14; // audio stays playable this long after transcription

const k = {
  job: (id: string) => `job:${id}`,
  srt: (id: string) => `srt:${id}`,
  srtOriginal: (id: string) => `srt0:${id}`,
  cleanup: "cleanup:lock",
  jobs: "jobs",
  queue: "queue",
  seen: "worker:seen",
};
export const keys = k;

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function passcodeOk(value: string | null | undefined) {
  const expected = process.env.APP_PASSCODE;
  if (!expected) throw new Error("APP_PASSCODE is not set");
  return !!value && safeEqual(value, expected);
}

export function requirePasscode(req: Request) {
  return passcodeOk(req.headers.get("x-passcode"))
    ? null
    : Response.json({ error: "Wrong passcode." }, { status: 401 });
}

export function requireWorker(req: Request) {
  const expected = process.env.WORKER_TOKEN;
  if (!expected) throw new Error("WORKER_TOKEN is not set");
  const got = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  return got && safeEqual(got, expected)
    ? null
    : Response.json({ error: "Unauthorized" }, { status: 401 });
}

export async function getJob(id: string) {
  return redis.get<Job>(k.job(id));
}

export async function saveJob(job: Job) {
  await redis.set(k.job(job.id), job, { ex: JOB_TTL });
}

export async function patchJob(id: string, patch: Partial<Job>) {
  const job = await getJob(id);
  if (!job) return null;
  const next = { ...job, ...patch };
  await saveJob(next);
  return next;
}

export async function deleteMedia(job: Job) {
  if (!job.mediaUrl || DEMO) return;
  try {
    await del(job.mediaUrl);
  } catch {
    // already gone; nothing to do
  }
}

export function isBlobUrl(url: string) {
  try {
    const u = new URL(url);
    if (DEMO && u.hostname === "localhost") return true;
    return u.protocol === "https:" && u.hostname.endsWith(".blob.vercel-storage.com");
  } catch {
    return false;
  }
}
