const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }
    if (url.pathname === "/health") {
      return Response.json({ ok: true, service: "VoiceForge API" }, { headers: cors });
    }
    if (url.pathname !== "/chat" || request.method !== "POST") {
      return Response.json({ error: "Not found" }, { status: 404, headers: cors });
    }
    if (!env.GROQ_API_KEY) {
      return Response.json({ error: "GROQ_API_KEY secret is missing in the Worker." }, { status: 500, headers: cors });
    }
    try {
      const body = await request.json();
      if (!Array.isArray(body.messages) || body.messages.length === 0) {
        return Response.json({ error: "A messages array is required." }, { status: 400, headers: cors });
      }
      const messages = body.messages.slice(-16).map(m => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: String(m.content || "").slice(0, 4000)
      }));
      const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.GROQ_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-20b",
          messages: [
            { role: "system", content: "You are VoiceForge, a helpful, concise, natural voice assistant. Answer clearly and conversationally. Avoid markdown tables unless requested. Keep spoken answers reasonably brief." },
            ...messages
          ],
          temperature: 0.7,
          max_completion_tokens: 700
        })
      });
      const data = await upstream.json();
      if (!upstream.ok) {
        const message = data?.error?.message || `Groq returned HTTP ${upstream.status}`;
        return Response.json({ error: message }, { status: upstream.status, headers: cors });
      }
      const reply = data?.choices?.[0]?.message?.content || "";
      return Response.json({ reply }, { headers: { ...cors, "Cache-Control": "no-store" } });
    } catch (error) {
      return Response.json({ error: error.message || "Unexpected Worker error." }, { status: 500, headers: cors });
    }
  }
};