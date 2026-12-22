# CAPTCHA for the contact email

A small Cloudflare Worker. The website shows a Cloudflare Turnstile CAPTCHA, and this Worker gives out the contact address only after checking that it was passed. The address is saved in Cloudflare, so it is never in this repo.

## Set it up

It needs a free Cloudflare account.

1. In Cloudflare, open **Turnstile** and select **Add widget**. Name it `VocabQuest`, add the hostname `darkwolfhunter007.github.io`, choose the **Managed** mode and select **Create**. Keep the page open: it shows a site key and a secret key.
2. Press this button, connect GitHub when asked, and fill in the secret key and the contact email. Then deploy.

   [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/DarkWolfHunter007/vocabquest-website/tree/main/email-captcha)

3. Put the site key and the address of the Worker (it ends in `.workers.dev`) at the top of `assets/contact.js`. Both are safe to be public. The secret key and the email are not: keep them only in Cloudflare.

To change the email later, open the Worker in Cloudflare, then **Settings**, then **Variables and Secrets**.
