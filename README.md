# DishKAI

DishKAI is a personally operated menu-understanding experiment for exploring AI application development. The current application requires a password and is intended for the owner's personal use. Earlier publicly deployed versions need a separate access-control review. Questions, feedback and privacy requests can be sent to hello@dishkai.com.

The public entrance introduces DishKAI as Leo's personal AI exploration tool. A fixed sample demo is open to browse while live menu analysis remains private as potential European AI regulatory obligations are reviewed. The notice invites close friends to contact Leo if interested, without granting access. English is also visible in the default Chinese view. Any actual use by friends requires a fresh scope assessment; the wording alone does not establish a legal exemption.

## Public product demo

The `/login` page is a responsive product showcase, with a fixed Italian menu in original order and a clickable dish-card preview in Chinese, English or Dutch. Carbonara, Margherita Pizza and Tiramisu are a small curated snapshot in `demo-data.js`, derived from the existing verified knowledge. The corresponding three images in `assets/demo/` are unchanged copies of existing AI illustrations, labelled as visual references. Composition is estimated; restaurant-specific ingredients and allergens need confirmation.

Selecting a sample only updates the page locally. There are no public upload/text inputs or analysis requests. Only the exact demo script and three named image files are added to the existing public access allowlist; all main application files, original dish images and full metadata remain private. The expandable owner entry retains the existing server-verified login and session handling. No hosting audience, credentials or live API permissions were changed.

Run `npm run check:public-demo`, `npm run check:private-access` and `npm run check:private-frontend` to validate curated assets, precise route boundaries, sample interaction and the private-session flow.

It turns unfamiliar menu names into visual, clickable Dish Knowledge Cards for fast ordering decisions.

## Local development

```bash
npm run dev
```

Open http://127.0.0.1:3000.

Local development also requires the backend access-code and session-secret environment variables below. Use synthetic values for local checks; no development password or secret is embedded in the project. Missing configuration leaves protected routes closed.

The local Node server and Pages Functions use the same menu pipeline for all three POST routes.

- `/api/analyze-menu-text`
- `/api/analyze-menu` (legacy text)
- `/api/analyze-menu-image`

Pasted text can be parsed locally with verified aliases. Photos require a configured OpenAI connection. The local Node server reads its process environment. With no bridge credential, only the local development server can use an explicitly supplied `openai_free_credit_key` for direct OpenAI requests.

## Metadata coverage

DishKAI's internal verified metadata currently includes 1155 dishes and 3368 normalized, conflict-free aliases across 28 registered cuisine groups. Every registered cuisine has at least 30 verified dishes after strict re-audit; optional depth remains available only where rows passed the same dish-specific metadata and image gate. Generated expansion layers remain quarantined unless a row is restored through a documented <=30-dish review batch.

Validate metadata integrity with:

```bash
npm run validate:metadata
npm run check:menu-matching
npm run check:dish-assets
```

## Cloudflare Pages

Deploy the `public` directory. Root files and `public/` copies are kept synchronized for Pages deployment.

Cloudflare Pages Functions under `functions/api/` verify the owner session before processing a menu. The online app uses the authenticated MapKAI menu endpoint at `https://www.mapkai.com/api/dishkai/menu-credit` for text, photos and optional estimates. MapKAI sends these requests to OpenAI using its designated project credential. The model is fixed at `gpt-5.4-mini`. Only menu extraction and dish estimate requests use this connection.

### Required Cloudflare secrets

- `DISHKAI_PRIVATE_ACCESS_CODE` protects the owner login.
- `DISHKAI_SESSION_SECRET` signs the private session cookie.
- `DISHKAI_MENU_BRIDGE_SECRET` authenticates the server connection. Store the same high-entropy secret of at least 32 visible ASCII characters on both backends. Keep the OpenAI credential on MapKAI in production. Never put either credential in source, frontend code, logs, chat, or `wrangler.toml`.

Deploy the matching MapKAI endpoint before updating DishKAI. Verify with a synthetic menu after signing in. Check for `openai` on text and `openai-vision` on photos in `extractionSource`. If the connection is unavailable, text may return a successful response with `local-fallback` and photos return an error. Old provider and model settings are ignored.

### Optional Cloudflare variables

Set `DISHKAI_ENABLE_AI_FALLBACK` to `true` to enable temporary, unverified estimate cards for unmatched items after successful extraction. This option uses the same OpenAI connection. A failed or refused extraction ends AI processing.

