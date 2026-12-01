# VoiceForge — Hugging Face website + Vercel backend + Groq AI

This package keeps the VoiceForge website on your existing **Hugging Face Static Space** and runs the private API proxy as a **Vercel Serverless Function**. Groq generates text replies. The browser's Web Speech API handles speech recognition and spoken replies.

## What this version does
- Hugging Face Static Space: hosts the website for free.
- Vercel Hobby project: hosts `api/chat.js` as the backend function.
- Groq: generates AI text responses, subject to Groq's current model availability and rate limits.
- Browser: microphone speech recognition and text-to-speech using browser/device support.

This is browser voice chat, not a real-time audio model and not actual mobile/PSTN/Exotel calling. Speech recognition availability and quality depend on Chrome/Edge, browser settings, device, and language. Browser speech recognition may use the browser provider's service.

## 1. Deploy the backend on Vercel
1. In Vercel, choose **New Project** and upload the contents of this extracted `voiceforge-free` folder (or drag the folder itself).
2. Keep the project under your **Hobby** team and deploy. The project includes `api/chat.js` and a small root status page.
3. After deployment, copy the project's base URL, e.g. `https://your-project.vercel.app`.
4. In Vercel, open **Project → Settings → Environment Variables**.
5. Add a variable named `GROQ_API_KEY`, paste your Groq API key as its value, and enable it for Production (and Preview if desired).
6. Save the variable, then open **Deployments** and redeploy the latest deployment so the function receives it.
7. Test the base URL: it should show the VoiceForge API status page. The chat endpoint is `/api/chat`.

Do not put the Groq key in `config.js`, Hugging Face files, or browser code. Do not send the key in chat.

## 2. Connect your existing Hugging Face Static Space
1. Open `huggingface-static/config.js` in this package.
2. Replace `https://YOUR-VERCEL-PROJECT.vercel.app` with your actual Vercel base URL (no trailing slash and no `/api/chat`).
3. Upload the **contents** of the `huggingface-static` folder to the root of your existing Hugging Face Static Space repository, replacing the old files, and commit the changes.
4. Open/reload your Hugging Face Space, allow microphone access, and use the Start Conversation button.

## 3. Test the backend
The website sends a POST request to `https://YOUR-VERCEL-PROJECT.vercel.app/api/chat` with JSON containing a `messages` array. A successful response contains `{ "reply": "..." }`.

## Notes
- Vercel Hobby and Groq free-tier limits apply and can change. This is not guaranteed unlimited hosting or inference.
- If Vercel reports a function timeout or Groq rate-limit/model error, check the deployment logs and Groq console.
- The API currently permits cross-origin requests so the Hugging Face Static Space can call it. Do not expose your Groq API key in client-side files.
