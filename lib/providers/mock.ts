import type {
  GenerationInputs,
  GenerationResult,
  ProgressHandler,
  VideoProvider,
} from "./types";

const WIDTH = 1280;
const HEIGHT = 720;
const FPS = 30;
const SECONDS_PER_IMAGE = 2.6;
const MIN_DURATION = 3;
const MAX_DURATION = 24;

const STAGES = [
  { id: "analyze", label: "Анализ референса" },
  { id: "style", label: "Перенос стиля" },
  { id: "render", label: "Рендер кадров" },
  { id: "assemble", label: "Сборка видео" },
] as const;

const STAGE_WEIGHTS = [0.12, 0.18, 0.6, 0.1];

type LoadedImage = { img: HTMLImageElement; url: string };

function loadImage(file: File): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Не удалось прочитать изображение «${file.name}»`));
    };
    img.src = url;
  });
}

function pickMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "video/webm";
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
    "video/mp4",
  ];
  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate)) return candidate;
  }
  return "video/webm";
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  progress: number,
): void {
  const scale = 1 + 0.12 * progress;
  const base = Math.max(WIDTH / img.naturalWidth, HEIGHT / img.naturalHeight) * scale;
  const dw = img.naturalWidth * base;
  const dh = img.naturalHeight * base;
  const panX = (progress - 0.5) * 0.05 * WIDTH;
  ctx.drawImage(img, (WIDTH - dw) / 2 + panX, (HEIGHT - dh) / 2, dw, dh);
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  images: LoadedImage[],
  t: number,
  duration: number,
): void {
  const n = images.length;
  const per = duration / n;
  const idx = Math.min(Math.floor(t / per), n - 1);
  const local = (t - idx * per) / per;

  ctx.fillStyle = "#0e1014";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  drawCover(ctx, images[idx].img, local);

  const fade = 0.18;
  if (n > 1 && idx < n - 1 && local > 1 - fade) {
    ctx.globalAlpha = (local - (1 - fade)) / fade;
    drawCover(ctx, images[idx + 1].img, 0);
    ctx.globalAlpha = 1;
  }
}

function animateStage(
  durationMs: number,
  onT: (t: number) => void,
): Promise<void> {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const tick = () => {
      const t = Math.min((performance.now() - t0) / durationMs, 1);
      onT(t);
      if (t >= 1) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

async function prepareAudio(
  file: File,
): Promise<{ el: HTMLAudioElement; url: string; stream: MediaStream | null }> {
  const url = URL.createObjectURL(file);
  const el = new Audio();
  el.src = url;
  el.preload = "auto";
  await Promise.race([
    new Promise<void>((resolve) => {
      el.addEventListener("canplaythrough", () => resolve(), { once: true });
      el.load();
    }),
    new Promise<void>((resolve) => setTimeout(resolve, 4000)),
  ]);
  const withCapture = el as HTMLAudioElement & {
    captureStream?: () => MediaStream;
    mozCaptureStream?: () => MediaStream;
  };
  const stream =
    withCapture.captureStream?.() ?? withCapture.mozCaptureStream?.() ?? null;
  return { el, url, stream };
}

async function renderVideo(
  inputs: GenerationInputs,
  onRenderProgress: (t: number) => void,
): Promise<GenerationResult> {
  const count = inputs.images.length;
  const duration = Math.min(
    Math.max(count * SECONDS_PER_IMAGE, MIN_DURATION),
    MAX_DURATION,
  );

  const images = await Promise.all(inputs.images.map(loadImage));

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas 2D недоступен в этом браузере");

  let audio: Awaited<ReturnType<typeof prepareAudio>> | null = null;
  if (inputs.backgroundAudio) {
    try {
      audio = await prepareAudio(inputs.backgroundAudio);
    } catch {
      audio = null;
    }
  }

  try {
    const videoStream = canvas.captureStream(FPS);
    const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
    if (audio?.stream) tracks.push(...audio.stream.getAudioTracks());
    const combined = new MediaStream(tracks);

    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(combined, {
      mimeType,
      videoBitsPerSecond: 6_000_000,
    });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) chunks.push(event.data);
    };
    const stopped = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });

    drawFrame(ctx, images, 0, duration);
    recorder.start(250);
    if (audio) {
      audio.el.currentTime = 0;
      void audio.el.play().catch(() => undefined);
    }

    const t0 = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        const elapsed = (performance.now() - t0) / 1000;
        const t = Math.min(elapsed, duration);
        drawFrame(ctx, images, t, duration);
        onRenderProgress(t / duration);
        if (elapsed >= duration) resolve();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    recorder.stop();
    audio?.el.pause();
    await stopped;

    const blob = new Blob(chunks, { type: mimeType });
    const extension = mimeType.includes("mp4") ? "mp4" : "webm";
    return {
      videoUrl: URL.createObjectURL(blob),
      fileName: `kadr-${Date.now()}.${extension}`,
      mimeType,
      durationSec: duration,
      width: WIDTH,
      height: HEIGHT,
    };
  } finally {
    for (const image of images) URL.revokeObjectURL(image.url);
    if (audio) URL.revokeObjectURL(audio.url);
  }
}

export const mockProvider: VideoProvider = {
  id: "mock",
  label: "Локальная заглушка (рендер в браузере)",
  stages: STAGES.map((s) => ({ id: s.id, label: s.label })),

  async generate(
    inputs: GenerationInputs,
    onProgress: ProgressHandler,
  ): Promise<GenerationResult> {
    const start = performance.now();
    let cumulative = 0;

    const report = (stageIndex: number, stageProgress: number) => {
      onProgress({
        stageIndex,
        stageProgress,
        overall: cumulative + stageProgress * STAGE_WEIGHTS[stageIndex],
        elapsedMs: performance.now() - start,
      });
    };

    report(0, 0);
    await animateStage(900, (t) => report(0, t));
    cumulative += STAGE_WEIGHTS[0];

    report(1, 0);
    await animateStage(1100, (t) => report(1, t));
    cumulative += STAGE_WEIGHTS[1];

    report(2, 0);
    const result = await renderVideo(inputs, (t) => report(2, t));
    cumulative += STAGE_WEIGHTS[2];

    report(3, 0);
    await animateStage(600, (t) => report(3, t));

    onProgress({
      stageIndex: STAGES.length - 1,
      stageProgress: 1,
      overall: 1,
      elapsedMs: performance.now() - start,
    });

    return result;
  },
};
