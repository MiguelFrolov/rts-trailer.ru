// Cloudflare Worker для rts-trailer.ru: отдаёт сайт с GitVerse и пересылает заявки в Telegram.
// Секреты TELEGRAM_TOKEN и TELEGRAM_CHAT_ID задаются в настройках Worker, в код их не вписывать.
const HOST = "rts-trailer.ru";
const ORIGIN = "https://rts-trailer.gitverse.site/web-site";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.hostname === "www." + HOST || (url.hostname === HOST && url.protocol === "http:")) {
      url.hostname = HOST;
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === "/lead") return handleLead(request, env, url);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    // /raketa -> /raketa/, иначе сломаются относительные ссылки
    if (!url.pathname.endsWith("/") && !url.pathname.split("/").pop().includes(".")) {
      url.pathname += "/";
      return Response.redirect(url.toString(), 301);
    }
    return servePage(url);
  },
};

async function servePage(url) {
  const res = await fetch(ORIGIN + url.pathname + url.search);
  const type = res.headers.get("Content-Type") || "";
  const isHtml = url.pathname.endsWith("/") || type.startsWith("text/html");

  if (!isHtml) {
    const out = new Response(res.body, res);
    if (res.ok && url.pathname.startsWith("/assets/img/")) {
      out.headers.set("Cache-Control", "public, max-age=604800");
    }
    return out;
  }

  // GitVerse отвечает 200 и на несуществующие адреса, узнаём их по заголовку страницы
  let html = await res.text();
  let status = res.status;
  if (res.ok && html.includes("<title>Страница не найдена")) {
    const own = await fetch(ORIGIN + "/404.html");
    if (own.ok) html = await own.text();
    status = 404;
  }
  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" },
  });
}

async function handleLead(request, env, url) {
  if (request.method !== "POST") return reply(405, false);
  if (request.headers.get("Origin") !== url.origin) return reply(403, false);

  const size = Number(request.headers.get("Content-Length"));
  if (!size || size > 10000) return reply(413, false);

  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(400, false);
  }
  const field = (name) => {
    const value = form.get(name);
    return typeof value === "string" ? value.replace(/[\x00-\x1f\x7f]+/g, " ").trim() : "";
  };

  // Скрытое поле заполняют только боты: отвечаем успехом, но ничего не шлём
  if (field("website")) return reply(200, true);

  const name = field("name");
  const phone = field("phone");
  const email = field("email");
  const digits = phone.replace(/\D/g, "").length;
  if (!name || name.length > 100 || phone.length > 40 || digits < 10 || digits > 15 || email.length > 150) {
    return reply(422, false);
  }
  if (email && !/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email)) return reply(422, false);
  if (!env.TELEGRAM_TOKEN || !env.TELEGRAM_CHAT_ID) {
    console.error("Не заданы TELEGRAM_TOKEN или TELEGRAM_CHAT_ID");
    return reply(503, false);
  }

  // Не чаще одной заявки в 30 секунд с одного адреса
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const throttleKey = new Request(`${url.origin}/__lead/${encodeURIComponent(ip)}`);
  if (await caches.default.match(throttleKey)) return reply(429, false);

  const text = `Заявка с сайта\nИмя: ${name}\nТелефон: ${phone}\nE-mail: ${email || "не указан"}`;
  try {
    const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text }),
    });
    if (!res.ok) {
      console.error("Telegram ответил", res.status);
      return reply(502, false);
    }
  } catch {
    console.error("Telegram недоступен");
    return reply(502, false);
  }
  await caches.default.put(throttleKey, new Response("1", { headers: { "Cache-Control": "max-age=30" } }));
  return reply(200, true);
}

function reply(status, ok) {
  return Response.json({ ok }, { status, headers: { "Cache-Control": "no-store" } });
}
