import { getJob, JOB_TTL, keys, patchJob, redis, requirePasscode } from "@/lib/server";

const MAX_SRT = 900_000;

export async function GET(req: Request, ctx: RouteContext<"/api/jobs/[id]/srt">) {
  const denied = requirePasscode(req);
  if (denied) return denied;
  const { id } = await ctx.params;
  const original = new URL(req.url).searchParams.has("original");
  const [job, edited, first] = await Promise.all([
    getJob(id),
    redis.get<string>(keys.srt(id)),
    original ? redis.get<string>(keys.srtOriginal(id)) : null,
  ]);
  const srt = original ? (first ?? edited) : edited;
  if (!job || srt == null) return Response.json({ error: "Not ready." }, { status: 404 });
  return new Response(srt, {
    headers: { "content-type": "application/x-subrip; charset=utf-8", "cache-control": "no-store" },
  });
}

// Saves edited captions. The first save keeps the worker's version so edits can be undone.
export async function PUT(req: Request, ctx: RouteContext<"/api/jobs/[id]/srt">) {
  const denied = requirePasscode(req);
  if (denied) return denied;
  const { id } = await ctx.params;
  const job = await getJob(id);
  if (!job || job.status !== "done") return Response.json({ error: "Not found." }, { status: 404 });

  const srt = await req.text();
  if (!srt.includes("-->") || srt.length > MAX_SRT) {
    return Response.json({ error: "That doesn't look like a caption file." }, { status: 400 });
  }
  const current = await redis.get<string>(keys.srt(id));
  if (current != null) await redis.set(keys.srtOriginal(id), current, { nx: true, ex: JOB_TTL });
  await redis.set(keys.srt(id), srt, { ex: JOB_TTL });

  const reverted = new URL(req.url).searchParams.has("revert");
  if (reverted) await redis.del(keys.srtOriginal(id));
  const next = await patchJob(id, { editedAt: reverted ? null : Date.now() });
  return Response.json(next);
}
