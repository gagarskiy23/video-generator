"use client";

import type {
  GenerationResult,
  GenerationStage,
  ProgressEvent,
} from "@/lib/providers/types";
import {
  AlertIcon,
  CheckIcon,
  ClapperIcon,
  DownloadIcon,
  LoaderIcon,
} from "./icons";
import { ViewfinderCorners } from "./ViewfinderCorners";

export type GenerationStatus = "idle" | "generating" | "done" | "error";

type ResultPanelProps = {
  status: GenerationStatus;
  stages: GenerationStage[];
  progress: ProgressEvent | null;
  result: GenerationResult | null;
  error: string | null;
  onReset: () => void;
};

const FRAMES_PER_SECOND = 24;

function formatElapsed(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  const frames = String(
    Math.floor(((ms % 1000) / 1000) * FRAMES_PER_SECOND),
  ).padStart(2, "0");
  return `${minutes}:${seconds}:${frames}`;
}

function extensionFor(mimeType: string): string {
  return mimeType.includes("mp4") ? "mp4" : "webm";
}

export function ResultPanel({
  status,
  stages,
  progress,
  result,
  error,
  onReset,
}: ResultPanelProps) {
  const overall = progress?.overall ?? 0;

  return (
    <div className="group relative aspect-video w-full overflow-hidden rounded-2xl border border-line bg-ink-900 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.7)]">
      <ViewfinderCorners
        className={
          status === "generating"
            ? "border-rec"
            : status === "done"
              ? "border-ok"
              : "border-line group-hover:border-amber"
        }
      />

      {status === "idle" && (
        <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center animate-fade-in">
          <ClapperIcon className="h-10 w-10 text-faint" />
          <p className="text-sm text-muted">
            Загрузите материалы и нажмите{" "}
            <span className="text-fg">«Создать видео»</span>
          </p>
          <p className="font-mono text-[11px] uppercase tracking-widest text-faint">
            выход · 1280×720 · 24 fps
          </p>
        </div>
      )}

      {status === "generating" && (
        <div className="relative flex h-full flex-col justify-between p-5 sm:p-6">
          <div className="scanline" />
          <div className="flex items-center gap-3">
            <span className="h-2.5 w-2.5 rounded-full bg-rec animate-rec-pulse" />
            <span className="font-mono text-xs uppercase tracking-widest text-rec">
              rec
            </span>
            <span className="text-sm text-muted">Генерация…</span>
            <span className="ml-auto font-mono text-sm tabular-nums text-amber">
              {formatElapsed(progress?.elapsedMs ?? 0)}
            </span>
          </div>

          <ul className="space-y-2.5">
            {stages.map((stage, index) => {
              const stageIndex = progress?.stageIndex ?? 0;
              const done = index < stageIndex;
              const active = index === stageIndex;
              return (
                <li
                  key={stage.id}
                  className={`flex items-center gap-3 text-sm transition ${
                    active
                      ? "text-fg"
                      : done
                        ? "text-muted"
                        : "text-faint"
                  }`}
                >
                  <span className="font-mono text-[11px] text-faint">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1">{stage.label}</span>
                  {done && <CheckIcon className="h-4 w-4 text-ok" />}
                  {active && (
                    <LoaderIcon className="h-4 w-4 animate-spin text-amber" />
                  )}
                </li>
              );
            })}
          </ul>

          <div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-750">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rec to-amber transition-[width] duration-150"
                style={{ width: `${Math.round(overall * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-right font-mono text-[11px] text-faint">
              {Math.round(overall * 100)}%
            </p>
          </div>
        </div>
      )}

      {status === "done" && result && (
        <div className="flex h-full flex-col animate-scale-in">
          <video
            src={result.videoUrl}
            controls
            playsInline
            className="min-h-0 w-full flex-1 bg-black object-contain"
          />
          <div className="flex flex-wrap items-center gap-2 border-t border-line-soft bg-ink-900/95 px-4 py-2.5">
            <span className="rounded bg-ok-soft px-2 py-0.5 font-mono text-[11px] text-ok">
              готово
            </span>
            <span className="font-mono text-[11px] text-faint">
              {result.width}×{result.height} · {result.durationSec.toFixed(1)} с ·{" "}
              {extensionFor(result.mimeType)}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <a
                href={result.videoUrl}
                download={result.fileName}
                className="flex items-center gap-1.5 rounded-lg bg-amber px-3 py-1.5 text-xs font-semibold text-ink-950 transition hover:brightness-110"
              >
                <DownloadIcon className="h-4 w-4" />
                Скачать
              </a>
              <button
                type="button"
                onClick={onReset}
                className="rounded-lg border border-line px-3 py-1.5 text-xs text-muted transition hover:border-faint hover:text-fg"
              >
                Ещё раз
              </button>
            </div>
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center animate-fade-in">
          <AlertIcon className="h-9 w-9 text-rec" />
          <p className="max-w-sm text-sm text-muted">{error}</p>
          <button
            type="button"
            onClick={onReset}
            className="rounded-lg border border-line px-4 py-2 text-xs text-fg transition hover:border-rec hover:text-rec"
          >
            Попробовать снова
          </button>
        </div>
      )}
    </div>
  );
}
