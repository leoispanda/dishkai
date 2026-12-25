# DishKAI AI operations and literacy guide

> Scope update, 24 December 2026. The menu reader now accepts anonymous text and photos. Earlier owner-only assessments are historical. Reassess public use, data processing and provider arrangements separately. Administrator access remains restricted.



Date: **11 October 2026**. Audience: anyone operating, developing, reviewing metadata or producing assets on behalf of DishKAI. This guide supports the contextual measures in [current Article 4](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-4); it is not a completed training record or certification. Read the [scope and open issues](ai-act-review.md) before making compliance claims.

## Understand the workflow

Menu input goes to a backend endpoint. AI can extract and normalise names; aliases select internal dish metadata. The verified database supplies stored knowledge, not the restaurant's exact current ingredients. Local generic guidance and unknown-item notes are rules/data; both new and reused AI estimates remain unverified. A successful scan can still contain an OCR or matching error.

The public scanner reads exact lists of pictured dishes directly from local metadata (`local-parser`). When needed, the MapKAI backend sends text or photos to OpenAI (`openai` or `openai-vision`). The source is `local-fallback` for a fallback parse and `openai-local` for mixed results. Failed or refused rows cannot start an AI estimate. A long menu can arrive in several ordered sections.

On an unknown dish, check that the first successful guide reports `guideStored: true`. Rescan in another output language and submit the new card ticket with `cacheOnly: true`. Expect `guideSource: generated-library`, the same three translations and `verified: false` for every language. A miss returns 404 with no generation. Check both AI and unverified labels on the list and details while pictures are pending and after a failed image. Never promote a guide based on reuse.

The guide library is shared across users without automatic expiry. It holds generated dish names and descriptions, which may repeat the menu name. The library stores no full menu, uploaded photo or request ticket. Clearing optional name contributions does not remove guides or illustrations. Keep this distinction visible before submission. A failed save can leave a live estimate marked `guideStored: false`.

Illustrations come from the verified gallery when available. The signed image route checks saved AI illustrations next. On a miss it uses stored guidance or an AI guide to generate an illustration and saves it for other scans. Only an opaque dish identifier, original WebP and provenance details persist in this gallery. A match on translated names can reuse an existing picture without verifying the generated description. Check the image label and the text source separately.

To verify reuse, scan the same dish again in another output language. Confirm that the signed image response shows `generated-gallery`, `imageStored: true`, `imageOrigin: ai-generated` and `verified: false`. Use `cacheOnly: true` for a check that cannot start a generation. Check both the thumbnail and expanded label. A storage failure can leave a marked live image with `imageStored: false`. The shared gallery has no automatic expiry. Clearing optional dish-name contributions does not remove its entries.

## Review a menu result

1. Compare the original names and sequence with the menu. Check small text, columns, handwriting, prices and variant/protein words. Check the last section of a long paste and resume any interrupted scan. A dense photo may need a crop or pasted text.
2. Check ambiguous aliases and cuisine context. Similar spelling is not sufficient to assert that two dishes are equivalent. Preserve the original menu name and leave an uncertain item unmatched rather than forcing a confident match.
3. Separate likely ingredients from confirmed restaurant facts. Sauces, substitutions, shared fryers and preparation can change allergens and dietary suitability. Refer the diner to restaurant staff for confirmation; do not label a dish safe for allergy, pregnancy or medical use based on this tool.
4. Keep generated cards marked as estimates with `verified: false`. Do not promote them into the verified export without the existing metadata/image review process and its evidence.
5. Ensure a food image is labelled as an AI illustration/reference when applicable. It is not a photograph or guarantee of that restaurant's meal.

For failures, record the safe error code, provider/model, timing and request identifier where available. Use those fields to distinguish quota, access, timeout, refusal and incomplete-output issues. Do not put menu contents, images, personal information or credentials into diagnostic logs. A successful test today does not prove the cause of an earlier failure.

## Handle input and optional contributions

Ask users to crop to the menu and avoid faces, receipts, payment details and other personal information. Do not intentionally send special-category personal data or unrelated personal context for menu recognition.

The contribution checkbox is optional, starts unchecked and must not block a scan when declined. New collected records contain limited unknown dish fields rather than photos or whole menus. The obvious-personal-data filter is a precaution, not an anonymity guarantee. New KV event records have a 90-day expiry. New writes are declined when a store lacks event storage with individual expiry; legacy compatibility aggregates remain readable without being rewritten or deleted. Legacy data was not cleared by this update.

Do not bulk-delete or export production KV data as a routine test. Obtain the owner's concrete retention/deletion decision before handling legacy records. Browser clearing, backlog deletion and upstream provider retention are separate operations. Account-tier, retention, DPA and transfer terms remain unverified until an operator checks them; do not promise zero provider retention.

## Produce and import assets

Keep the exact original generated file and its provenance. The importer blocks transformation when recognised content-credential markers are found and a supported transformation toolchain is unavailable. This conservative guard does not validate signatures or detect invisible watermarks. Do not remove credentials to bypass it, or attach an old signature to cropped/resized pixels. A derivative needs valid lineage/re-signing through an appropriate toolchain, or a documented decision before publication.

Labels and JSON/DOM origin fields improve transparency but are not evidence that imperceptible marking, signatures or detection work. Obtain and test upstream capabilities before claiming Article 50(2) completion. See the [final Commission Transparency Code](https://ec.europa.eu/newsroom/dae/redirection/document/129555). Do not invent missing human-review dates, names, certificates or asset origins.

## Test and change safely

- Use mocks and wholly synthetic, non-personal menu examples for tests. Do not export the internal database or user submissions to a public/live endpoint merely to exercise the API.
- Keep API keys and session secrets in the appropriate server-side secret store. Do not read, print or copy their values into source, browser code, screenshots, chat or logs. Secrets are scoped to their configured project/environment.
- Confirm authorisation before installing dependencies, changing Cloudflare settings, deploying, touching credentials or taking destructive actions. Routine checks should not mutate accounts or production data.
- Check root/public parity, all supported UI languages, original menu order, unmatched behavior, first-exposure labels, contribution decline/opt-in, safe errors and actual fallback origin after relevant changes.
- Reassess scope before enabling currently disabled receipt, standalone image, profile or rating endpoints, adding publication/export modes, changing data collection, or presenting the system for medical or other regulated decisions.

## Contextual exercises and record

Before recording completion, the participant should be able to identify: an OCR omission in a two-column menu; an ambiguous alias that should remain unmatched; an allergen estimate needing restaurant confirmation; a generated card that cannot be called verified; a successful local parse after an AI failure; and a signed image that cannot be transformed with the current importer.

The following is a **blank template**. No participant, reviewer, completion date or assessed proficiency has been recorded by creating this document. Actual measures can be proportionate to the person's role; no formal certificate or specific individual literacy level is asserted.

| Record field | Entry |
| --- | --- |
| Participant / role | Not recorded |
| Guide version / date read | Not recorded |
| Relevant workflow or tasks | Not recorded |
| Exercises completed and observations | Not recorded |
| Remaining questions / support needed | Not recorded |
| Review or follow-up, if appropriate | Not recorded |
| Completion date / status | Not recorded — completion pending |

Keep completed records without unnecessary personal detail. Update the guide and repeat relevant checks when the provider, intended use, data flow or output markings change.
