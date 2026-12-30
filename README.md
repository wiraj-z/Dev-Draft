<h1 align="center">◈ DevDraft</h1>

<p align="center">
  Write technical articles in Markdown, preview code and equations, and publish to a public blog.
</p>

<p align="center">
  <a href="https://github.com/wiraj-z/Dev-Draft/actions/workflows/ci.yml"><img src="https://github.com/wiraj-z/Dev-Draft/actions/workflows/ci.yml/badge.svg" alt="Backend tests"></a>
  <a href="https://github.com/wiraj-z/Dev-Draft/actions/workflows/frontend.yml"><img src="https://github.com/wiraj-z/Dev-Draft/actions/workflows/frontend.yml/badge.svg" alt="Frontend checks"></a>
  <a href="https://github.com/wiraj-z/Dev-Draft/actions/workflows/deploy.yml"><img src="https://github.com/wiraj-z/Dev-Draft/actions/workflows/deploy.yml/badge.svg" alt="Build and deploy"></a>
</p>

<p align="center">
  <strong><a href="https://dev-draft.vercel.app/">Live demo</a></strong> ·
  <a href="#technology-stack">Stack</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#getting-started">Quick start</a> ·
  <a href="#cicd-and-deployment">CI/CD</a>
</p>

## Features

- **Write and preview** Markdown side by side. Import a file, insert a template or check for broken section links and unclosed code fences.
- **Manage drafts and posts** from one dashboard. Edit published articles, export Markdown or back up drafts as JSON.
- **Find articles** by title, author or content. Search and reading-time filters apply to the current page.
- **Resume reading** at the last active heading in up to eight recent articles. Adjust the theme, text size and reading width.

## Technology stack

