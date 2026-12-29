# ContribFlow
Tracks your open-source work: repositories, issues, pull requests, reviews, CI and a dashboard.

## Stack and layout
Java 21, Spring Boot, PostgreSQL, React, Vite. One application serves the API and the built UI.
- `src/main/java/com/contribflow/`: auth, security, github, issue, pullrequest, sync, dashboard
- `src/main/resources/schema.sql`: database schema, applied at startup
- `frontend/`: React source

## Environment (.env locally, .env.prod in production)
DB_PASSWORD, TOKEN_ENCRYPTION_KEY (32 random bytes, Base64), GITHUB_CLIENT_ID,
GITHUB_CLIENT_SECRET, GITHUB_APP_ID, GITHUB_APP_SLUG, GITHUB_PRIVATE_KEY_PATH,
GITHUB_WEBHOOK_SECRET. Optional locally: DB_URL, DB_USERNAME.

## Local setup
1. Install JDK 21, Node 22 and PostgreSQL. Create a database named `contrib`.
2. In `frontend`: `npm install`, then `npm run build`.
3. In the project root: `./mvnw spring-boot:run`, then open http://localhost:8080.
4. Tests: `./mvnw clean test` (needs PostgreSQL).

## GitHub App
- Homepage: the app's base URL
- Callback: BASE/login/oauth2/code/github
- Setup URL: BASE/api/github/setup (redirect on update)
- Webhook: BASE/api/github/webhook, JSON, with your webhook secret
- Read access: metadata, issues, pull requests, checks, commit statuses
- Events: issues, issue comment, pull request, pull request review,
  pull request review comment, check run, check suite, status
- Convert the key: `openssl pkcs8 -topk8 -nocrypt -in app.pem -out app-pkcs8.pem`

Locally, relay webhooks with smee.io.

## API
- Auth: `/api/auth/me`, `/api/auth/csrf`, `/api/auth/logout`
- GitHub: `/api/github/install`, `setup`, `sync`, `installations`, `webhook`
- Repositories: `/api/repositories/authorized`, `tracked`
- Work: `/api/issues`, `/api/contributions/{repo}/{number}`, `/api/pulls`
- Sync and dashboard: `/api/sync`, `/api/comments/{repo}/{number}`, `/api/dashboard`

## Deployment
1. Create `.env.prod` with new production secrets and a separate GitHub App.
2. Put `app-pkcs8.pem` in the project root, readable by user 1000.
3. `docker compose --env-file .env.prod up -d --build`
4. Put an HTTPS reverse proxy in front of 127.0.0.1:8080.
5. Set BASE in the GitHub App to your https domain. Back up the database.

## Known limitations
- Run a single app instance.
- Schema changes are applied by script, with no migration tool.
- Private repository access is refreshed during sync.
- Issue comments have an API but no screen.
- Old webhook delivery IDs are never purged.
