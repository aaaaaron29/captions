import {
  handleUpload,
  handleUploadPresigned,
  type HandleUploadBody,
  type HandleUploadPresignedBody,
} from "@vercel/blob/client";
import { issueSignedToken } from "@vercel/blob";
import { passcodeOk } from "@/lib/server";

const MAX_BYTES = 500 * 1024 * 1024;
const CONTENT_TYPES = ["audio/*", "video/mp4", "application/octet-stream"];

function check(pathname: string, clientPayload: string | null) {
  let passcode = "";
  try {
    passcode = JSON.parse(clientPayload ?? "{}").passcode ?? "";
  } catch {}
  if (!passcodeOk(passcode)) throw new Error("Wrong passcode.");
  if (!pathname.startsWith("audio/")) throw new Error("Bad upload path.");
}

export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody | HandleUploadPresignedBody;
  try {
    // Newer Blob stores connect with BLOB_STORE_ID + OIDC and no read-write token,
    // so they go through presigned URLs. Older stores (and demo mode) use client tokens.
    if (body.type === "blob.generate-presigned-url") {
      const result = await handleUploadPresigned({
        body: body as HandleUploadPresignedBody,
        request,
        getSignedToken: async (pathname, clientPayload) => {
          check(pathname, clientPayload);
          const token = await issueSignedToken({
            pathname,
            operations: ["put"],
            allowedContentTypes: CONTENT_TYPES,
            maximumSizeInBytes: MAX_BYTES,
          });
          return {
            token,
            urlOptions: {
              allowedContentTypes: CONTENT_TYPES,
              maximumSizeInBytes: MAX_BYTES,
              addRandomSuffix: true,
            },
          };
        },
      });
      return Response.json(result);
    }
    const result = await handleUpload({
      body: body as HandleUploadBody,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        check(pathname, clientPayload);
        return { allowedContentTypes: CONTENT_TYPES, maximumSizeInBytes: MAX_BYTES, addRandomSuffix: true };
      },
    });
    return Response.json(result);
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 400 });
  }
}
