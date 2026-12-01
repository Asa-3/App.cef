# Vercel deployment runbook — App.cef

**Status:** operational runbook; production activation is blocked until the application is reconciled and integrated into `main`.
**Vercel project:** `app-cef` (team `appcef`)
**Git repository:** `Asa-3/App.cef`
**Intended production branch:** `main`

## 1. Current verified state

- Vercel is connected to `Asa-3/App.cef`.
- The project framework is Vite.
- The effective build entrypoint currently observed is the repository root (`.`).
- The current `main` branch has no root `package.json` and no `app/package.json`.
- The application package manifest is present at `app/package.json` on `recovery/restore-complete-app`.
- Recent production and preview builds fail before compilation because npm cannot find `/vercel/path0/package.json`.
- The project has environment entries named `VITE_APP_NAME`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY`. Do not copy their values into Git, issues, pull requests, or this document.
- The project currently reports its latest deployment as `ERROR`. Do not promote a failed deployment or use it as a rollback target.

This runbook records the intended procedure. It does not claim that a healthy production deployment or successful rollback test exists.

## 2. Root Directory and build settings

Do **not** change the project's global Root Directory to `app` until the complete application structure has been reviewed and integrated into `main`.

Reason: Vercel's Root Directory is a project-level setting. At present, `main` does not contain `app/`; setting the Root Directory to `app` now would not make the production branch buildable.

After the application integration is approved:

1. Confirm `main/app/package.json`, its lockfile, and all required source/configuration files exist in the same integrated commit.
2. Confirm the app's documented build command succeeds from `app/` (currently `npm run build`, which runs `tsc -b && vite build`).
3. In Vercel Project Settings → Build and Development Settings, set **Root Directory** to `app`.
4. Keep the framework as Vite unless the integrated project changes framework.
5. Trigger a Preview build from the approved integration candidate and inspect its complete build log.
6. Do not change production traffic or promote until the Preview is READY and application acceptance checks pass.

## 3. Preview Deployments

- Keep Preview Deployments enabled for pull requests and non-production branches.
- A Preview is a test environment, not proof of production readiness.
- Verify the Preview commit SHA and branch match the pull request under review.
- Run install, typecheck, build, smoke, authentication, and relevant integration checks.
- Record the Preview URL and evidence in the pull request without exposing environment values.
- If a preview build fails because its branch lacks the application directory, record the failure; do not compensate by changing the global Root Directory prematurely.

## 4. Production branch and release

The intended production branch is `main`. Confirm the Vercel Git settings use `main` as the Production Branch.

Production release gate:

- Application reconciliation is complete and approved.
- The tested application files are integrated into `main` through a reviewed pull request.
- Root Directory is set to `app` only after that integration.
- A Preview built from the same candidate passes the agreed checks.
- Required environment variables exist in the correct Vercel environments.
- No secret is embedded in browser-exposed `VITE_*` variables.
- The release is explicitly approved by the responsible team.

Do not merge an incomplete recovery branch or promote an ERROR deployment to satisfy this checklist.

## 5. Environment variables and secrets

Current variable **names** observed in Vercel:

- `VITE_APP_NAME`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

The `VITE_*` prefix means values are exposed to client-side code. Only public configuration and public/publishable keys belong there. Never put Supabase `service_role` keys, passwords, private API keys, access tokens, or other server secrets in a `VITE_*` variable.

Store server-only secrets in server-side runtime variables and use the relevant backend/Edge Function. Use separate values/scopes for Production, Preview, and Development where appropriate. Rotate any credential that was accidentally committed or exposed. Do not paste values into GitHub issues or PRs.

## 6. Rollback procedure

Rollback is a production-impacting action. Perform it only when a known-good, previously successful production deployment exists and the responsible release owner authorizes the action.

1. Open Vercel → project `app-cef` → Deployments.
2. Identify the last known-good deployment with state **Ready**, target **Production**, and a verified commit SHA.
3. Confirm it is compatible with the current production data/schema and environment configuration.
4. Record the current production deployment and the intended rollback target.
5. Use Vercel's deployment rollback action, or the CLI command below, targeting the verified deployment ID/URL:

   ```bash
   vercel rollback <deployment-url-or-id>
   ```

6. Verify the production domain serves the expected version.
7. Run smoke checks for navigation, authentication, critical user flows, and backend connectivity.
8. Record the incident, rollback target, commit SHA, verification evidence, and follow-up fix.

Do not roll back to an arbitrary older deployment. Do not run a rollback drill against production while there is no verified healthy production deployment or without a coordinated maintenance window. A rollback has not yet been tested for this project.

## 7. Completion evidence

Close the deployment issue only after attaching evidence for:

- Root Directory and Production Branch settings after application integration.
- A successful Preview for the reviewed application commit.
- A successful Production deployment from `main`.
- Environment variable names/scopes reviewed without publishing values.
- Smoke-test results.
- A documented and safely verified rollback procedure (a production rollback test requires an approved, known-good target).
