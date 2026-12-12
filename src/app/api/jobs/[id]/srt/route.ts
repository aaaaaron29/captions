import { getJob, keys, redis, requirePasscode } from "@/lib/server";

export async function GET(req: Request, ctx: RouteContext<"/api/jobs/[id]/srt">) {
  const denied = requirePasscode(req);
  if (denied) return denied;
  const { id } = await ctx.params;
  const [job, srt] = await Promise.all([getJob(id), redis.get<string>(keys.srt(id))]);
  if (!job || srt == null) return Response.json({ error: "Not ready." }, { status: 404 });
  return new Response(srt, {
    headers: { "content-type": "application/x-subrip; charset=utf-8", "cache-control": "no-store" },
  });
}
