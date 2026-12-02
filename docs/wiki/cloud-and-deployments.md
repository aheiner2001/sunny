# Cloud Infrastructure, Auth & Deployments

---

## 1. Dual Hosting & Base Paths

| Environment | Hosting | Base Path (`NEXT_PUBLIC_BASE_PATH`) | Deploy Trigger |
| :--- | :--- | :--- | :--- |
| **Production / Preview** | Vercel | `""` (root `/`) | Automatic on branch / PR push |
| **Static Backup** | GitHub Pages | `"/sunny"` | `.github/workflows/deploy.yml` on push to `main` |

- Always construct static `public/` asset URLs using `withBasePath()` (`src/lib/basePath.ts`) so icons, logos, and sounds work on both `/` and `/sunny`.
- Dynamic routes (`/inspect`, `/vehicles/detail`) use query params (`?id=...`) to work on static exports (`public/404.html` SPA redirect fallback).
- Run `node scripts/check-hosting-build.mjs` and check `.github/workflows/hosting-safety.yml` before merging to `main`.

---

## 2. Firebase Environment Isolation

- `src/lib/firebase.ts` reads `NEXT_PUBLIC_FIREBASE_*` environment variables.
- Vercel **Preview** deployments should remain bound to the **test/staging** Firebase project so PR testing never pollutes production fleet records.

---

## 3. AWS Serverless Reporting API (`courses/itm300/aws-lambda/index.mjs`)

- **Runtime:** Node.js 22 (zero external `node_modules` bundled; uses built-in `node:crypto` + Lambda runtime `@aws-sdk/client-secrets-manager` and `@aws-sdk/client-sesv2`).
- **Dual-Trigger Execution:**
  1. **Amazon EventBridge (Scheduled Cron):** Invokes `handler` directly (`!isHttpApi`) to compute the weekly `America/Denver` report and email CSVs via Amazon SES.
  2. **Amazon API Gateway (HTTP API):** Routes `GET /reports/weekly/preview`, `POST /email`, `POST /preview`, and `GET /training/gaps`.
- **Stateless Firebase JWT Security:**
  - Every HTTP API request (except `OPTIONS` CORS preflight) requires `Authorization: Bearer <Firebase_ID_Token>`.
  - `verifyFirebaseIdToken()` fetches and caches Google's JWKS keys (`https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com`), validates RS256 signature, `exp`, `iat`, `aud`, `iss`, and `sub` (returning **HTTP 401** on failure).
  - `authorizeManagerHttpRequest()` verifies manager role via Firebase custom claims or authoritative Firestore `users` lookup via `X-Sunny-User-Id` (returning **HTTP 403** if non-manager). Never trust `?role=manager` query params.
- **Automated Lambda CI/CD:** `.github/workflows/deploy-lambda.yml` runs `node --check index.mjs`, packages `deployment.zip`, authenticates via AWS OIDC (or secrets fallback), and publishes to AWS Lambda on pushes to `main` touching `courses/itm300/aws-lambda/**`.
- **Frontend Client:** `src/lib/weeklyReportApi.ts` calls `ensureAuth()` → `firebaseUser.getIdToken()` and passes `Authorization: Bearer <token>` + `X-Sunny-User-Id`. Override API URL with `NEXT_PUBLIC_WEEKLY_REPORT_API_URL` if redeploying to a new API Gateway.