| Area | Supporting tools |
| --- | --- |
| ![Web · Next.js 16](https://img.shields.io/badge/Web-Next.js_16-4f46e5) | React 19, TypeScript and Tailwind CSS for the [web app](frontend/src/app/) |
| ![Editor · CodeMirror](https://img.shields.io/badge/Editor-CodeMirror-4f46e5) | React Markdown, Highlight.js and KaTeX for [rendering articles](frontend/src/components/blog/markdown/Markdown.tsx) |
| ![API · FastAPI](https://img.shields.io/badge/API-FastAPI-4f46e5) | Python 3.14, Pydantic validation and JWT authentication for [posts and accounts](backend/routers/) |
| ![Data · PostgreSQL 16](https://img.shields.io/badge/Data-PostgreSQL_16-4f46e5) | [SQLAlchemy](backend/src/models.py) with asyncpg, Alembic migrations and Redis 7 for rate limiting |
| ![CI/CD · GitHub Actions](https://img.shields.io/badge/CI%2FCD-GitHub_Actions-4f46e5) | Docker Buildx, Cosign and Docker Compose for signed container deployments |

## Architecture

```mermaid
flowchart TD
    Browser[Browser] -->|Pages| Web[Next.js]
    Browser -->|Autosave| Local[(Local drafts)]
    Web -->|Fetch articles| API
    Browser -->|Sign in and publish| API
    subgraph Server["Docker Compose on Linux"]
        API[FastAPI] -->|Accounts and posts| DB[(PostgreSQL)]
        API -->|Rate limits| Redis[(Redis)]
    end
    API -->|Profile pictures| Cloudinary[Cloudinary]
    API -->|Password resets| Mail[SMTP]
```

**Drafts stay in the browser.** The [editor](frontend/src/components/blog/editor/useDraft.ts) saves drafts per account and pauses saving and publishing if another tab changes the same draft. Drafts do not sync across devices. Restoring a backup creates separate copies.

**Published articles are public.** FastAPI records the signed-in user as the author and checks ownership on every edit or deletion. The preview and public page use the same Markdown renderer.

## Getting started

Use Python 3.14, uv, Node.js 24, npm and Docker with Compose. Start both terminals in the repository root.

### 1. Configure the API

Create `backend/.env` with the settings below. Replace `DB_PASSWORD` with the value of `POSTGRES_PASSWORD` from the [development Compose file](backend/docker-compose.yml). Replace `GENERATED_VALUE` with the output of `python3 -c "import secrets; print(secrets.token_hex(32))"`.

```dotenv
DATABASE_URL=postgresql+asyncpg://postgres:DB_PASSWORD@localhost:5432/blog_db
SECRET_KEY=GENERATED_VALUE
REDIS_URL=redis://localhost:6379
ALLOWED_ORIGINS='["http://localhost:3000"]'
FRONTEND_URL=http://localhost:3000
CLOUDINARY_CLOUD_NAME=unused
CLOUDINARY_API_KEY=unused
CLOUDINARY_API_SECRET=unused
```

<details>
<summary>Profile uploads and password reset emails</summary>

The [settings loader](backend/src/config.py) requires all three Cloudinary fields. Keep `unused` for local writing and reading. Supply Cloudinary credentials to upload profile pictures.

For password resets, set `MAIL_SERVER`, `MAIL_PORT`, `MAIL_FROM` and, if required, `MAIL_USERNAME` and `MAIL_PASSWORD`. Reset links use `FRONTEND_URL`.

</details>

### 2. Start the database, Redis and API

```bash
cd backend
uv sync --locked
docker compose up -d --wait db redis
uv run alembic upgrade head
uv run uvicorn main:app --reload --port 8000
```

Check [database connectivity](http://localhost:8000/health) or open the [interactive API docs](http://localhost:8000/docs).

<details>
<summary>API routes and authentication</summary>

Send the JWT returned by the token endpoint as a bearer token for authenticated requests.

| Request | Access |
| --- | --- |
| `GET /api/posts?skip=0&limit=10` | Public, newest first |
| `GET /api/users/{id}/posts` | Public, filtered by author |
| `POST /api/users/token` | Send the account email as `username` and the password as `password` in a form |
| `GET /api/users/me` | Bearer token |
| `POST /api/posts` | Bearer token and a JSON body with `title` and `content` |
| `PATCH` or `DELETE` on `/api/posts/{id}` | Author only |

</details>

### 3. Start the frontend

In the second terminal, copy the [environment template](frontend/.env.example). It sets `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL` for local development.

```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

Open [DevDraft](http://localhost:3000), create an account and select **Dashboard → New article**. Publish a short post and open its URL in a private window to see the reader view.

## CI/CD and deployment

[Backend CI](.github/workflows/ci.yml) runs pytest on pushes and pull requests to `main`. [Frontend checks](.github/workflows/frontend.yml) run independently for frontend changes.

1. The [deployment workflow](.github/workflows/deploy.yml) checks for changes in `backend/` only after backend CI passes on a push to `main`. The change check, build and deployment all use the tested commit.
2. For backend changes, Buildx builds the [image](backend/Dockerfile.prod) for `linux/amd64` and `linux/arm64`. GitHub Actions pushes it to GitHub Container Registry and signs its digest with Cosign.
3. The workflow connects over SSH. The server verifies the signature and pulls the image by digest.
4. [Docker Compose](backend/docker-compose.prod.yml) waits for PostgreSQL and Redis health checks. The API runs migrations before starting two Gunicorn workers with Uvicorn.

The frontend runs on Vercel and the backend on an Oracle Cloud VM. Nginx and the domain are configured outside this repository.

<details>
<summary>Server setup and deployment configuration</summary>

Use a Linux host with Docker Compose and Cosign. Configure the GitHub `production` environment with `SERVER_IP`, `VPS_USER`, `VPS_SSH_KEY`, `GHCR_PULL_TOKEN` and the service secrets in the workflow's **Render .env from secrets** step.

The workflow copies the environment and Compose files to `~/blog`. Cosign checks the signing workflow identity and GitHub's OIDC issuer. PostgreSQL and Redis use named volumes and an internal network. Use `db` and `redis` as hostnames in production connection URLs.

</details>

## Testing

Run these commands from the repository root after local setup.

```bash
(cd backend && uv run pytest tests/ -v --tb=short)
cd frontend
npm run lint
npm run typecheck
npm test
npm run build
npm run check:bundle
```

The [API tests](backend/tests/conftest.py) use in-memory SQLite and disable rate limiting, even though CI starts PostgreSQL.

<details>
<summary>Browser tests with Playwright</summary>

Run from `frontend/`. The suite starts a temporary frontend and an API fixture on ports 38742 and 38741. Both ports must be free.

```bash
npx playwright install chromium firefox webkit
npm run test:browser
```

</details>

## Author and license

Sayuranga Wiraj · [MIT License](LICENSE)
