import { randomUUID } from "node:crypto";
import {
  AUDIO_KEEP_DAYS,
  deleteMedia,
  isBlobUrl,
  patchJob,
  keys,
  redis,
  requirePasscode,
  saveJob,
  WORKER_ONLINE_WINDOW,
} from "@/lib/server";
import type { Job, JobsResponse } from "@/lib/types";

export async function GET(req: Request) {
  const denied = requirePasscode(req);
  if (denied) return denied;

  const [ids, seen, queue] = await Promise.all([
    redis.zrange<string[]>(keys.jobs, 0, 39, { rev: true }),
    redis.get<number>(keys.seen),
    redis.lrange<string>(keys.queue, 0, -1),
  ]);
  const found = ids.length ? await redis.mget<(Job | null)[]>(...ids.map(keys.job)) : [];
  const jobs = found.filter((j): j is Job => !!j);

  // expired jobs leave their id in the index; tidy them up
  const gone = ids.filter((_, i) => !found[i]);
  if (gone.length) await redis.zrem(keys.jobs, ...gone);

  const now = Date.now();

  // once a day, drop audio that has been kept long enough (the captions stay)
  if (await redis.set(keys.cleanup, now, { nx: true, ex: 86_400 })) {
    const cutoff = now - AUDIO_KEEP_DAYS * 86_400_000;
    for (const job of jobs) {
      if (job.status === "done" && job.mediaUrl && (job.finishedAt ?? now) < cutoff) {
        await deleteMedia(job);
        await patchJob(job.id, { mediaUrl: null });
        job.mediaUrl = null;
      }
    }
  }

  const body: JobsResponse = {
    jobs,
    // queue is LPUSH/RPOP, so the next job up is the last element
    queue: [...queue].reverse(),
    worker: { online: !!seen && now - seen < WORKER_ONLINE_WINDOW * 1000, lastSeen: seen ?? null },
  };
  return Response.json(body, { headers: { "cache-control": "no-store" } });
}

export async function POST(req: Request) {
  const denied = requirePasscode(req);
  if (denied) return denied;

  const { name, url, size, durationSec } = (await req.json()) as {
    name?: string;
    url?: string;
    size?: number;
    durationSec?: number | null;
  };
  if (!name || !url || !isBlobUrl(url)) {
    return Response.json({ error: "Missing file details." }, { status: 400 });
  }

  const job: Job = {
    id: randomUUID(),
    name: name.slice(0, 200),
    size: Number(size) || 0,
    durationSec: typeof durationSec === "number" && isFinite(durationSec) ? durationSec : null,
    mediaUrl: url,
    status: "queued",
    progress: 0,
    captions: null,
    error: null,
    createdAt: Date.now(),
    startedAt: null,
    finishedAt: null,
  };
  await saveJob(job);
  await redis.zadd(keys.jobs, { score: job.createdAt, member: job.id });
  await redis.lpush(keys.queue, job.id);
  return Response.json(job, { status: 201 });
}
