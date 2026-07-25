export type GenerationStage = {
  id: string;
  label: string;
};

export type GenerationInputs = {
  images: File[];
  prompt: string;
  referenceVideo: File | null;
  backgroundAudio: File | null;
  voiceoverText: string;
  data: string;
};

export type ProgressEvent = {
  stageIndex: number;
  stageProgress: number;
  overall: number;
  elapsedMs: number;
};

export type GenerationResult = {
  videoUrl: string;
  fileName: string;
  mimeType: string;
  durationSec: number;
  width: number;
  height: number;
};

export type ProgressHandler = (event: ProgressEvent) => void;

export interface VideoProvider {
  readonly id: string;
  readonly label: string;
  readonly stages: GenerationStage[];
  generate(
    inputs: GenerationInputs,
    onProgress: ProgressHandler,
  ): Promise<GenerationResult>;
}
