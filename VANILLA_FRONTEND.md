# SecondLife native frontend (review candidate)

Base: commit `5620ef101689711fd2462ce13d01e0f5027e1ca9` (unified buyer/seller accounts).

## Architecture

- `frontend/web/index.html`: HTML document and native dialog.
- `frontend/web/assets/styles.css`: ordinary responsive CSS; no Tailwind.
- `frontend/web/assets/app.js`: native JavaScript ES modules, HTML templates, History API, form and click listeners. No React or JSX.
- `frontend/web/assets/model.js`: escaping, pricing, role-specific data selection and validation.
- `frontend/web/assets/api.js`: Fetch API, bearer session and photo upload.
- `serve.mjs`, `build.mjs`, `public-config.mjs`: dependency-free Node development server and hosted static asset builder. No Vite or TypeScript compiler. `npm run typecheck` is retained as a compatibility alias for JS syntax checks (not static type checking).

The Python FastAPI API, account permissions, existing Supabase schema, and `.env` remain unchanged. The changes to backend files are comments/documentation only. The development server binds to 127.0.0.1:5173 and fails rather than changing ports. `npm run build:hosted` writes a same-origin API configuration to `dist/assets/config.js`; `npm run dev:render` supports the previous remote API origin. Do not put database credentials in frontend configuration. `npm ci` removes the old frontend dependencies.

## Local run (Windows CMD)

Stop old frontend and backend processes. From the repository root:

```cmd
cd frontend\web
npm ci
npm run typecheck
npm test
npm run build:hosted
cd ..\..\backend
.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Start the backend from `backend` using `.venv\Scripts\python.exe local\local_brain.py`. In another CMD, enter `frontend\web` and run `npm run dev`. Open http://127.0.0.1:5173/.

## Verification boundary

This is a first native rewrite, not a certified pixel-identical or feature-complete replacement. Core screens and their command wiring are implemented for Buyer, Seller and Admin. The UI is intentionally simpler than the old React version. Some original affordances (e.g. advanced workspace search/filter controls, detailed seller statistics and rating presentation, richer order/offer countdowns and dialog interactions) are not reproduced in full. Review the original branch for remaining parity work. Existing React-dependent tests have been replaced with initial native model tests; their old assertions remain in Git history, and the new tests are not equivalent coverage.

Verified in the conversion environment: JS syntax checks, five model tests, hosted build, seven HTTP 200 route/asset checks and four private/unknown path HTTP 404 checks. Chromium navigation was blocked by the environment; live browser, Supabase and full Python regression tests were not executed here. No commit, push, PR, database migration, or deployment was performed.

Optional browser smoke script: `python tests/browser-smoke.py` from frontend/web, with Playwright and Chromium installed and port 5173 free. It uses mocked APIs and does not contact Supabase. Actual manual regression is still required.

## Manual acceptance checklist before PR

1. Register and sign in as Buyer; duplicate email fails; Start Selling city/state validation; switch both directions, refresh and sign out; same email and user ID; Admin cannot switch; direct wrong-workplace URLs are denied.
2. Shop filters, product details, wishlist and notes, stock, quantity, save-for-later, multi-seller checkout, delivery address and accepted/expired offers. Own products must not appear in buyer shop or be purchasable through API.
3. Simulated payments (success and failure), order cancellation, shipment, receipt confirmation, reviews and dispute actions. Confirm deadlines with background jobs enabled only in the agreed test environment.
4. Seller create/edit listing and upload photo; missing image blocks publish; Supabase Storage configuration is required; no arbitrary image upload token accepted. Incoming offer decisions, delivery and sales records must show only the active workspace's records.
5. Admin user restrictions, listing moderation, categories, refunds, cases and platform settings. Use agreed test accounts/data only.
6. Mobile and desktop layouts, keyboard navigation, reloads, errors, network failures and session expiry. Compare old UI on feature/multi-role-account for any missing detail.
7. Confirm `git status`, review changes and never stage `.env`, logs, dependencies or dist. Keep PR base `secondlife-review`, not `main`. Deploy only after the team approves. Other project documentation outside the uploaded source archive (e.g. report architecture diagrams, root deployment docs and Android integration) has not been revised or verified.
