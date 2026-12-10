// Публичный API платформы MeTeMeLe (Cloudflare Workers).
// Задеплоить: npx wrangler deploy
// Секреты:   npx wrangler secret put ORCAROUTER_API_KEY

import { askForReply, createLimiter, clientIp, corsHeaders, errorPayload, parseChatRequest } from "./ai.js";

const checkLimit = createLimiter();

function json(body, status, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...extraHeaders },
  });
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env.ALLOWED_ORIGINS);
    const id = crypto.randomUUID();
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/health")) {
      return json(
        {
          ok: true,
          name: "MeTeMeLe AI API",
          endpoints: {
            "POST /api/chat": "вопрос по тексту урока",
            "GET /health": "проверка, что сервис работает",
          },
          workersAI: Boolean(env.AI),
          model: env.WORKERS_AI_MODEL,
        },
        200,
        cors,
      );
    }

    if (url.pathname !== "/api/chat") {
      return json({ ok: false, error: { code: "not_found", message: "Такого адреса нет." } }, 404, cors);
    }

    if (request.method !== "POST") {
      return json({ ok: false, error: { code: "method_not_allowed", message: "Нужен метод POST." } }, 405, cors);
    }

    const limit = checkLimit(clientIp(request));
    if (!limit.ok) {
      return json(
        { ok: false, error: { code: limit.reason, message: "Слишком много запросов. Подождите немного.", retryAfter: limit.retryAfter, requestId: id } },
        429,
        { ...cors, "Retry-After": String(Math.ceil(limit.retryAfter)) },
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, error: { code: "bad_json", message: "Тело запроса должно быть JSON." } }, 400, cors);
    }

    try {
      const { lesson, messages } = parseChatRequest(body);
      const { reply, model, provider } = await askForReply({
        ai: env.AI,
        aiModel: env.WORKERS_AI_MODEL,
        lesson,
        messages,
        apiKey: env.ORCAROUTER_API_KEY,
        baseUrl: env.ORCA_BASE_URL,
        model: env.ORCA_MODEL,
      });
      return json({ ok: true, reply, model, provider, requestId: id }, 200, cors);
    } catch (error) {
      console.error(id, error.code || "", error.message);
      const extra = error.retryAfter ? { ...cors, "Retry-After": String(Math.ceil(error.retryAfter)) } : cors;
      return json(errorPayload(error, id), error.status || 500, extra);
    }
  },
};
