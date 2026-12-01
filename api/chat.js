// Vercel serverless function for VoiceForge.
// Set GROQ_API_KEY in Vercel -> Project -> Settings -> Environment Variables.


module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: 'GROQ_API_KEY is not configured.'
    });
  }

  try {
    const body = req.body || {};

    if (!Array.isArray(body.messages) || !body.messages.length) {
      return res.status(400).json({
        error: 'A non-empty messages array is required.'
      });
    }

    // Preserve the recruitment instructions sent by the frontend.
    const systemMessage = body.messages.find(
      m => m && m.role === 'system'
    );

    const conversation = body.messages
      .filter(m => m && (m.role === 'user' || m.role === 'assistant'))
      .slice(-20)
      .map(m => ({
        role: m.role,
        content: String(m.content || '').slice(0, 6000)
      }));

    const messages = [
      {
        role: 'system',
        content: systemMessage
          ? String(systemMessage.content || '').slice(0, 12000)
          : 'You are VoiceForge, a concise and helpful AI assistant.'
      },
      ...conversation
    ];

    const upstream = await fetch(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages,
          temperature: 0.3,
          max_completion_tokens: 1000,
          reasoning_effort: 'low'
        })
      }
    );

    const data = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data?.error?.message || 'Groq API request failed.'
      });
    }

    const message = data?.choices?.[0]?.message;

    const reply = message?.content || '';

    if (!reply) {
      return res.status(502).json({
        error: 'Groq returned an empty response.'
      });
    }

    return res.status(200).json({ reply });

  } catch (error) {
    return res.status(500).json({
      error: error.message || 'Unexpected server error.'
    });
  }
};
