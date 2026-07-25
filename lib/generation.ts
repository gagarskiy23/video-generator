import { apiProvider } from "./providers/api";
import { mockProvider } from "./providers/mock";
import type { VideoProvider } from "./providers/types";

export function getProvider(): VideoProvider {
  const selected = process.env.NEXT_PUBLIC_PROVIDER ?? "mock";
  return selected === "api" ? apiProvider : mockProvider;
}
