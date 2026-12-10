// Локальный сервер API платформы MeTeMeLe (Node.js, без зависимостей).
// Запуск:  ORCAROUTER_API_KEY=sk-orca-... npm start
// Порт по умолчанию 8787. Ключ никогда не храните в этом файле.

import { createServer } from "node:http";
import { askAI, createLimiter, clientIp, corsHeaders, errorPayload, parseChatRequest } from "./ai.js";

const PORT = Number(process.env.PORT) || 8787;
const checkLimit = createLimiter();

function send(request, response, status, body, extraHeaders = {}) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    ...corsHeaders(request, process.env.ALLOWED_ORIGINS || "*"),
    ...extraHeaders,
  };
  response.writeHead(status, headers);
  response.end(JSON.stringify(body));
}

async function readJson(request, maxBytes = 200_000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBytes) throw Object.assign(new Error("Запрос слишком большой."), { status: 413 });
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

const server = createServer(async (request, response) => {
  const id = crypto.randomUUID();
  const url = new URL(request.url, "http://localhost");

  if (request.method === "OPTIONS") {
    response.writeHead(204, corsHeaders(request, process.env.ALLOWED_ORIGINS || "*"));
    response.end();
    return;
  }

  if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/health")) {
    send(request, response, 200, {
      ok: true,
      name: "MeTeMeLe AI API (local)",
      endpoints: { "POST /api/chat": "вопрос по тексту урока", "GET /health": "проверка сервиса" },
      hasKey: Boolean(process.env.ORCAROUTER_API_KEY),
      model: process.env.ORCA_MODEL || "orcarouter/free",
    });
    return;
  }

  if (url.pathname !== "/api/chat") {
    send(request, response, 404, { ok: false, error: { code: "not_found", message: "Такого адреса нет." } });
    return;
  }

  if (request.method !== "POST") {
    send(request, response, 405, { ok: false, error: { code: "method_not_allowed", message: "Нужен метод POST." } });
    return;
  }

  const limit = checkLimit(clientIp(request));
  if (!limit.ok) {
    send(
      request,
      response,
      429,
      { ok: false, error: { code: limit.reason, message: "Слишком много запросов. Подождите немного.", retryAfter: limit.retryAfter, requestId: id } },
      { "Retry-After": String(Math.ceil(limit.retryAfter)) },
    );
    return;
  }

  try {
    const body = await readJson(request);
    const { lesson, messages } = parseChatRequest(body);
    const { reply, model } = await askAI({
      lesson,
      messages,
      apiKey: process.env.ORCAROUTER_API_KEY,
      baseUrl: process.env.ORCA_BASE_URL,
      model: process.env.ORCA_MODEL,
    });
    send(request, response, 200, { ok: true, reply, model, requestId: id });
  } catch (error) {
    if (error instanceof SyntaxError) {
      send(request, response, 400, { ok: false, error: { code: "bad_json", message: "Тело запроса должно быть JSON." } });
      return;
    }
    console.error(id, error.code || "", error.message);
    send(request, response, error.status || 500, errorPayload(error, id));
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`MeTeMeLe AI API: http://127.0.0.1:${PORT}`);
  if (!process.env.ORCAROUTER_API_KEY) console.warn("Нет ORCAROUTER_API_KEY — запросы к ИИ вернут ошибку 500.");
});
