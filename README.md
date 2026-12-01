# TikTok Username Checker

## Run locally
Requires Node.js 18 or newer.

```bash
npm start
```
Open http://localhost:3000

## Deploy
Deploy this folder to a Node.js hosting provider that supports Node 18+ and run `npm start`. This is a server-backed site, not a static HTML-only site.

## Accuracy and safety
- The checker makes one best-effort request to the public TikTok profile page.
- A detected public profile means the name is in use.
- A missing public profile is **not proof** the name is available: TikTok may reserve or hold it.
- TikTok may block or change its public page response, in which case the checker reports "could not confirm".
- Final availability is confirmed only inside TikTok when editing your username.
- No TikTok login, password, session cookie, or verification code is requested.
