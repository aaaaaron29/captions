import {
  getJob,
  JOB_TTL,
  keys,
  patchJob,
  redis,
  requireWorker,
  WORKER_ONLINE_WINDOW,
} from "@/lib/server";
import type { Job } from "@/lib/types";

const markSeen = () => redis.set(keys.seen, Date.now(), { ex: WORKER_ONLINE_WINDOW * 2 });

async function claim() {
  // skip ids whose job was deleted or expired while waiting
  for (let i = 0; i < 20; i++) {
    const id = await redis.rpop<string>(keys.queue);
    if (!id) return new Response(null, { status: 204 });
    const job = await getJob(id);
    if (job && job.status === "queued" && job.mediaUrl) {
      const next = await patchJob(id, { status: "transcribing", progress: 0, startedAt: Date.now() });
      return Response.json(next);
    }
  }
  return new Response(null, { status: 204 });
}

// The worker calls this on startup: anything it was transcribing when it stopped goes back in line.
async function reset() {
  const ids = await redis.zrange<string[]>(keys.jobs, 0, -1);
  const jobs = ids.length ? await redis.mget<(Job | null)[]>(...ids.map(keys.job)) : [];
  const stuck = jobs.filter((j): j is Job => !!j && j.status === "transcribing");
  for (const job of stuck) {
    await patchJob(job.id, { status: "queued", progress: 0, startedAt: null });
    await redis.rpush(keys.queue, job.id); // front of the line
  }
  return Response.json({ requeued: stuck.length });
}

export async function POST(req: Request, ctx: RouteContext<"/api/worker/[action]">) {
  const denied = requireWorker(req);
  if (denied) return denied;
  const { action } = await ctx.params;
  await markSeen();

  if (action === "heartbeat") return new Response(null, { status: 204 });
  if (action === "claim") return claim();
  if (action === "reset") return reset();

  const body = (await req.json()) as {
    id: string;
    progress?: number;
    srt?: string;
    captions?: number;
    durationSec?: number;
    error?: string;
  };
  const job = await getJob(body.id);
  if (!job) return Response.json({ error: "Job not found." }, { status: 404 });

  if (action === "progress") {
    const progress = Math.max(0, Math.min(99, Math.round(body.progress ?? 0)));
    await patchJob(job.id, {
      progress,
      ...(body.durationSec ? { durationSec: body.durationSec } : {}),
    });
    return new Response(null, { status: 204 });
  }

  if (action === "complete") {
    if (typeof body.srt !== "string") return Response.json({ error: "No SRT." }, { status: 400 });
    await redis.set(keys.srt(job.id), body.srt, { ex: JOB_TTL });
    await redis.del(keys.srtOriginal(job.id));
    // the audio stays so it can be played back while checking the captions; cleanup removes it later
    await patchJob(job.id, {
      status: "done",
      progress: 100,
      captions: body.captions ?? null,
      durationSec: body.durationSec ?? job.durationSec,
      finishedAt: Date.now(),
      editedAt: null,
    });
    return new Response(null, { status: 204 });
  }

  if (action === "fail") {
    await patchJob(job.id, {
      status: "failed",
      error: (body.error ?? "Transcription failed.").slice(0, 300),
      finishedAt: Date.now(),
    });
    return new Response(null, { status: 204 });
  }

  return Response.json({ error: "Unknown action." }, { status: 404 });
}
