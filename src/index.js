const ALLOWED_ORIGINS = new Set([
  "https://ernwebstudio.com",
  "https://www.ernwebstudio.com",
]);

function corsHeaders(request) {
  const origin = request.headers.get("Origin");
  const headers = {};
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Vary"] = "Origin";
  }
  return headers;
}

function jsonResponse(data, status, request) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders(request),
    },
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/contact") {
      const cors = corsHeaders(request);

      if (request.method === "OPTIONS") {
        if (!cors["Access-Control-Allow-Origin"]) {
          return new Response(null, { status: 403 });
        }
        return new Response(null, { status: 204, headers: cors });
      }

      if (request.method !== "POST") {
        return jsonResponse({ error: "Method not allowed" }, 405, request);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: "Invalid JSON body" }, 400, request);
      }

      const name = (body.name || "").trim();
      const email = (body.email || "").trim();
      const subject = (body.subject || "").trim();
      const message = (body.message || "").trim();

      if (!name || !email || !message) {
        return jsonResponse({ error: "Missing required fields" }, 400, request);
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        return jsonResponse({ error: "Invalid email" }, 400, request);
      }

      if (!env.RESEND_API_KEY) {
        return jsonResponse({ error: "Server configuration error" }, 500, request);
      }

      const emailSubject = subject || "İletişim formu: " + name;
      const html =
        "<p><strong>Ad:</strong> " +
        escapeHtml(name) +
        "</p>" +
        "<p><strong>E-posta:</strong> " +
        escapeHtml(email) +
        "</p>" +
        "<p><strong>Konu:</strong> " +
        escapeHtml(subject || "—") +
        "</p>" +
        "<p><strong>Mesaj:</strong></p>" +
        "<p>" +
        escapeHtml(message).replace(/\n/g, "<br>") +
        "</p>";

      try {
        const resendRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + env.RESEND_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "İletişim Formu <onboarding@ernwebstudio.com>",
            to: ["ernwebstudio@gmail.com"],
            reply_to: email,
            subject: emailSubject,
            html: html,
          }),
        });

        const resendData = await resendRes.json();

        if (!resendRes.ok) {
          return jsonResponse({ error: "Email delivery failed" }, 502, request);
        }

        return jsonResponse({ ok: true, id: resendData.id || null }, 200, request);
      } catch {
        return jsonResponse({ error: "Email delivery failed" }, 502, request);
      }
    }

    return env.ASSETS.fetch(request);
  },
};
