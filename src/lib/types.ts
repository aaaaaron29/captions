export type JobStatus = "queued" | "transcribing" | "done" | "failed";

export interface Job {
  id: string;
  name: string;
  size: number;
  durationSec: number | null;
  mediaUrl: string | null;
  status: JobStatus;
  progress: number;
  captions: number | null;
  error: string | null;
  createdAt: number;
  startedAt: number | null;
  finishedAt: number | null;
  editedAt?: number | null;
}

export interface WorkerState {
  online: boolean;
  lastSeen: number | null;
}

export interface JobsResponse {
  jobs: Job[];
  worker: WorkerState;
  queue: string[];
}
