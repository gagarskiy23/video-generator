import type { Metadata } from "next";
import "@fontsource-variable/golos-text";
import "@fontsource-variable/unbounded";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "КАДР — генератор видео",
  description:
    "Загрузите изображения, референс, аудио и промт — получите готовый видеоролик.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className="h-full antialiased">
      <body className="stage-bg grain min-h-full flex flex-col font-sans text-fg">
        {children}
      </body>
    </html>
  );
}
