# Frontend

Next.js frontend for the FastAPI Blog API.

For full documentation, see **[FRONTEND_DOCUMENTATION.md](./FRONTEND_DOCUMENTATION.md)**.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Ensure the FastAPI backend is running at the URL configured in `NEXT_PUBLIC_API_URL` (default: `http://localhost:8000`).

## Frontend checks

Use Node 24 and install dependencies with `npm ci`. Run the following from `frontend/`.

```bash
npm test
npm run lint
npx tsc --noEmit
npx playwright install chromium
npm run test:browser
npm run build
```

The browser suite starts a temporary copy of the frontend on loopback port 38742 and an in-memory API fixture on port 38741. Both ports must be free. The suite does not need a running backend or a real account. The separate build keeps fixture URLs out of the regular `npm start` build.

The dashboard shows published articles from the existing API and drafts saved in the current browser. Use **New article** on the dashboard to start an independent draft. Drafts are scoped to the signed-in user. Export a Markdown file before clearing browser storage or switching devices.
