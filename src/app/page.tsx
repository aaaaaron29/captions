import CaptionDrop from "./ui/CaptionDrop";

export default function Page() {
  return <CaptionDrop workerLabel={process.env.WORKER_LABEL || "Aaron's PC"} />;
}
