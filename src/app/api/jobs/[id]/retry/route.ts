import { getJob, keys, patchJob, redis, requirePasscode } from "@/lib/server";

export async function POST(req: Request, ctx: RouteContext<"/api/jobs/[id]/retry">) {
  const denied = requirePasscode(req);
  if (denied) return denied;
  const { id } = await ctx.params;
  const job = await getJob(id);
  if (!job) return Response.json({ error: "Not found." }, { status: 404 });
  if (job.status !== "failed") return Response.json(job);
  if (!job.mediaUrl) {
    return Response.json({ error: "The audio is gone. Upload it again." }, { status: 409 });
  }
  const next = await patchJob(id, { status: "queued", progress: 0, error: null, startedAt: null });
  await redis.lpush(keys.queue, id);
  return Response.json(next);
}
