import CaptionDrop from "./ui/CaptionDrop";

export default function Page() {
  return (
    <CaptionDrop
      workerLabel={process.env.WORKER_LABEL || "Aaron's PC"}
      presigned={!process.env.BLOB_READ_WRITE_TOKEN && !!process.env.BLOB_STORE_ID}
    />
  );
}
