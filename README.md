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

The scanner returns a plain list of exact gallery names locally. Other pasted menus can fall back to local alias matching. Photos require a configured OpenAI connection. The local Node server reads its process environment. With no bridge credential, only the local development server can use an explicitly supplied `openai_free_credit_key` for direct OpenAI requests.

## Metadata coverage

DishKAI's internal verified metadata currently includes 1155 dishes and 3368 normalized, conflict-free aliases across 28 registered cuisine groups. Exact lookup also covers 488 additional localized names for 414 pictured dishes. The gallery index skips conflicting names, generic labels, quarantined entries and records without a matching image pair. Every registered cuisine has at least 30 verified dishes after strict re-audit. Optional depth remains available only where rows passed the same dish-specific metadata and image gate. Generated expansion layers remain quarantined unless a row is restored through a documented <=30-dish review batch.

Validate metadata integrity with:

```bash
npm run validate:metadata
npm run check:menu-matching
npm run check:dish-assets
```

## Cloudflare Pages

Deploy the `public` directory. Root files and `public/` copies are kept synchronized for Pages deployment.

Cloudflare Pages Functions under `functions/api/` accept anonymous menu submissions. The online app uses the authenticated MapKAI menu endpoint at `https://www.mapkai.com/api/dishkai/menu-credit` for text, photos and optional estimates. MapKAI sends these requests to OpenAI using its designated project credential. The model is fixed at `gpt-5.4-mini`. For progressive results, the browser posts a signed, single-use ticket to DishKAI's `/api/generate-dish`. The backend validates it and looks up the requested guide or illustration before contacting MapKAI for generation. A fresh, valid ticket is required on each scan.

### Required Cloudflare secrets

- `DISHKAI_PRIVATE_ACCESS_CODE` protects the owner login.
- `DISHKAI_SESSION_SECRET` signs the private session cookie.
- `DISHKAI_MENU_BRIDGE_SECRET` authenticates the server connection. Store the same high-entropy secret of at least 32 visible ASCII characters on both backends. Keep the OpenAI credential on MapKAI in production. Never put either credential in source, frontend code, logs, chat, or `wrangler.toml`.

Deploy the matching MapKAI endpoint before updating DishKAI. Verify with a synthetic menu without signing in. Check `extractionSource` for `local-parser` on an exact list, `openai` on remotely extracted text, `openai-local` on mixed batches and `openai-vision` on photos. If the connection is unavailable, text may return a successful response with `local-fallback` and photos return an error. Old provider and model settings are ignored.

### Optional Cloudflare variables

The public scanner checks for reusable AI guides and illustrations after successful extraction with a configured bridge. The older synchronous estimate path uses `DISHKAI_ENABLE_AI_FALLBACK=true` when progressive generation is unavailable. Failed or refused rows receive no generation ticket or estimate.

Optional Cloudflare bindings:

- `DISHKAI_UNMATCHED_DISHES`: KV namespace binding for **optional** unknown/AI-estimated dish-name contributions. The form starts unchecked; JSON APIs require `contributeUnknownDishes: true` and photo FormData requires the literal string `"true"`. Declining does not block analysis. New KV event records expire after 90 days and contain limited dish/language/source fields, with obvious personal-data filtering. Photos and full menus are not stored for contributions. Filtering does not guarantee anonymity. The production binding is configured in `wrangler.toml`; absent bindings do not prevent analysis. New contributions are declined if the store lacks event storage with individual expiry, including the compatibility local aggregate store. Legacy aggregate data remains readable by private tools, without rewriting or deleting it; historical retention requires an owner decision.

### Shared AI dish guides

- Reviewed dish metadata and existing generic guidance take priority. For a successfully extracted unknown name the signed card route looks for a saved trilingual guide. A match skips the guide model call. Scanning an unfamiliar menu can still require text or photo recognition.
- `dishkai:guides:v1:` entries use the existing KV binding or the local `DISHKAI_GENERATED_GUIDES` adapter in ignored `data/private/generated-guides/`. Each key uses a keyed digest of the normalized extracted name. Changes in case, whitespace, Unicode compatibility forms and output language reuse the same record. Keep distinct variants and spellings separate when their identity is uncertain. Bridge key rotation changes lookup keys.
- Only allowlisted dish fields, provenance, creation time, integrity data and image eligibility are retained. The generated names may coincide with the source name. No raw menu row, upload, ordering information, prompt, credential, ticket or image bytes belong in a guide. Records are shared across scans without automatic expiry, separately from optional 90-day contributions.
- Check all three translations and AI provenance before saving. Authenticate records against their own dish key on every read. Reject missing, damaged or mislabelled records. Keep `matchStatus: ai-generated`, `metadataSource: ai-fallback`, `contentOrigin: ai-generated` and `verified: false`. Lists and details must display both AI origin and unverified status, even during image loading or failure.
- The API reports `guideSource` (`generated-live` or `generated-library`) and `guideStored`. Signed `cacheOnly: true` requests never call the generator. A miss returns 404. A failed write leaves a usable live estimate. Concurrent misses in one worker share the same generation. As with images, propagation across workers can briefly allow duplicate generation.
- Recheck translated names against current gallery assets even on a guide hit. Where the original provider allowed an illustration, rebuild its short-lived ticket from authenticated culinary details. This uses the same gallery identifier as before. No saved ticket is replayed.

