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
npm run typecheck
npx playwright install chromium firefox webkit
npm run test:browser
npm run build
npm run check:bundle
```

The browser suite starts a temporary copy of the frontend on loopback port 38742 and an in-memory API fixture on port 38741. Both ports must be free. The suite does not need a running backend or a real account. The separate build keeps fixture URLs out of the regular `npm start` build.

The dashboard shows published articles from the existing API and drafts saved in the current browser. Use **New article** on the dashboard to start an independent draft. Drafts are scoped to the signed-in user. Export a Markdown file before clearing browser storage or switching devices.

Use `npm run test:browser -- --project=chromium` for a single engine. On supported Linux hosts use `npx playwright install --with-deps chromium firefox webkit` to include OS libraries. The frontend workflow runs the three engines sequentially against the fixture. Tests check keyboard operation, accessibility, article geometry, draft recovery and publishing. The build check totals compressed client JavaScript and CSS across all routes and lazy chunks. It allows 800 KiB overall and 230 KiB per asset.

## Writing and reading

- Use **Account settings → Appearance** for theme, motion, text size and reading width. **Editor** controls the starting mode, line numbers, wrapping, typography and preview scrolling. Preferences apply to the current browser.
- Open the command palette with Ctrl+K or ⌘K outside the editor. In the editor the same shortcut inserts a link. Type `/` on a new line for blocks and templates. **Writing tools** lists shortcuts and runs local Markdown checks, including section targets like `#section-install`. It cannot verify remote destinations.
- The editor and reader use the same Markdown component. Existing post bodies and code fences stay intact. If a Markdown file starts with a simple front matter title, the importer offers to use that title and remove the header. Decline to keep the original file intact.
- **Dashboard → Local drafts** exports a JSON backup for the signed-in account. Keep it private because it contains unencrypted article text. Restoring imports new local copies, including copies of edits to published articles. Existing drafts stay intact. Markdown export saves just the body.
- If another tab changes a draft, the stale editor pauses local saving and publishing. Save a separate copy or reload the latest version. These browser checks cannot detect changes made on a different device. Check the save indicator before leaving, especially after a storage or session error.
- The reader remembers up to eight recent articles and their last active headings per account or guest browser. Clearing site data removes this history, local preferences and drafts.