Optional Cloudflare bindings:

- `DISHKAI_UNMATCHED_DISHES`: KV namespace binding for **optional** unknown/AI-estimated dish-name contributions. The form starts unchecked; JSON APIs require `contributeUnknownDishes: true` and photo FormData requires the literal string `"true"`. Declining does not block analysis. New KV event records expire after 90 days and contain limited dish/language/source fields, with obvious personal-data filtering. Photos and full menus are not stored for contributions. Filtering does not guarantee anonymity. The production binding is configured in `wrangler.toml`; absent bindings do not prevent analysis. New contributions are declined if the store lacks event storage with individual expiry, including the compatibility local aggregate store. Legacy aggregate data remains readable by private tools, without rewriting or deleting it; historical retention requires an owner decision.

Current API endpoints:

- `POST /api/private-login`
- `GET /api/private-status`
- `POST /api/private-logout`
- `POST /api/analyze-menu-text`
- `POST /api/analyze-menu-image`
- `POST /api/analyze-menu`
- `GET /api/unmatched-dishes` (private)
- `DELETE /api/unmatched-dishes` (private)
- `POST /api/save-profile`
- `POST /api/analyze-receipt`
- `POST /api/save-rating`
- `POST /api/generate-dish-image`
- `POST /api/clear-recent-scans`

Password protection:

