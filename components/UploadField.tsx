"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AlertIcon, FilmIcon, ImageIcon, MusicIcon, UploadIcon, XIcon } from "./icons";
import { ViewfinderCorners } from "./ViewfinderCorners";

type Kind = "image" | "video" | "audio";

type UploadFieldProps = {
  label: string;
  hint?: string;
  kind: Kind;
  files: File[];
  onChange: (files: File[]) => void;
  multiple?: boolean;
  required?: boolean;
  maxFiles?: number;
};

const ACCEPT: Record<Kind, string> = {
  image: "image/*",
  video: "video/*",
  audio: "audio/*",
};

const MAX_MB: Record<Kind, number> = {
  image: 25,
  video: 200,
  audio: 50,
};

const KIND_NOUN: Record<Kind, string> = {
  image: "изображения",
  video: "видео",
  audio: "аудио",
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

function KindIcon({ kind, className }: { kind: Kind; className?: string }) {
  if (kind === "image") return <ImageIcon className={className} />;
  if (kind === "video") return <FilmIcon className={className} />;
  return <MusicIcon className={className} />;
}

export function UploadField({
  label,
  hint,
  kind,
  files,
  onChange,
  multiple = false,
  required = false,
  maxFiles = 12,
}: UploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const urls = useMemo(
    () => files.map((file) => URL.createObjectURL(file)),
    [files],
  );

  useEffect(() => {
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [urls]);

  const prefix = `${kind}/`;

  function ingest(incoming: FileList | File[]) {
    const valid: File[] = [];
    for (const file of Array.from(incoming)) {
      if (!file.type.startsWith(prefix)) {
        setError(`«${file.name}» — не ${KIND_NOUN[kind]}`);
        continue;
      }
      if (file.size > MAX_MB[kind] * 1024 * 1024) {
        setError(`«${file.name}» больше ${MAX_MB[kind]} МБ`);
        continue;
      }
      valid.push(file);
    }
    if (valid.length === 0) return;
    setError(null);
    onChange(multiple ? [...files, ...valid].slice(0, maxFiles) : [valid[0]]);
  }

  const removeAt = (index: number) => onChange(files.filter((_, i) => i !== index));
  const openPicker = () => inputRef.current?.click();
  const hasFiles = files.length > 0;

  return (
    <div className="group/field">
      <div className="mb-2 flex items-baseline gap-2">
        <label className="flex items-center gap-2 text-sm font-medium text-fg">
          <KindIcon kind={kind} className="h-4 w-4 text-faint" />
          {label}
          {required && <span className="text-rec">*</span>}
        </label>
        {hint && <span className="ml-auto text-xs text-faint">{hint}</span>}
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (event.dataTransfer.files?.length) ingest(event.dataTransfer.files);
        }}
        className={`relative rounded-xl transition ${
          dragging ? "outline outline-2 outline-offset-2 outline-amber" : ""
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT[kind]}
          multiple={multiple}
          hidden
          onChange={(event) => {
            if (event.target.files?.length) ingest(event.target.files);
            event.target.value = "";
          }}
        />

        {!hasFiles && (
          <div
            role="button"
            tabIndex={0}
            onClick={openPicker}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openPicker();
              }
            }}
            className="relative flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-dashed border-line bg-ink-900/50 px-4 py-6 text-center transition hover:border-faint hover:bg-ink-850"
          >
            <ViewfinderCorners className="border-line-soft group-hover/field:border-amber" />
            <UploadIcon className="h-6 w-6 text-faint transition group-hover/field:text-amber" />
            <span className="text-sm text-muted">
              Перетащите {KIND_NOUN[kind]} сюда
            </span>
            <span className="text-xs text-faint">
              или нажмите, чтобы выбрать · до {MAX_MB[kind]} МБ
            </span>
          </div>
        )}

        {hasFiles && kind === "image" && (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {files.map((file, index) => (
              <div
                key={urls[index]}
                className="group/thumb relative aspect-square overflow-hidden rounded-lg border border-line-soft bg-ink-900"
              >
                <Image
                  src={urls[index]}
                  alt={file.name}
                  fill
                  unoptimized
                  className="object-cover"
                />
                <span className="absolute left-1 top-1 rounded bg-ink-950/85 px-1.5 py-0.5 font-mono text-[10px] text-amber">
                  {index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeAt(index)}
                  aria-label={`Удалить ${file.name}`}
                  className="absolute right-1 top-1 rounded-md bg-ink-950/85 p-1 text-muted opacity-0 transition hover:text-rec group-hover/thumb:opacity-100"
                >
                  <XIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {files.length < maxFiles && (
              <button
                type="button"
                onClick={openPicker}
                className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line text-faint transition hover:border-amber hover:text-amber"
              >
                <UploadIcon className="h-5 w-5" />
                <span className="text-[10px]">ещё</span>
              </button>
            )}
          </div>
        )}

        {hasFiles && kind === "video" && (
          <div className="overflow-hidden rounded-xl border border-line-soft bg-ink-900">
            <video
              src={urls[0]}
              controls
              muted
              loop
              className="aspect-video w-full bg-black"
            />
            <div className="flex items-center gap-2 border-t border-line-soft px-3 py-2">
              <span className="truncate text-xs text-muted">
                {files[0].name} · {formatSize(files[0].size)}
              </span>
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={openPicker}
                  className="rounded-md px-2 py-1 text-xs text-muted transition hover:text-fg"
                >
                  Заменить
                </button>
                <button
                  type="button"
                  onClick={() => removeAt(0)}
                  aria-label="Удалить видео"
                  className="rounded-md p-1 text-muted transition hover:text-rec"
                >
                  <XIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {hasFiles && kind === "audio" && (
          <div className="rounded-xl border border-line-soft bg-ink-900 p-3">
            <div className="mb-2 flex items-center gap-2 text-xs text-muted">
              <MusicIcon className="h-4 w-4 shrink-0 text-amber" />
              <span className="truncate">{files[0].name}</span>
              <span className="ml-auto shrink-0 text-faint">
                {formatSize(files[0].size)}
              </span>
              <button
                type="button"
                onClick={() => removeAt(0)}
                aria-label="Удалить аудио"
                className="shrink-0 rounded-md p-1 text-muted transition hover:text-rec"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>
            <audio src={urls[0]} controls className="w-full" />
          </div>
        )}
      </div>

      {error && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-rec">
          <AlertIcon className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
