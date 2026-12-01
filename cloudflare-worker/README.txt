VOICEFORGE CLOUDFLARE WORKER

1. Create a free Cloudflare account: https://dash.cloudflare.com/sign-up
2. Open Workers & Pages -> Create -> Create Worker.
3. Name it voiceforge-api and deploy the starter Worker.
4. Open the Worker -> Edit code. Replace all code with worker.js from this folder, then Deploy.
5. Open Worker Settings -> Variables and Secrets -> Add.
   Name: GROQ_API_KEY
   Type: Secret
   Value: paste your Groq API key
   Save and redeploy if prompted.
6. Your Worker URL will look like:
   https://voiceforge-api.YOUR-SUBDOMAIN.workers.dev
7. Open the Hugging Face Static Space repository and edit config.js.
   Replace YOUR-WORKER-NAME.YOUR-SUBDOMAIN with your real Worker hostname.
   Commit the change.

TEST:
Open https://YOUR-WORKER-HOST/health
Expected: {"ok":true,"service":"VoiceForge API"}

IMPORTANT:
- Never put your Groq key in the Hugging Face files or browser code.
- Keep the Groq key only as a Cloudflare Worker Secret.
- Free tiers have rate limits and can change.
- Browser speech recognition may send audio to the browser's recognition service.
- This gives browser voice chat, NOT calls to real phone numbers.