- `functions/_middleware.js` checks the signed session before serving the application, metadata, original dish images or APIs. `public/_routes.json` includes every path with no exclusions; the local server uses the same gate. Only the `/login` showcase, its exact assets/logo, the curated demo script/three images, and the login/status/logout endpoints are accessible without a session.
- The three menu APIs also check the session directly. An unauthenticated API call cannot invoke AI or add a contribution. Protected responses are private/no-store, and the frontend rechecks its session on startup and browser-history restoration.
- Authentication uses the existing secret configuration. No password is embedded in the project or saved to browser storage. v0.2.42 requires versioned owner sessions and rejects every session issued before that cutover, even if its signature and expiry are valid. The owner completed the requested password change in Cloudflare; its encrypted saved state was observed, without reading its value. Future password changes alone do not revoke the new session version.
- Cloudflare Production Settings were read on 11 October 2026: **Fail closed** was already enabled, and both authentication-secret names were present as encrypted values. Their contents were not accessed. Keep fail-closed behavior so exhausted Functions allowance does not serve protected static files; see [Cloudflare routing guidance](https://developers.cloudflare.com/pages/functions/routing/#fail-open--closed).
- Earlier hash-based and branch deployment URLs run their own historical code. On 11 October 2026, after explicit owner authorisation, Cloudflare preview access was restricted for `*.dishkai.pages.dev`. Its single allow policy includes only the owner's Cloudflare account email. The previously public v0.2.39 hash URL was verified to redirect to Cloudflare Access sign-in. The production base `dishkai.pages.dev` and custom domains use the current application's password gate. No old deployment was deleted; see [deployment access guidance](https://developers.cloudflare.com/pages/configuration/preview-deployments/#customize-preview-deployments-access).
- The three-language login notice explains the owner's decision to restrict this personally developed site in light of European AI regulations and potential risks. It does not claim that the law mandates a password or that private access grants a full exemption.

Run `npm run check:private-access` and `npm run check:private-frontend` for synthetic session, routing, API denial, local HTTP, login-recovery and frontend session checks. They do not use production credentials or external AI services.

Privacy and misuse protections:

- Menu recognition and internal tools require server-verified login. After login, first-time users choose a language and acknowledge menu-reference/safety limits before entering the tool. This acknowledgment is not general consent or a waiver of statutory rights. Optional contributions use a separate unchecked choice.
- Access passwords are verified server-side for the entire current application.
- Sessions use a signed `HttpOnly; Secure; SameSite=Lax` cookie.
- Private POST APIs reject cross-origin browser requests when an unexpected `Origin` header is present.
- Expensive/private APIs include best-effort per-IP rate limiting.
- JSON API request bodies are size-limited before parsing to reduce accidental memory/cost abuse.
- Application code does not persist uploaded menu images or full menu text. Inputs are sent to configured AI services for processing; provider terms, account tier, retention, logs, regions, DPA and transfer arrangements require operator verification. No promise of zero upstream retention is made.
- New unknown-dish contributions are opt-in and limited as described above; legacy backlog records still require owner review.
- Users are warned not to upload images containing faces, payment details, addresses, phone numbers, or other personal/sensitive information.
- AI dish illustrations are labelled at first thumbnail exposure and on the full image. They are visual references, not restaurant photographs. The image importer retains exact source bytes and origin/hashes, and blocks transformation when recognised content-credential markers are found. This conservative guard does not validate signatures or detect invisible watermarks, and does not certify robust machine marking or mark preservation.
- Card/response provenance distinguishes stored knowledge, stored guidance, generated estimates and missing metadata. Ingredient percentages are estimates; restaurant confirmation is needed for allergens, substitutions and cross-contact.
- The retired personal-decision feature no longer loads or saves discussions. On application startup, only its two obsolete browser-storage keys are removed; menu preferences remain. This cleanup does not erase cloud contributions or AI-provider records.
- The local Node dev server serves static files from `public/` only, so source files and local configuration are not exposed by static routes.
- DishKAI currently does not enforce a shared daily AI quota; the footer gives a simple approximate API-cost note for AI scans.
- The dedicated login page comes before the application. A URL parameter such as `?internal=1` is not an access grant.
- Application loads check private-session status before using the menu tool.
- Menu image request bodies are stream-bounded before multipart parsing; the accepted upload formats are JPEG, PNG, WebP, and GIF.

### Menu scan reliability

After owner sign-in and the first safety acknowledgment, choosing a photo starts a scan immediately in the saved language. The system picker can offer a camera or a saved image. Cancelling sends nothing. Select the same image again to retry. Pasting text and submitting it remains available under the secondary text control. Unknown-dish contributions are optional and off by default.

- Image extraction permits up to 12,000 output tokens; text extraction scales its budget with the menu line count, up to the same limit. This is an output ceiling, not a fixed token charge. A length-limited response is rejected with `AI_OUTPUT_TRUNCATED` so an incomplete menu is never silently presented as complete.
- Each request has a 45-second deadline including the response body. An explicit `rate_limit_exceeded` rejection may retry once within a 60-second phase budget if the delay is at most two seconds. Redirects, connection failures, timeouts, server errors, quota errors and refusals end that request. A failed network response can still correspond to a billed request.
- The menu form prevents duplicate submissions and always releases its busy state. A 125-second browser deadline covers extraction and the optional unmatched-dish AI fallback. Connection failures and backend errors have English, Chinese, and Dutch guidance.
- The browser checks JPEG, PNG, WebP or GIF format and the 8 MB size limit after compression. Convert HEIC if the browser cannot decode it. Images are sent inline for temporary processing.
- Backend logs contain error codes, model, timing, and provider request IDs where available, without API keys, images, menu text, or raw provider error bodies. To investigate an intermittent failure, check the response code and the corresponding Cloudflare Function log; a working scan today cannot establish yesterday's failure cause.
- Offline regressions: `npm run check:menu-ai`, `npm run check:menu-upload-frontend`, and `npm run check:menu-matching`. These use synthetic fixtures and no real credentials.

## AI transparency and operations

The menu page footer keeps its AI illustration/restaurant-confirmation reminder visible, with contact and information links in a wrapping row. The full disclaimer expands within the page instead of covering menu content. Footer layout is left-aligned and adapts to narrower screens; legal text and private access remain in place.

The password-protected `/ai-transparency` page explains actual menu capabilities, AI providers, content origin, limits and data handling in English, Chinese and Dutch. The [EU AI Act review](docs/ai-act-review.md) records the earlier public scope, the private-use conversion, applicable transparency issues and unresolved evidence. Purely personal non-professional use can change deployer obligations, but a password does not itself remove provider obligations or earlier public-operation facts. The [operations and literacy guide](docs/ai-operations.md) contains practical exercises and an uncompleted training record template; writing it is not proof that staff training occurred.

Run `npm run check:ai-transparency` and `npm run check:image-provenance` for the new synthetic source, disclosure, opt-in, retention and guarded-import checks. Personal operation, the AI application exploration purpose and the contact email are owner-confirmed. The separate GDPR controller-identification assessment, provider contracts/processing settings, legacy retention and robust Article 50(2) marking/detection remain open. See the [operator identity follow-up](docs/ai-act-review.md#operator-identity-follow-up): Article 50 does not impose a general personal-name/home-address publication rule on this menu utility, but an email alone is not evidence of complete GDPR information. UI badges and declared JSON/DOM provenance are useful controls, not a full compliance certification.
