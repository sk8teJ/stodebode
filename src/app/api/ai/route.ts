import { NextRequest, NextResponse } from "next/server";

type Lecture = { title: string; content: string };
type RequestBody = { mode: "chat" | "quiz"; lectures: Lecture[]; question?: string; count?: number };
const MAX_CONTEXT = 30000;

export async function POST(request: NextRequest) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return NextResponse.json({ error: "AI пока не подключён. Добавьте ключ проекта Gemini на сервере." }, { status: 503 });

  let body: RequestBody;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Некорректный запрос." }, { status: 400 }); }
  if (!Array.isArray(body.lectures) || !["chat", "quiz"].includes(body.mode)) return NextResponse.json({ error: "Некорректные данные." }, { status: 400 });
  const lectures = body.lectures.filter((x) => typeof x.title === "string" && typeof x.content === "string").slice(0, 20);
  if (!lectures.length) return NextResponse.json({ error: "Сначала добавьте лекцию." }, { status: 400 });
  const context = lectures.map((x, i) => `Лекция ${i + 1}: ${x.title}\n${x.content}`).join("\n\n").slice(0, MAX_CONTEXT);
  const count = Math.min(15, Math.max(3, Number(body.count) || 5));
  const prompt = body.mode === "chat"
    ? `Ты учебный помощник. Отвечай на русском языке, ясно и кратко. Опирайся только на лекции ниже. Если ответа в них нет, честно сообщи об этом. Указывай название лекции, на которую опираешься.\n\n${context}\n\nВопрос: ${String(body.question || "").slice(0, 2000)}`
    : `Составь ${count} вопросов с 4 вариантами ответа на русском языке по лекциям ниже. Верни ТОЛЬКО JSON в форме {"questions":[{"topic":"тема","question":"вопрос","options":["а","б","в","г"],"answer":0,"explanation":"короткое объяснение с названием лекции"}]}. answer — индекс правильного варианта от 0 до 3. Вопросы должны проверять понимание, а не случайные факты.\n\n${context}`;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: body.mode === "quiz" ? { responseMimeType: "application/json" } : undefined }),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) return NextResponse.json({ error: response.status === 429 ? "Бесплатный лимит AI временно исчерпан. Попробуйте позже." : "AI-сервис сейчас недоступен." }, { status: 502 });
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.map((x: { text?: string }) => x.text || "").join("") || "";
    if (!text) throw new Error("Empty response");
    if (body.mode === "chat") return NextResponse.json({ text });
    const parsed = JSON.parse(text);
    const questions = Array.isArray(parsed.questions) ? parsed.questions.filter((q: { question?: unknown; options?: unknown; answer?: unknown; explanation?: unknown; topic?: unknown }) => typeof q.question === "string" && Array.isArray(q.options) && q.options.length === 4 && q.options.every((x: unknown) => typeof x === "string") && Number.isInteger(q.answer) && Number(q.answer) >= 0 && Number(q.answer) <= 3 && typeof q.explanation === "string" && typeof q.topic === "string") : [];
    if (!questions.length) throw new Error("Invalid quiz");
    return NextResponse.json({ questions });
  } catch {
    return NextResponse.json({ error: "Не удалось получить корректный ответ AI. Попробуйте ещё раз." }, { status: 502 });
  }
}