### Shared illustration gallery

- The existing KV binding also stores reusable illustrations under `dishkai:gallery:v1:`, separate from optional dish-name events. There is no automatic expiry. The contribution reader and cleanup only handle their own keys. Node uses the ignored directory `data/private/generated-dishes/` through a dedicated local adapter. Neither gallery is exposed as a directory or anonymous file endpoint.
- After checking the reviewed gallery, the signed image route looks up the normalized stored name or specific variant. For an AI guide it uses the original extracted dish name, bound to the returned image ticket, so changing the output language or translation does not redraw it. The bridge secret protects these identifiers with domain-separated HMAC. Rotating that secret changes the lookup keys. Only explicit equivalents share a generic dish illustration. For example, fries and friet share an image while loaded fries and sweet potato fries each have their own.
- Each entry contains the original WebP, SHA-256, creation time, media type, AI origin and unverified status. No menu, raw name, photo, prompt, guide or ticket is stored in this record. The API reports `imageOrigin`, `imageStored` and `imageSource` (`generated-live` or `generated-gallery`). Use `cacheOnly: true` on a valid image request to check without spending generation budget. A miss returns 404.
- Both image paths use an AI-labelled SVG containing the unchanged WebP, an accessible thumbnail label, a localized full-image label and a visual-reference notice. Stored illustrations never confer verified status on a guide. When storage is unavailable, the current result can still show a marked live image. Concurrent misses share work in a worker. [KV propagation](https://developers.cloudflare.com/kv/concepts/how-kv-works/) can allow another worker to generate the same image before a write becomes visible.

### Current API endpoints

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
- `POST /api/generate-dish` (signed guide and illustration jobs)
- `POST /api/generate-dish-image` (old disabled private route)
- `POST /api/clear-recent-scans`

## Access boundaries

Only the scanner, transparency page, required assets, rendered dish WebPs and the three analysis POST routes plus ticketed generation are public alongside the existing administrative authentication endpoints. Keep signed authentication for backlog access and all other protected actions. Historical preview protections remain in place.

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
- Application code does not persist uploaded menu images or full menu text. Menus that require AI are sent to configured services for processing. Provider terms, account tier, retention, logs, regions, DPA and transfer arrangements require operator verification. No promise of zero upstream retention is made.
- New unknown-dish contributions are opt-in and limited as described above; legacy backlog records still require owner review.
- Users are warned not to upload images containing faces, payment details, addresses, phone numbers, or other personal/sensitive information.
- AI dish illustrations are labelled at first thumbnail exposure and on the full image. They are visual references, not restaurant photographs. The image importer retains exact source bytes and origin/hashes, and blocks transformation when recognised content-credential markers are found. This conservative guard does not validate signatures or detect invisible watermarks, and does not certify robust machine marking or mark preservation.
- Card/response provenance distinguishes stored knowledge, stored guidance, generated estimates and missing metadata. Ingredient percentages are estimates; restaurant confirmation is needed for allergens, substitutions and cross-contact.
- The retired personal-decision feature no longer loads or saves discussions. On application startup, only its two obsolete browser-storage keys are removed; menu preferences remain. This cleanup does not erase cloud contributions or AI-provider records.
- The local Node dev server serves static files from `public/` only, so source files and local configuration are not exposed by static routes.
- MapKAI enforces its shared AI usage limits and a separate daily image budget. No scan grants unrestricted image generation.
- Menu image request bodies are stream-bounded before multipart parsing; the accepted upload formats are JPEG, PNG, WebP, and GIF.

### Menu scan reliability

Choosing a photo starts a scan immediately in the saved language. The system picker can offer a camera or a saved image. Cancelling sends nothing. Select the same image again to retry. Pasting text and submitting it remains available on the same screen. Unknown-dish contributions are optional and off by default.

- Paste the entire menu. The browser sends complete lines in sections of up to 48 lines or 8,000 UTF-16 code units, appending clickable results in order. If a request fails, continue from the interrupted section. Completed sections and the open dish are retained. The API still bounds each JSON body at 64 KiB. Direct callers should batch larger payloads. An unusually long single line that fits the request envelope is preserved for local parsing. The browser splits a larger unwrapped paste at a separator or a Unicode-safe boundary.
- The backend also batches direct and legacy text requests. Each extraction or legacy estimate phase shares a 60-second deadline and up to eight batch operations. Text over the per-call model output budget is subdivided on a confirmed length error. Remaining text uses local matching when the phase budget runs out. Legacy estimates process groups of eight. Display text and warnings are no longer cut mid-sentence.
- Photo extraction uses one request and reconstructs the transcript from ordered names to avoid repeating the output. The bridge permits up to 12,000 extraction tokens per call and 3,500 per legacy estimate call. If a photo still returns a length error, the scanner reports `AI_OUTPUT_TRUNCATED` and offers a crop or the full pasted menu.
- Gallery images take priority. Existing guides without pictures can request an illustration from stored culinary fields. Unknown dishes use a saved three-language estimate first and generate one only on a miss. If the translated names identify a single existing gallery entry, its illustration is reused and the estimate stays unverified. Otherwise the signed image job checks the shared gallery and generates only on a miss. Unclear names, refusals and unavailable images leave the rest of the menu usable.
- Each scan shares jobs across duplicate rows, including later sections. Two guides and one image can be processed concurrently, prioritizing the open dish. Language changes merge stored translations with shared fields and never rescan. A new scan aborts outstanding jobs and releases temporary image URLs. AI guides and illustrations persist separately, with their provenance and unverified status intact.
- Each extraction or synchronous estimate attempt has a 45-second deadline including the response body. An explicit `rate_limit_exceeded` rejection may retry once within a 60-second phase budget if the delay is at most two seconds. Redirects, connection failures, timeouts, server errors, quota errors and refusals end that request. A failed network response can still correspond to a billed request.
- The menu form prevents duplicate submissions and always releases its busy state. Each analysis request has a 125-second browser deadline. Each progressive guide or image request has a separate 115-second deadline. Connection failures and backend errors have English, Chinese, and Dutch guidance.
- The browser checks JPEG, PNG, WebP or GIF format and the 8 MB size limit after compression. Convert HEIC if the browser cannot decode it. Images are sent inline for temporary processing.
- Backend logs contain error codes, model, timing, and provider request IDs where available, without API keys, images, menu text, or raw provider error bodies. To investigate an intermittent failure, check the response code and the corresponding Cloudflare Function log; a working scan today cannot establish yesterday's failure cause.
- Offline regressions: `npm run check:menu-ai`, `npm run check:menu-results`, `npm run check:menu-upload-frontend`, and `npm run check:menu-matching`. These use synthetic fixtures and no real credentials.

## AI transparency and operations

The menu page footer keeps its AI illustration/restaurant-confirmation reminder visible, with contact and information links in a wrapping row. The full disclaimer expands within the page instead of covering menu content. Footer layout is left-aligned and adapts to narrower screens; legal text and private access remain in place.

The public `/ai-transparency` page explains actual menu capabilities, AI providers, content origin, limits and data handling in English, Chinese and Dutch. The [EU AI Act review](docs/ai-act-review.md) records the earlier public scope, the private-use conversion, applicable transparency issues and unresolved evidence. Purely personal non-professional use can change deployer obligations, but a password does not itself remove provider obligations or earlier public-operation facts. The [operations and literacy guide](docs/ai-operations.md) contains practical exercises and an uncompleted training record template; writing it is not proof that staff training occurred.

Run `npm run check:ai-transparency` and `npm run check:image-provenance` for the new synthetic source, disclosure, opt-in, retention and guarded-import checks. Personal operation, the AI application exploration purpose and the contact email are owner-confirmed. The separate GDPR controller-identification assessment, provider contracts/processing settings, legacy retention and robust Article 50(2) marking/detection remain open. See the [operator identity follow-up](docs/ai-act-review.md#operator-identity-follow-up): Article 50 does not impose a general personal-name/home-address publication rule on this menu utility, but an email alone is not evidence of complete GDPR information. UI badges and declared JSON/DOM provenance are useful controls, not a full compliance certification.
