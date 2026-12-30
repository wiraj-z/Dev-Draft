# DevDraft

[![Backend tests](https://github.com/wiraj-z/Dev-Draft/actions/workflows/ci.yml/badge.svg)](https://github.com/wiraj-z/Dev-Draft/actions/workflows/ci.yml)
[![Build and deploy](https://github.com/wiraj-z/Dev-Draft/actions/workflows/deploy.yml/badge.svg)](https://github.com/wiraj-z/Dev-Draft/actions/workflows/deploy.yml)

DevDraft is a blogging app for technical articles. Authors write in Markdown, preview code and equations, and publish from a single workspace. Readers can browse by author and resume an article at the last section they read.

DevDraft pairs a Next.js frontend with a FastAPI backend. A [GitHub Actions pipeline](#cicd-and-deployment) builds and signs the backend image, then deploys it to a Linux server over SSH.

## Features

### Writing and publishing

- Start a draft or import a Markdown file. Switch between writing, split view and preview in the CodeMirror editor.
- Check for missing section links, skipped heading levels, unclosed code fences and missing image descriptions.
- Manage drafts and published articles from one dashboard. Export individual Markdown files or back up all drafts as JSON. Restoring a backup creates new copies.
- Update your profile, change your password or request a password reset by email.

### Reading and discovery

- Search the articles on the current page by title, author or content. Filter by reading time and sort by date or length.
- Jump between headings using the table of contents. The browser remembers the last active heading for up to eight recent articles.
- Adjust the theme, text size and reading width. Open an author's page to see their other posts.

## Application architecture

```mermaid
flowchart TD
    Browser["Browser"] -->|Page requests| Web["Next.js"]
    Browser -->|Autosave| Local["Local drafts and preferences"]
    Web -->|Public articles| API
    Browser -->|Sign in and publish| API
    subgraph Server["Linux server with Docker Compose"]
        API["FastAPI"] -->|Accounts and posts| DB[("PostgreSQL 16")]
        API -->|Rate limits| Redis[("Redis 7")]
    end
    API -->|Profile pictures| Images["Cloudinary"]
    API -->|Password reset links| Mail["SMTP"]
```

| Component | Implementation |
| --- | --- |
| [Web application](frontend/src/app/) | Next.js 16 App Router, React 19, TypeScript and Tailwind CSS. Server components fetch public articles. Client components handle editing and account actions. |
| [Markdown renderer](frontend/src/components/blog/markdown/Markdown.tsx) | The editor preview and article page share the same renderer for tables, syntax highlighting and KaTeX equations. |
| [REST API](backend/routers/) | FastAPI validates requests with Pydantic, authenticates users with JWTs and checks ownership before edits or deletions. SlowAPI limits login attempts and post changes using Redis. |
| [Data model](backend/src/models.py) | Async SQLAlchemy maps users, posts and password reset tokens to PostgreSQL. [Alembic](backend/alembic/versions/) tracks schema changes. |

### From draft to published article

The [editor](frontend/src/components/blog/editor/useDraft.ts) saves drafts in browser storage for the signed-in account. If another tab changes the same draft, the older tab pauses saving and publishing. Drafts do not sync across devices.

When you select **Publish**, the [API client](frontend/src/lib/api/posts.ts) sends the title and Markdown body to FastAPI. The server assigns the authenticated user as the author and returns the saved post. The editor then opens the article at `/blog/{id}`. Readers can open it without an account.

## Run locally

Use Python 3.14, uv, Node.js 24, npm and Docker with Compose. Start each terminal in the repository root.

### API and data services

Create `backend/.env` with the following local settings. Replace `DB_PASSWORD` with the `POSTGRES_PASSWORD` value from [docker-compose.yml](backend/docker-compose.yml). Replace `GENERATED_VALUE` with the output of `python3 -c "import secrets; print(secrets.token_hex(32))"`.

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

The [settings loader](backend/src/config.py) requires all three Cloudinary fields at startup. Supply real values for profile uploads. For password reset emails, configure `MAIL_SERVER`, `MAIL_PORT`, `MAIL_FROM` and, if needed, `MAIL_USERNAME` and `MAIL_PASSWORD`.

Run PostgreSQL and Redis in Docker and the API on the host.

```bash
cd backend
uv sync --locked
docker compose up -d --wait db redis
uv run alembic upgrade head
uv run uvicorn main:app --reload --port 8000
```

Check [database connectivity](http://localhost:8000/health) or open the [interactive API docs](http://localhost:8000/docs).

### Frontend

In a second terminal, copy the [environment template](frontend/.env.example) and start Next.js.

```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

Open [DevDraft](http://localhost:3000). The template sets `NEXT_PUBLIC_API_URL` to the API origin and `NEXT_PUBLIC_SITE_URL` to the site origin. Both values are public.

Try the publishing flow by [creating an account](http://localhost:3000/register), opening the [dashboard](http://localhost:3000/dashboard) and selecting **New article**. Add a title and body, publish, then open the article URL in a private window.

## API overview

| Request | Purpose | Access |
| --- | --- | --- |
| `GET /api/posts?skip=0&limit=10` | Fetch the ten newest posts with pagination metadata | Public |
| `GET /api/users/{id}/posts` | List articles by author | Public |
| `POST /api/users/token` | Exchange form fields `username` (email) and `password` for a JWT | Public |
| `GET /api/users/me` | Read the signed-in user's profile | Bearer token |
| `POST /api/posts` | Publish an article with `title` and `content` | Bearer token |
| `PATCH` or `DELETE /api/posts/{id}` | Edit or remove an article | Author only |

## CI/CD and deployment

1. [Backend CI](.github/workflows/ci.yml) runs pytest on pushes and pull requests to `main`. When the workflow finishes on `main`, the [deployment workflow](.github/workflows/deploy.yml) checks for changes under `backend/`.
2. For backend changes, Docker Buildx builds the [production image](backend/Dockerfile.prod) for `linux/amd64` and `linux/arm64`. GitHub Actions pushes it to GitHub Container Registry and signs its digest with Cosign using GitHub's OIDC identity.
3. The deploy job copies the [Compose file](backend/docker-compose.prod.yml) and environment settings to `~/blog` over SSH. The Linux VM verifies the signing workflow identity and issuer with Cosign, then pulls the image by digest.
4. Docker Compose waits for PostgreSQL and Redis health checks. The API container runs migrations before starting two Gunicorn workers with Uvicorn on port 8000.

PostgreSQL and Redis use named volumes and an internal Docker network.

The current deployment uses Vercel for the frontend and an Oracle Cloud VM for the backend. Nginx and the domain are configured outside this repository.

<details>
<summary>Deployment configuration and limitations</summary>

Install Docker with Compose and Cosign on the VM. Set `SERVER_IP`, `VPS_USER`, `VPS_SSH_KEY`, `GHCR_PULL_TOKEN` and the service secrets listed in the workflow's **Render .env from secrets** step in the GitHub `production` environment. Use the Compose hostnames `db` and `redis` in production connection URLs.

The workflow checks for test completion only, so deployment can proceed after failed tests. The build checks out the default branch, which may have advanced since the test run.

</details>

## Tests and checks

| Directory | Command | Coverage |
| --- | --- | --- |
| `backend/` | `uv run pytest tests/ -v --tb=short` | Account flows, authorization and post operations |
| `frontend/` | `npm run lint && npm run typecheck && npm test` | ESLint, TypeScript and unit tests |
| `frontend/` | `npm run build && npm run check:bundle` | Production build and compressed JavaScript and CSS size limits |
| `frontend/` | `npx playwright install chromium firefox webkit` then `npm run test:browser` | Browser tests with a local API fixture |

The [pytest fixtures](backend/tests/conftest.py) use in-memory SQLite and disable rate limiting, even though CI starts PostgreSQL. The [frontend workflow](.github/workflows/frontend.yml) runs independently of backend deployment. See the [frontend guide](frontend/README.md) for browser test ports and single-engine runs.

## Author and license

Sayuranga Wiraj · [MIT License](LICENSE)
