import { NextRequest, NextResponse } from "next/server";
import { env } from "cloudflare:workers";

type Lecture = { title: string; content: string };
type RequestBody = { mode: "chat" | "quiz"; lectures: Lecture[]; question?: string; count?: number };
type QuizQuestion = { topic?: unknown; question?: unknown; options?: unknown; answer?: unknown; explanation?: unknown };
const MAX_CONTEXT = 30000;
const runtimeEnv = env as unknown as Record<string, string | undefined>;

function parseQuiz(text: string) {
  const parsed = JSON.parse(text);
  const questions = Array.isArray(parsed.questions)
    ? parsed.questions.filter((q: QuizQuestion) => typeof q.question === "string" && Array.isArray(q.options) && q.options.length === 4 && q.options.every((x: unknown) => typeof x === "string") && Number.isInteger(q.answer) && Number(q.answer) >= 0 && Number(q.answer) <= 3 && typeof q.explanation === "string" && typeof q.topic === "string")
    : [];
  if (!questions.length) throw new Error("Invalid quiz response");
  return questions;
}

async function generateWithYandex(prompt: string, mode: RequestBody["mode"], key: string, folderId: string) {
  const model = runtimeEnv.YC_MODEL || `gpt://${folderId}/yandexgpt/latest`;
  const response = await fetch("https://ai.api.cloud.yandex.net/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Api-Key ${key}` },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      max_tokens: mode === "quiz" ? 3500 : 1200,
      ...(mode === "quiz" ? { response_format: { type: "json_object" } } : {}),
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`Yandex AI request failed (${response.status})`);
  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim()) throw new Error("Empty Yandex AI response");
  return text;
}

async function generateWithGemini(prompt: string, mode: RequestBody["mode"], key: string) {
  const model = runtimeEnv.GEMINI_MODEL || "gemini-2.5-flash";
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: mode === "quiz" ? { responseMimeType: "application/json" } : undefined }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`Gemini request failed (${response.status})`);
  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.map((x: { text?: string }) => x.text || "").join("") || "";
  if (!text.trim()) throw new Error("Empty Gemini response");
  return text;
}

export async function POST(request: NextRequest) {
  let body: RequestBody;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Некорректный запрос." }, { status: 400 }); }
  if (!body || !Array.isArray(body.lectures) || !["chat", "quiz"].includes(body.mode)) return NextResponse.json({ error: "Некорректные данные." }, { status: 400 });
  const lectures = body.lectures.filter((x): x is Lecture => Boolean(x) && typeof x.title === "string" && typeof x.content === "string").slice(0, 20);
  if (!lectures.length) return NextResponse.json({ error: "Сначала добавьте лекцию." }, { status: 400 });
  const context = lectures.map((x, i) => `Лекция ${i + 1}: ${x.title}\n${x.content}`).join("\n\n").slice(0, MAX_CONTEXT);
  const count = Math.min(15, Math.max(3, Number(body.count) || 5));
  const prompt = body.mode === "chat"
    ? `Ты учебный помощник. Отвечай на русском языке, ясно и кратко. Опирайся только на лекции ниже. Если ответа в них нет, честно сообщи об этом. Указывай название лекции, на которую опираешься.\n\n${context}\n\nВопрос: ${String(body.question || "").slice(0, 2000)}`
    : `Составь ${count} вопросов с 4 вариантами ответа на русском языке по лекциям ниже. Верни ТОЛЬКО JSON в форме {"questions":[{"topic":"тема","question":"вопрос","options":["а","б","в","г"],"answer":0,"explanation":"короткое объяснение с названием лекции"}]}. answer — индекс правильного варианта от 0 до 3. Вопросы должны проверять понимание, а не случайные факты.\n\n${context}`;

  const yandexKey = runtimeEnv.YC_API_KEY;
  const yandexFolderId = runtimeEnv.YC_FOLDER_ID;
  const geminiKey = runtimeEnv.GEMINI_API_KEY;
  if (!((yandexKey && yandexFolderId) || geminiKey)) {
    return NextResponse.json({ error: "ИИ пока не подключён. Добавьте YC_API_KEY и YC_FOLDER_ID либо настройте GEMINI_API_KEY в Cloudflare Worker." }, { status: 503 });
  }

  try {
    let text: string;
    if (yandexKey && yandexFolderId) {
      text = await generateWithYandex(prompt, body.mode, yandexKey, yandexFolderId);
    } else {
      text = await generateWithGemini(prompt, body.mode, geminiKey!);
    }
    if (body.mode === "chat") return NextResponse.json({ text });
    return NextResponse.json({ questions: parseQuiz(text) });
  } catch (error) {
    console.error("AI provider request failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Не удалось получить ответ от AI-сервиса. Проверьте ключ и настройки провайдера." }, { status: 502 });
  }
}
