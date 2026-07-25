import type {
  GenerationInputs,
  GenerationResult,
  ProgressHandler,
  VideoProvider,
} from "./types";

const STAGES = [
  { id: "analyze", label: "Анализ референса" },
  { id: "style", label: "Перенос стиля" },
  { id: "render", label: "Рендер кадров" },
  { id: "assemble", label: "Сборка видео" },
];

const POLL_INTERVAL_MS = 1000;

type JobStatusResponse = {
  status: "queued" | "processing" | "done" | "failed";
  stageIndex?: number;
  stageProgress?: number;
  overall?: number;
  videoUrl?: string;
  fileName?: string;
  mimeType?: string;
  durationSec?: number;
  width?: number;
  height?: number;
  error?: string;
};

function buildFormData(inputs: GenerationInputs): FormData {
  const form = new FormData();
  form.set("prompt", inputs.prompt);
  form.set("voiceoverText", inputs.voiceoverText);
  form.set("data", inputs.data);
  for (const image of inputs.images) form.append("images", image);
  if (inputs.referenceVideo) form.set("referenceVideo", inputs.referenceVideo);
  if (inputs.backgroundAudio) form.set("backgroundAudio", inputs.backgroundAudio);
  return form;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const apiProvider: VideoProvider = {
  id: "api",
  label: "Модель-агент по API",
  stages: STAGES,

  async generate(
    inputs: GenerationInputs,
    onProgress: ProgressHandler,
  ): Promise<GenerationResult> {
    const start = performance.now();

    const createResponse = await fetch("/api/generate", {
      method: "POST",
      body: buildFormData(inputs),
    });
    if (!createResponse.ok) {
      const detail = await createResponse.json().catch(() => null);
      throw new Error(
        detail?.error ??
          `Сервер генерации недоступен (HTTP ${createResponse.status})`,
      );
    }
    const { jobId } = (await createResponse.json()) as { jobId: string };

    for (;;) {
      await sleep(POLL_INTERVAL_MS);
      const statusResponse = await fetch(`/api/generate/${jobId}`);
      if (!statusResponse.ok) {
        throw new Error(`Не удалось получить статус задачи (HTTP ${statusResponse.status})`);
      }
      const job = (await statusResponse.json()) as JobStatusResponse;

      onProgress({
        stageIndex: job.stageIndex ?? 0,
        stageProgress: job.stageProgress ?? 0,
        overall: job.overall ?? 0,
        elapsedMs: performance.now() - start,
      });

      if (job.status === "failed") {
        throw new Error(job.error ?? "Генерация завершилась ошибкой");
      }
      if (job.status === "done" && job.videoUrl) {
        const mimeType = job.mimeType ?? "video/webm";
        const extension = mimeType.includes("mp4") ? "mp4" : "webm";
        return {
          videoUrl: job.videoUrl,
          fileName: job.fileName ?? `kadr-${jobId}.${extension}`,
          mimeType,
          durationSec: job.durationSec ?? 0,
          width: job.width ?? 1280,
          height: job.height ?? 720,
        };
      }
    }
  },
};
