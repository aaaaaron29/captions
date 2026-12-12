import { deleteMedia, getJob, keys, redis, requirePasscode } from "@/lib/server";

export async function DELETE(req: Request, ctx: RouteContext<"/api/jobs/[id]">) {
  const denied = requirePasscode(req);
  if (denied) return denied;
  const { id } = await ctx.params;
  const job = await getJob(id);
  if (job) await deleteMedia(job);
  await Promise.all([
    redis.del(keys.job(id), keys.srt(id), keys.srtOriginal(id)),
    redis.zrem(keys.jobs, id),
    redis.lrem(keys.queue, 0, id),
  ]);
  return new Response(null, { status: 204 });
}
