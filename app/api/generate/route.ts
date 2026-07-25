import { type NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  const apiKey = process.env.VIDEO_MODEL_API_KEY;
  const endpoint = process.env.VIDEO_MODEL_ENDPOINT;

  if (!apiKey || !endpoint) {
    return Response.json(
      {
        error:
          "Модель-агент не подключена. Задайте VIDEO_MODEL_API_KEY и VIDEO_MODEL_ENDPOINT в .env.local.",
      },
      { status: 501 },
    );
  }

  // Точка интеграции с моделью-агентом:
  // форма уже содержит images[], referenceVideo, backgroundAudio, prompt, voiceoverText, data.
  const form = await request.formData();
  void form;
  void endpoint;
  void apiKey;

  return Response.json({ jobId: crypto.randomUUID() }, { status: 202 });
}
