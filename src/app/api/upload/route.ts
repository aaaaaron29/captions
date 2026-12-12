import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { passcodeOk } from "@/lib/server";

const MAX_BYTES = 500 * 1024 * 1024;

export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        let passcode = "";
        try {
          passcode = JSON.parse(clientPayload ?? "{}").passcode ?? "";
        } catch {}
        if (!passcodeOk(passcode)) throw new Error("Wrong passcode.");
        if (!pathname.startsWith("audio/")) throw new Error("Bad upload path.");
        return {
          allowedContentTypes: ["audio/*", "video/mp4", "application/octet-stream"],
          maximumSizeInBytes: MAX_BYTES,
          addRandomSuffix: true,
        };
      },
    });
    return Response.json(result);
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 400 });
  }
}
