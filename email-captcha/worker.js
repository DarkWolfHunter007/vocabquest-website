// Gives out the contact address only to someone who has just passed the CAPTCHA on the website.
// The address and the secret key are saved in Cloudflare as secrets, never in this repo.
const SITE = 'https://darkwolfhunter007.github.io';
const HEADERS = { 'Access-Control-Allow-Origin': SITE, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
const reply = (text, status) => new Response(text, { status, headers: HEADERS });

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return reply('Nothing here', 405);
    const token = await request.text();
    if (!token || token.length > 2048) return reply('CAPTCHA not passed', 403);

    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: env.TURNSTILE_SECRET_KEY,
        response: token,
        remoteip: request.headers.get('CF-Connecting-IP') ?? undefined,
      }),
    });
    const result = check.ok ? await check.json() : {};
    const passed = result.success && result.hostname === new URL(SITE).hostname && result.action === 'email';
    return passed ? reply(env.CONTACT_EMAIL.trim(), 200) : reply('CAPTCHA not passed', 403);
  },
};
