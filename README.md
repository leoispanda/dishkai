# DishKAI

DishKAI turns an uploaded photo or submitted text into an ordered visual menu. Each dish opens a knowledge card. The scanner is public, with no login or acknowledgment screen. The previous login URL redirects to the scanner. AI processing and food safety notices remain visible. Contact hello@dishkai.com for feedback.

## Local development

```bash
npm run dev
```

Open http://127.0.0.1:3000.

Only administrative operations require owner credentials. Use synthetic values for local checks.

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

Cloudflare Pages Functions under `functions/api/` accept anonymous menu submissions. The online app uses the authenticated MapKAI menu endpoint at `https://www.mapkai.com/api/dishkai/menu-credit` for text, photos and optional estimates. MapKAI sends these requests to OpenAI using its designated project credential. The model is fixed at `gpt-5.4-mini`. Only menu extraction and dish estimate requests use this connection.

### Required Cloudflare secrets

- `DISHKAI_PRIVATE_ACCESS_CODE` protects the owner login.
- `DISHKAI_SESSION_SECRET` signs the private session cookie.
- `DISHKAI_MENU_BRIDGE_SECRET` authenticates the server connection. Store the same high-entropy secret of at least 32 visible ASCII characters on both backends. Keep the OpenAI credential on MapKAI in production. Never put either credential in source, frontend code, logs, chat, or `wrangler.toml`.

Deploy the matching MapKAI endpoint before updating DishKAI. Verify with a synthetic menu without signing in. Check for `openai` on text and `openai-vision` on photos in `extractionSource`. If the connection is unavailable, text may return a successful response with `local-fallback` and photos return an error. Old provider and model settings are ignored.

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

## Access boundaries

Only the scanner, transparency page, required assets, rendered dish WebPs and three menu POST routes are public alongside the existing administrative authentication endpoints. Keep signed authentication for backlog access and all other protected actions. Historical preview protections remain in place.

- Authentication uses the existing secret configuration. No password is embedded in the project or saved to browser storage. v0.2.42 requires versioned owner sessions and rejects every session issued before that cutover, even if its signature and expiry are valid. The owner completed the requested password change in Cloudflare; its encrypted saved state was observed, without reading its value. Future password changes alone do not revoke the new session version.
- Cloudflare Production Settings were read on 11 October 2026: **Fail closed** was already enabled, and both authentication-secret names were present as encrypted values. Their contents were not accessed. Keep fail-closed behavior so exhausted Functions allowance does not serve protected static files; see [Cloudflare routing guidance](https://developers.cloudflare.com/pages/functions/routing/#fail-open--closed).
- Earlier hash-based and branch deployment URLs run their own historical code. On 11 October 2026, after explicit owner authorisation, Cloudflare preview access was restricted for `*.dishkai.pages.dev`. Its single allow policy includes only the owner's Cloudflare account email. The previously public v0.2.39 hash URL was verified to redirect to Cloudflare Access sign-in.

Run the private access and frontend checks to exercise both anonymous scans and administrative boundaries.

## Privacy and misuse protections

- Unknown-dish contributions require a separate unchecked choice.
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
- MapKAI applies its shared AI usage limits to menu processing; the footer gives a simple approximate API-cost note for AI scans.
- Menu image request bodies are stream-bounded before multipart parsing; the accepted upload formats are JPEG, PNG, WebP, and GIF.

### Menu scan reliability

Choosing a photo starts a scan immediately in the saved language. The system picker can offer a camera or a saved image. Cancelling sends nothing. Select the same image again to retry. Pasting text and submitting it remains available on the same screen. Unknown-dish contributions are optional and off by default.

- Image extraction permits up to 12,000 output tokens; text extraction scales its budget with the menu line count, up to the same limit. This is an output ceiling, not a fixed token charge. A length-limited response is rejected with `AI_OUTPUT_TRUNCATED` so an incomplete menu is never silently presented as complete.
- Each request has a 45-second deadline including the response body. An explicit `rate_limit_exceeded` rejection may retry once within a 60-second phase budget if the delay is at most two seconds. Redirects, connection failures, timeouts, server errors, quota errors and refusals end that request. A failed network response can still correspond to a billed request.
- The menu form prevents duplicate submissions and always releases its busy state. A 125-second browser deadline covers extraction and the optional unmatched-dish AI fallback. Connection failures and backend errors have English, Chinese, and Dutch guidance.
- The browser checks JPEG, PNG, WebP or GIF format and the 8 MB size limit after compression. Convert HEIC if the browser cannot decode it. Images are sent inline for temporary processing.
- Backend logs contain error codes, model, timing, and provider request IDs where available, without API keys, images, menu text, or raw provider error bodies. To investigate an intermittent failure, check the response code and the corresponding Cloudflare Function log; a working scan today cannot establish yesterday's failure cause.
- Offline regressions: `npm run check:menu-ai`, `npm run check:menu-upload-frontend`, and `npm run check:menu-matching`. These use synthetic fixtures and no real credentials.

## AI transparency and operations

The menu page footer keeps its AI illustration/restaurant-confirmation reminder visible, with contact and information links in a wrapping row. The full disclaimer expands within the page instead of covering menu content. Footer layout is left-aligned and adapts to narrower screens; legal text and private access remain in place.

The public `/ai-transparency` page explains actual menu capabilities, AI providers, content origin, limits and data handling in English, Chinese and Dutch. The [EU AI Act review](docs/ai-act-review.md) records the earlier public scope, the private-use conversion, applicable transparency issues and unresolved evidence. Purely personal non-professional use can change deployer obligations, but a password does not itself remove provider obligations or earlier public-operation facts. The [operations and literacy guide](docs/ai-operations.md) contains practical exercises and an uncompleted training record template; writing it is not proof that staff training occurred.

Run `npm run check:ai-transparency` and `npm run check:image-provenance` for the new synthetic source, disclosure, opt-in, retention and guarded-import checks. Personal operation, the AI application exploration purpose and the contact email are owner-confirmed. The separate GDPR controller-identification assessment, provider contracts/processing settings, legacy retention and robust Article 50(2) marking/detection remain open. See the [operator identity follow-up](docs/ai-act-review.md#operator-identity-follow-up): Article 50 does not impose a general personal-name/home-address publication rule on this menu utility, but an email alone is not evidence of complete GDPR information. UI badges and declared JSON/DOM provenance are useful controls, not a full compliance certification.
