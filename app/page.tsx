import { Generator } from "@/components/Generator";
import { Timecode } from "@/components/Timecode";

export default function Home() {
  return (
    <>
      <header className="border-b border-line-soft/80">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
          <span className="h-2.5 w-2.5 rounded-full bg-rec animate-rec-pulse" />
          <span className="font-display text-lg font-bold tracking-tight">
            КАДР
          </span>
          <span className="hidden text-xs text-faint sm:inline">
            студия генерации видео
          </span>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden font-mono text-[11px] uppercase tracking-widest text-faint sm:inline">
              tc
            </span>
            <Timecode className="text-sm text-amber" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8 max-w-2xl animate-fade-up">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.28em] text-amber">
            изображения · референс · аудио · промт
          </p>
          <h1 className="font-display text-2xl font-bold leading-tight sm:text-4xl">
            Из кадров —
            <br />
            в движение
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Загрузите исходные изображения, референсное видео и аудио фона,
            опишите задачу — и получите готовый ролик. Без лишних настроек.
          </p>
        </div>

        <Generator />
      </main>

      <footer className="border-t border-line-soft/80">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-2 gap-y-1 px-4 py-4 font-mono text-[11px] text-faint sm:px-6">
          <span>КАДР · v0.1</span>
          <span className="text-line">/</span>
          <span>прототип интерфейса</span>
          <span className="ml-auto">1280×720 · 24 fps · webm</span>
        </div>
      </footer>
    </>
  );
}
