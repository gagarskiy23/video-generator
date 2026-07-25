import { type NextRequest } from "next/server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const apiKey = process.env.VIDEO_MODEL_API_KEY;
  const endpoint = process.env.VIDEO_MODEL_ENDPOINT;

  if (!apiKey || !endpoint) {
    return Response.json(
      { error: "Модель-агент не подключена." },
      { status: 501 },
    );
  }

  // Точка интеграции: опрос статуса задачи у модели по id.
  void endpoint;
  void apiKey;

  return Response.json({ id, status: "queued" });
}
