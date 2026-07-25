"use client";

import { useState } from "react";
import { getProvider } from "@/lib/generation";
import type {
  GenerationInputs,
  GenerationResult,
  ProgressEvent,
} from "@/lib/providers/types";
import { ClapperIcon, LoaderIcon } from "./icons";
import { ResultPanel, type GenerationStatus } from "./ResultPanel";
import { UploadField } from "./UploadField";

const inputClass =
  "w-full resize-none rounded-lg border border-line bg-ink-900/60 px-3 py-2.5 text-sm text-fg placeholder:text-faint transition focus:border-amber focus:bg-ink-850 focus:outline-none";

function FieldLabel({
  htmlFor,
  required,
  hint,
  children,
}: {
  htmlFor: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-2 flex items-baseline gap-2">
      <label htmlFor={htmlFor} className="text-sm font-medium text-fg">
        {children}
        {required && <span className="ml-1 text-rec">*</span>}
      </label>
      {hint && <span className="ml-auto text-xs text-faint">{hint}</span>}
    </div>
  );
}

function SectionTitle({ index, children }: { index: string; children: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="font-mono text-[11px] text-amber">{index}</span>
      <h2 className="font-display text-xs uppercase tracking-[0.22em] text-muted">
        {children}
      </h2>
      <span className="h-px flex-1 bg-line-soft" />
    </div>
  );
}

export function Generator() {
  const provider = getProvider();

  const [images, setImages] = useState<File[]>([]);
  const [prompt, setPrompt] = useState("");
  const [referenceVideo, setReferenceVideo] = useState<File[]>([]);
  const [backgroundAudio, setBackgroundAudio] = useState<File[]>([]);
  const [voiceoverText, setVoiceoverText] = useState("");
  const [data, setData] = useState("");

  const [status, setStatus] = useState<GenerationStatus>("idle");
  const [progress, setProgress] = useState<ProgressEvent | null>(null);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canGenerate =
    images.length > 0 && prompt.trim().length > 0 && status !== "generating";

  async function handleGenerate() {
    if (!canGenerate) return;
    if (result) URL.revokeObjectURL(result.videoUrl);

    setStatus("generating");
    setProgress(null);
    setResult(null);
    setError(null);

    const inputs: GenerationInputs = {
      images,
      prompt: prompt.trim(),
      referenceVideo: referenceVideo[0] ?? null,
      backgroundAudio: backgroundAudio[0] ?? null,
      voiceoverText: voiceoverText.trim(),
      data: data.trim(),
    };

    try {
      const generated = await provider.generate(inputs, setProgress);
      setResult(generated);
      setStatus("done");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Неизвестная ошибка генерации",
      );
      setStatus("error");
    }
  }

  function handleReset() {
    if (result) URL.revokeObjectURL(result.videoUrl);
    setResult(null);
    setProgress(null);
    setError(null);
    setStatus("idle");
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-start">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void handleGenerate();
        }}
        className="animate-fade-up"
      >
        <SectionTitle index="01">Материалы</SectionTitle>

        <div className="space-y-5">
          <UploadField
            label="Исходные изображения"
            hint="порядок = порядок кадров"
            kind="image"
            files={images}
            onChange={setImages}
            multiple
            required
          />

          <div>
            <FieldLabel htmlFor="prompt" required hint="что должно получиться">
              Промт
            </FieldLabel>
            <textarea
              id="prompt"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              rows={3}
              placeholder="Например: плавный cinematic-пролёт над городом на закате, тёплый свет, лёгкое зерно плёнки…"
              className={inputClass}
            />
          </div>

          <UploadField
            label="Референсное видео"
            hint="пример стиля и движения"
            kind="video"
            files={referenceVideo}
            onChange={setReferenceVideo}
          />

          <UploadField
            label="Аудио фона"
            hint="ляжет на ролик"
            kind="audio"
            files={backgroundAudio}
            onChange={setBackgroundAudio}
          />

          <div>
            <FieldLabel htmlFor="voiceover" hint="озвучит модель">
              Текст озвучки
            </FieldLabel>
            <textarea
              id="voiceover"
              value={voiceoverText}
              onChange={(event) => setVoiceoverText(event.target.value)}
              rows={2}
              placeholder="Текст закадрового голоса, если нужен…"
              className={inputClass}
            />
          </div>

          <div>
            <FieldLabel htmlFor="data" hint="необязательно">
              Данные
            </FieldLabel>
            <textarea
              id="data"
              value={data}
              onChange={(event) => setData(event.target.value)}
              rows={2}
              placeholder="Дополнительные параметры: длительность, формат, соотношение сторон…"
              className={inputClass}
            />
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="submit"
              disabled={!canGenerate}
              className="group/btn flex w-full items-center justify-center gap-2.5 rounded-xl bg-rec px-5 py-3.5 text-sm font-semibold text-white transition enabled:hover:brightness-110 enabled:active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {status === "generating" ? (
                <>
                  <LoaderIcon className="h-5 w-5 animate-spin" />
                  Генерация…
                </>
              ) : (
                <>
                  <span className="h-2 w-2 rounded-full bg-white/90 transition group-hover/btn:animate-rec-pulse" />
                  <ClapperIcon className="h-5 w-5" />
                  Создать видео
                </>
              )}
            </button>
            <p className="text-center font-mono text-[11px] text-faint">
              движок: {provider.label}
            </p>
          </div>
        </div>
      </form>

      <div className="animate-fade-up lg:sticky lg:top-6" style={{ animationDelay: "80ms" }}>
        <SectionTitle index="02">Результат</SectionTitle>
        <ResultPanel
          status={status}
          stages={provider.stages}
          progress={progress}
          result={result}
          error={error}
          onReset={handleReset}
        />
      </div>
    </div>
  );
}
