# DishKAI Memory

DishKAI is a visual menu understanding tool.

Core positioning:
DishKAI helps users quickly understand unfamiliar menu names and decide what is worth ordering.

Current MVP direction:

- DishKAI supports two input modes: menu image upload and pasted/typed menu text.
- Text input is the fast path; image upload is the real restaurant path.
- User selects output language only. DishKAI detects the original menu language automatically.
- DishKAI turns the menu into a clickable visual menu.
- Each item opens a Dish Knowledge Card.

Both inputs converge into one pipeline:
menu text -> AI extraction -> alias matching -> metadata retrieval -> visual clickable menu -> Dish Knowledge Card.

Core output:
Dish Knowledge Card.

Dish Card should show:

- visual reference image
- original menu name
- familiar language name
- order verdict
- short description
- estimated composition
- basic taste
- distinctive flavor sources
- texture
- watch out / allergens / dietary notes
- visual disclaimer

Important product principle:
DishKAI should give fast ordering conclusions first, then deeper food knowledge if the user opens a card.

Metadata is the core asset:
DishKAI should not rely only on live AI generation.
It should build an internal reusable metadata system.

Internal metadata layers:

- cuisineRegions
- cuisines
- dishes
- dishAliases
- ingredients
- seasonings
- tasteTags
- cookingMethods
- riskFlags

Key architecture:

- Ingredients and seasonings are reusable global objects.
- Dishes reference ingredients and seasonings by ID.
- Each dish defines the percentage, role, optionality, flavor impact, and display priority of each component.
- Dish aliases are separate from dish metadata.
- Alias records point to dishId.
- Images are visual references only.
- Use thumbPath for grid cards and imagePath for full cards.
- Use lazy loading and avoid loading all images at once.
- DishKAI now uses Cloudflare backend AI for menu analysis.
- Text input calls /api/analyze-menu-text.
- Image upload calls /api/analyze-menu-image.
- Workers AI should be called from backend functions through the AI binding.
- Metadata remains the source of truth.
- AI fallback results must be marked unverified.
- Original menu order must be preserved one-to-one.
- Recommendations may be separate, but must not reorder the main menu list.
- Each item should keep orderIndex and originalName.
- Compact icon tags should be shown on menu cards where useful.
- Added cuisineRole metadata to distinguish cuisine-level representative dishes from restaurant-specific house specials.
- cuisineRole supports levels like signature, classic, common, regional, street-food, festival, modern, and niche.
- houseSpecial should only be used when a menu explicitly marks an item as a restaurant special.
- MapKAI may be inspected only as technical reference for Cloudflare AI patterns, but must not be modified from DishKAI tasks.
- Added structured metadataCode system using TCCNNN.
- Italian dish codes use 101001 to 101015.
- Dish image codes should match metadataCode.
- Raw generated images may be named by metadataCode and later converted to dish-id filenames.
- Added cookingProfile support as a concise diner-facing preparation style.
- CookingProfile must not become recipe instructions.
- DishKAI should preserve the main focus: fast menu understanding and ordering decisions.
- DishKAI homepage was simplified to focus on one action: upload menu image or paste menu text, choose output language, and generate a compact ordered menu list.
- The result list should preserve original menu order and avoid large images.
- Detailed images and metadata appear only after tapping a dish.
- Added Personal PDC Council Room V1.5 as a general personal decision system hosted inside DishKAI for technical testing.
- DishKAI is the host/test environment; the PDC is not a DishKAI-specific food council.
- PDC output is Chinese by default.
- PDC main UI lets Leo choose Product Council or Personal PDC Council, then choose role cards and either independent speaking or automatic grouping.
- PDC uses Cloudflare Workers AI through the backend AI binding, not OpenAI API.
- PDC does not use a database, login, voting, elimination, or PK in V1.5.
- PDC supports user intervention by sending previous_summary instead of full conversation history.
- Future PDC V2 can add likes, elimination, PK, and persistent meeting state.
- PDC now supports automatic round-robin grouping as the main path, with older modes such as quick_mode, preset_team_debate, custom_team_debate, and hybrid_debate kept compatible in the backend.
- Custom grouping settings are saved locally under personalPdcCustomGroups, with no database.
- Backend keeps old team_debate input compatible by mapping it to preset_team_debate and now returns participants as the primary output schema.
- PDC main flow is now council-first: choose Product Council or Personal PDC Council, select role cards, inspect role details, then choose independent speaking or automatic grouping.
- Automatic grouping uses simple round-robin assignment with user-selected group count; fixed three-team templates are no longer the main UI path.
- DishKAI is now public beta for core menu recognition, while PDC and internal/private actions remain Leo/Cindy-only.
- Public footer should not show the approximate AI API cost note unless explicitly requested. Do not use guilt-framed donation language.
- Private tools require server-side access-code verification through `DISHKAI_PRIVATE_ACCESS_CODE` and a signed httpOnly session cookie using `DISHKAI_SESSION_SECRET`.
- Upload, recognition, PDC, image generation, and database-write APIs should be protected server-side and rate limited.
- Uploaded menu images should not be permanently stored by default; process temporarily and store only structured dish data after Leo/Cindy manually confirms.
- Menu upload UI must warn against images containing faces, payment details, addresses, phone numbers, or other personal/sensitive information.
- AI dish image previews must show: “AI-generated preview. For inspiration only. Actual dish may look different.”
- If temporary scan records are introduced, keep a clear recent scans admin action.
- Default pasted menu sample now uses verified French dishes: Boeuf Bourguignon, Coq au Vin, and Ratatouille.
- Leo confirmed future normal DishKAI repository tasks should proceed directly with local edits, checks, commit, and push unless they cross the explicit safety boundaries.

Composition rule:
Use approximate 5% composition blocks.
Do not present composition as exact recipe data.
Small but powerful seasonings should be shown as distinctive flavor sources.

Cuisine classification:
Global cuisine regions should include:

- east-asia
- southeast-asia
- south-asia
- middle-east-north-africa
- mediterranean-europe
- western-central-europe
- northern-europe
- eastern-europe-balkans
- latin-america
- north-america
- sub-saharan-africa
- oceania-pacific
- global-fusion

French, German, Dutch, and Belgian cuisines belong under western-central-europe.

Approval workflow:
At the start of each new task, Codex should ask Leo whether approval checkpoints are needed.
If Leo says no approval is needed, Codex may directly modify files inside the DishKAI project, run checks, commit, and push.
Codex must not modify files outside the DishKAI project.
Codex must still ask before destructive operations, editing secrets, changing Cloudflare settings, changing database schema, installing dependencies, or changing project direction significantly.

- Added starter metadata coverage for every currently registered cuisine: Thai, Japanese, Korean, Chinese, Italian, French, German, Dutch, and Belgian. New non-Italian dish images use the shared placeholder until approved generated images are imported.

- Real restaurant coverage should use two layers: verified DishKAI metadata for high-frequency dishes, plus AI fallback cards for unmatched menu items. AI fallback must remain temporary, unverified, and clearly labeled as metadataSource: ai-fallback.

- AI fallback is disabled by default and should only run when `DISHKAI_ENABLE_AI_FALLBACK` is explicitly set to `true`; without that flag, unmatched dishes remain clearly marked as not yet in the starter database.

- DishKAI menu AI now prefers OpenAI when `DISHKAI_AI_API_KEY` is configured. The model defaults to `gpt-5.4-mini`, can be overridden with `DISHKAI_AI_MODEL`, and accepts `OPENAI_MODEL` as a compatibility alias; Workers AI remains a fallback.

- Expanded DishKAI verified metadata coverage with a V1 high-frequency restaurant layer for the existing registered cuisines. Risk display now infers common allergens/dietary watch-outs from composition, and verified dish cards use visual-reference wording instead of AI-preview wording.

- Added world restaurant coverage V1: 18 additional cuisines and 216 more verified high-frequency dishes, bringing the internal database to 379 dishes and 1086 aliases. Core metadata remains repo-versioned; R2 is still only for images/uploads, not dish knowledge.

- Security hardening pass: private POST APIs now reject unexpected cross-origin browser requests, JSON API bodies are size-limited before parsing, the local Node server only serves static files from `public/`, logout clears local PDC private discussion cache, dish image paths are allowlisted to `/assets/dishes/`, and `.gitignore` covers common local secret files such as `.env.*` and `.dev.vars`.

- Menu photo upload is now wired to OpenAI vision through `DISHKAI_AI_API_KEY`. `/api/analyze-menu-image` accepts a temporary multipart image upload, validates type/size, asks OpenAI to extract ordered menu items, then reuses the same verified metadata and alias matching pipeline as pasted text. `DISHKAI_AI_VISION_MODEL` can override the image-reading model; otherwise it follows `DISHKAI_AI_MODEL`.

- Direction update: keep the current cuisine set and deepen high-frequency European restaurant coverage instead of adding low-frequency new cuisines. Added Greek Depth Pass V1 with 30 additional verified Greek dishes, bringing Greek coverage to 42 dishes and the full database to 409 verified dishes / 1276 aliases.

- Verified Indian Depth Batch 024 with 12 additional high-frequency Indian dishes, bringing Indian coverage to 24. Old depth candidate images were mostly wrong or repeated, so accepted rows received generated replacement images with local metadataCode stamping before entering verified.

- Added café/brunch depth coverage inside existing cuisines, not as a new cuisine group. High-frequency European café and hotel breakfast menu items now include scrambled eggs, omelette, shakshuka, french toast, eggs benedict, avocado toast, granola bowl, açaí bowl, croissant, pain au chocolat, club sandwich, bagel variants, tosti, broodje gezond, croque madame, quiche, and banana bread. The full database is now 427 verified dishes / 1365 aliases.

- Updated GPT menu recognition strategy: OpenAI menu extraction now uses strict JSON schema responses, menu photo requests default to `DISHKAI_AI_IMAGE_DETAIL=original`, image prompts explicitly handle European café/brunch/bistro menus, and image OCR falls back from returned `menuText` to local line splitting if the model returns an empty `items` array. Keep `DISHKAI_AI_VISION_MODEL` available for a stronger vision model than the default mini text model when photo OCR quality matters.

- Added Dutch/European Greek restaurant menu depth coverage after testing a real Greek restaurant photo. New verified items include Greek mixed grill / restaurant-named grill platters, ossenhaas, grilled chicken fillet, lavraki, grilled scampi, solomos, seafood pasta, vegetable/tomato pasta, vegan moussaka, vegetarian souvlaki, common Greek restaurant sides, chicken nuggets, fried meatballs, fish sticks, and butter side. This fixed the tested 32-line Dutch Greek menu from 9/32 matched to 32/32 matched, with vegan moussaka and vegetarian souvlaki no longer falling through to meat metadata. Full database is now 443 verified dishes / 1475 aliases, with Greek at 58 dishes.

- Added generated visual-reference assets for all 58 verified Greek dishes. Greek dish metadata now follows the dish image convention `/assets/dishes/main/{metadataCode}-{dishId}.webp` and `/assets/dishes/thumb/{metadataCode}-{dishId}.webp`, with 800x800 main images and 320x320 thumbnails.

- Added generated visual-reference assets for every verified DishKAI dish. All 443 dishes now have `/assets/dishes/main/{metadataCode}-{dishId}.webp` and `/assets/dishes/thumb/{metadataCode}-{dishId}.webp`; `starterDish` defaults to this naming convention, so new verified dishes should get matching image files before being marked ready. Placeholder image usage should now be 0 for verified dishes.

- Menu matching now first extracts/uses short real-dish candidates (`canonicalCandidate` / `matchCandidates`) before metadata alias lookup, so restaurant lines like `Caprese | pomodori | mozzarella...` can match verified Caprese while broad ingredient lines like plain `Salmon` do not incorrectly match unrelated dishes. Current alias count is 1476.

- Versioning rule: for future deliverable DishKAI changes, update the visible app version in both root `script.js` and `public/script.js`, keep `package.json` version aligned, and explicitly tell Leo the new version number in the final response.

- DishKAI v0.2.3 fixed the private session controls: locked users no longer see session-only private actions, and unlocked users get a persistent topbar Lock button even after the private access panel hides. Remember to verify both locked and unlocked browser states when changing private access UI.

- DishKAI v0.2.4 added a local unmatched-dish backlog. Each successful text/photo menu analysis saves `matchStatus: "unmatched"` items to `localStorage` with deduping, seen counts, timestamps, candidate/category hints, and original examples. The visual menu now shows a Coverage Backlog panel with copy and clear actions so Leo can collect real missing dishes for batch metadata updates later. This is intentionally local-only for now: no database, no Cloudflare storage, no uploaded image persistence.

- DishKAI v0.2.5 added explicit frontend cache busting after Leo saw an old `v0.2.2` app version in the browser after a push. `index.html` and `public/index.html` now reference `styles.css?v=0.2.5` and `script.js?v=0.2.5`, and `public/_headers` requires revalidation for core frontend files. Future version bumps must update these query versions too.

- DishKAI v0.2.6 opened the core menu recognition flow to public beta without a shared daily quota. Text/photo menu analysis no longer requires private login, but same-origin checks and per-IP short-window rate limits remain. PDC and internal/private actions stay behind Leo/Cindy private access.

- DishKAI v0.2.7 changed the unmatched-dish backlog to background-only collection. Unmatched and AI-generated items are still saved locally under `dishkai-unmatched-dish-backlog-v1`, but the public visual menu no longer renders the Coverage Backlog panel, copy action, clear action, or "saved for later" status text. Future batch-generation tooling should expose this only through a private/admin path.

- DishKAI v0.2.8 moved unmatched-dish collection out of browser localStorage and into backend/cloud collection. Text/photo analysis endpoints now record unmatched and AI-generated items server-side through the `DISHKAI_UNMATCHED_DISHES` KV binding when configured; local development writes the same structured backlog to ignored `data/private/unmatched-dish-backlog.json`. Public UI still does not show the backlog. Leo can review/clear the central backlog through private `GET`/`DELETE /api/unmatched-dishes`.

- DishKAI v0.2.9 removed the private access-code panel from the default public start experience. The first public action is now the disclaimer/privacy-risk acknowledgement inside the menu form. The private panel is still available for internal testing with `?internal=1`, and backend private APIs remain protected.

- DishKAI v0.2.10 changed public onboarding to a real two-step flow. First-time users see only the standalone disclaimer/privacy-risk gate; after checking the acceptance box and clicking "Enter DishKAI", the full menu tool appears. The acceptance remains stored locally for return visits.

- DishKAI v0.2.11 removed guilt-framed API-cost wording from the hero. The public app now places a small footer note with approximate API cost only: usually within a few cents per AI scan depending on menu length and image size.

- DishKAI v0.2.12 added language selection to the first disclaimer step. The three gate buttons set `dishkai-ui-lang`; entering the app keeps the UI and output language select defaulted to that language.

- DishKAI v0.2.13 added dish thumbnails to matched visual-menu list rows. The small thumbnail uses `card.thumbPath` with `card.imagePath` fallback to hint that tapping opens a larger image/detail card.

- DishKAI v0.2.14 refreshed the public UI with an Apple-inspired glass interface: near-white luminous background, frosted panels, finer borders, softer shadows, sage primary actions, tighter app-shell spacing, glass result rows, and refined dish detail cards. Keep future UI changes compatible with the two-step legal gate and synchronized root/public files.

- DishKAI v0.2.15 refined the primary button away from the saturated green gradient. Primary actions now use a restrained dark glass treatment with subtle highlight, fine border, and softer shadow to better match the premium glass UI.

- DishKAI v0.2.16 added the orange cloche sparkle logo as a project SVG asset at `/assets/brand/dishkai-cloche-logo.svg`. The topbar brand mark and favicon now use this logo, with root/public asset copies kept in sync.

- DishKAI v0.2.17 changed the brand lockup to match the shared reference format: rounded white app icon plus `Dish` wordmark with orange `KAI`. The cloche SVG was simplified for a cleaner app-icon look.

- DishKAI v0.2.18 unified the logo orange and interface accent color by setting `--terra` to the same orange used by `KAI`. The product eyebrow copy now reads "Dish Knowledge with AI".
- DishKAI v0.2.19 added a compact footer About block with the public contact address `hello@dishkai.com`, while keeping the approximate AI API cost note in the footer.
- DishKAI v0.2.20 redesigned the public footer into a premium glass card layout with clearer brand/version grouping, a separated About/contact area, a pill-style contact link, and responsive single-column behavior on smaller screens.
- DishKAI v0.2.21 removed the approximate AI API cost note from the public footer.
- DishKAI v0.2.22 tightened the public footer layout and moved the disclaimer into a native expandable footer section.
- DishKAI v0.2.23 merged the footer disclaimer into the contact/info area as a compact native details link, following the Turnpo footer pattern instead of a separate full-width disclosure row.
- DishKAI v0.2.24 aligned the footer disclaimer trigger at the same height as Contact by making it a sibling footer column, matching the Turnpo-style same-row disclosure layout.
- DishKAI v0.2.25 unified footer contact and disclaimer controls with matching orange pill styling and orange focus rings, removing the browser-default blue focus outline.
- DishKAI v0.2.26 added a footer stats row showing stored visit count and successful menu-use count. These counters are browser-local unless a future backend analytics store is added.
- The Cloudflare Pages KV binding for centralized unmatched-dish collection is configured in `wrangler.toml` as `DISHKAI_UNMATCHED_DISHES` pointing to the `dishkai_unmatched_dishes` namespace ID `6500a1ef77664ca0a9c8be2ee9fdd13d`.
- Expansion Loop Spanish Depth Pass V1 added 18 verified Spanish dishes, bringing Spanish coverage to 30 dishes and the full database to 461 verified dishes / 1567 aliases. New Spanish assets use `/assets/dishes/main/{metadataCode}-{dishId}.webp` and matching thumbs through 105030; `spanish-flan` intentionally avoids reusing the existing generic Mexican `flan` dish id.

- Expansion Loop Global 30 Pass V1 added 377 verified dishes and matching visual-reference assets, bringing every registered cuisine to at least 30 dishes and the full database to 838 verified dishes / 2553 aliases. New data lives in `global-depth-dishes.js` and `global-depth-dish-aliases.js`; keep internal IDs and image paths ASCII while preserving non-ASCII local names and aliases for display/matching.

- Expansion Loop Europe 60 Pass V1 added 272 verified dishes and matching visual-reference assets, bringing Italian, Dutch, French, Greek, Spanish, German, Belgian, British-Irish, Portuguese, and Scandinavian coverage to 60 dishes each. The full database is now 1110 verified dishes / 3097 aliases. New data lives in `europe-depth-dishes.js` and `europe-depth-dish-aliases.js`; continue keeping IDs and image paths ASCII.

- Verified database audit Thai Batch 014 restored 25 audited Thai dishes from quarantined generated layers, bringing Thai coverage to 30 and the verified export to 346 dishes / 1132 aliases. Metadata was rebuilt with Thai-specific reusable ingredients/seasonings and concrete diner-facing composition/flavor guidance. 13 existing Thai images were accepted after contact-sheet review; 12 duplicate/mismatched global-depth images were replaced with generated clean dish images, then locally stamped with exact metadataCode and exported as matching main/thumb WebP assets. Continue with Japanese, Korean, or Chinese core batches next rather than reintroducing any high-risk rows without audit.

- Verified database audit Japanese Batch 015 restored 25 audited Japanese dishes from quarantined generated layers, bringing Japanese coverage to 30 and the verified export to 371 dishes / 1214 aliases. Metadata was rebuilt with Japanese-specific reusable ingredients/seasonings and concrete ordering guidance, including raw-fish, soy/gluten, fish-dashi, pork, egg, shellfish, dairy, and dessert sugar watch-outs. 12 existing Japanese images were accepted and code-stamped; 13 mismatched duplicate global-depth images were replaced with generated clean dish images, then locally stamped with exact metadataCode and exported as matching main/thumb WebP assets. The 5 base Japanese images were also code-stamped so all verified Japanese dish images now visibly match their 109xxx metadataCode.

- Verified Dish Database Audit 2026-06-18 supersedes the previous expansion-count notes: generated expansion layers are no longer trusted verified metadata. `expanded-dishes.js`, `world-dishes.js`, `global-depth-dishes.js`, `europe-depth-dishes.js`, and their aliases are quarantined from `metadata.dishes` / `metadata.dishAliases` until rebuilt in <=30-dish review batches. Current verified export is intentionally reduced to 47 dishes / 233 aliases after confidence, template-language, alias, and asset checks.

- Core Batch 001 restored 30 high-frequency foundation dishes from `fix-metadata` after metadata review and contact-sheet image review: Thai 4, Japanese 5, Korean 5, Chinese 5, French 5, German 5, and Dutch bitterballen. These now carry `confidenceTag: audited-core-batch-001` and `metadataConfidence: 0.82`; current verified export is 77 dishes / 341 aliases, with 27 `fix-metadata` rows still waiting for the next batch.

- Core Batch 002 reviewed the remaining 27 `fix-metadata` candidates. It restored 16 specific European menu items (Dutch/Belgian foundations plus selected French/Dutch café items) with `confidenceTag: audited-core-batch-002` and `metadataConfidence: 0.82`, and kept 11 generic/non-European brunch candidates out of verified. Current verified export is 93 dishes / 405 aliases; automated `fix-metadata` is now cleared, leaving generated/quarantined layers for rebuild.

- Italian Batch 003 restored 12 audited generated Italian dishes through an explicit allowlist in `data/internal/index.js`, after rewriting template metadata and reviewing the contact-sheet images. `prosciutto-e-melone`, `vitello-tonnato`, and `affogato` stayed out of verified because their images depict other dishes. Current verified export is 105 dishes / 443 aliases; Italian coverage is 27/30, so the next Italian step needs three replacement-quality images plus rebuilt metadata before hitting the 30 target.

- Italian Batch 004 replaced the rejected images for `prosciutto-e-melone`, `vitello-tonnato`, and `affogato`, rebuilt their metadata, and restored them through the audited generated allowlist. Italian is now at the 30/30 European target with 108 verified dishes / 450 aliases overall; continue the same strict image+metadata review pattern for French, German, Dutch, and Belgian depth.

- French Batch 005 restored 12 audited French classics from `expanded-dishes.js` after metadata rebuild and contact-sheet image review. Eight global-depth French candidates (`moules-marinieres`, `blanquette-de-veau`, `gratin-dauphinois`, `tartiflette`, `foie-gras`, `madeleines`, `profiteroles`, `paris-brest`) stayed out because their images were semantically wrong. Current verified export is 120 dishes / 488 aliases; French is 22/30 and needs those eight replacement-image rebuilds next.

- French Batch 006 replaced the eight rejected French images, rebuilt their metadata, and restored them through the audited generated allowlist. French is now at the 30/30 European target with 128 verified dishes / 505 aliases overall. Continue with German, Dutch, and Belgian depth first, then audit Spanish/British-Irish/Portuguese/Scandinavian as registered European cuisines rather than restoring old generated layers wholesale.

- German Batch 007 rebuilt 25 German candidates after contact-sheet review, accepted 12 existing matched images, replaced 13 semantically wrong images, and restored the batch through the audited generated allowlist. German is now at the 30/30 European target with 153 verified dishes / 577 aliases overall. `rinderroulade` remains quarantined as a duplicate/variant of `rouladen`; `lebkuchen` remains quarantined as seasonal and unnecessary for the 30-dish verified target. Continue with Dutch and Belgian next.

- Dutch Batch 008 rebuilt 23 Dutch candidates after contact-sheet review, accepted 12 existing matched images, replaced 11 semantically wrong images, and restored the batch through the audited generated allowlist. Dutch is now at the 30/30 European target with 176 verified dishes / 642 aliases overall. Dutch-Indonesian staples were kept only where they are common Dutch menu items and explicitly described as Dutch-Indonesian; continue with Belgian next.

- Belgian Batch 009 rebuilt 25 Belgian candidates after contact-sheet review, accepted 10 existing matched images, replaced 15 semantically wrong or ambiguous images, removed the generic `Frieten` alias from `belgian-fries`, and restored the batch through the audited generated allowlist. Belgian is now at the 30/30 European target with 201 verified dishes / 713 aliases overall. Duplicate generated candidates such as `stoofvlees`, `paling-in-t-groen`, `grey-shrimp-tomato`, and `beef-tartare-belgian` remain quarantined because canonical equivalents are already covered.

- Spanish Batch 010 rebuilt 30 Spanish candidates from `world-dishes.js` after contact-sheet review, accepted 22 existing matched images, replaced 8 semantically wrong or ambiguous images, narrowed generic aliases such as `russian salad`, `fried calamari`, `black rice`, `garlic chicken`, `pork cheek`, `caramel custard`, and `squid sandwich`, and restored the batch through the audited generated allowlist. Spanish is now at the 30/30 European target with 231 verified dishes / 818 aliases overall. Keep the same conservative alias rule for British-Irish, Portuguese, and Scandinavian batches.

- British-Irish Batch 011 rebuilt 30 candidates from `world-dishes.js`, `global-depth-dishes.js`, and `europe-depth-dishes.js` after metadata review and contact-sheet image review, accepted 12 existing matched images, replaced 18 semantically wrong duplicate images, removed the generic British `chicken tikka masala` alias to avoid conflict with the South Asian dish, and restored the batch through the audited generated allowlist. British-Irish is now at the 30/30 European target; continue with Portuguese and Scandinavian next.

- Portuguese Batch 012 rebuilt 30 candidates from `world-dishes.js`, `global-depth-dishes.js`, and `europe-depth-dishes.js` after metadata review and contact-sheet image review, accepted 11 existing matched images, replaced 19 semantically wrong or ambiguous duplicate images, kept selected aliases because they were exact Portuguese dish names or explicit translations, and restored the batch through the audited generated allowlist. Portuguese is now at the 30/30 European target; Scandinavian is the remaining European target batch.

- Scandinavian Batch 013 rebuilt 30 candidates from `world-dishes.js`, `global-depth-dishes.js`, and `europe-depth-dishes.js` after metadata review and contact-sheet image review, accepted 11 existing matched images, replaced 19 semantically wrong duplicate images, kept selected aliases because they were exact Nordic dish names or explicit translations, and restored the batch through the audited generated allowlist. All registered European cuisines are now at least 30 verified dishes under the strict audit gate.

- Verified database audit Korean Batch 016 restored 25 audited Korean dishes from quarantined generated layers, bringing Korean coverage to 30 and the verified export to 396 dishes / 1303 aliases. Metadata was rebuilt with Korean-specific reusable ingredients/seasonings and concrete ordering guidance, including fermented soybean/chili, soy/gluten, egg, seafood, pork, beef, processed-meat, dairy, fish, and dessert sugar watch-outs. 11 existing Korean images were accepted and code-stamped; `samgyeopsal` plus 13 global-depth Korean images were replaced with clean dish-matching generated images, then locally stamped with exact 110xxx metadataCode and exported as matching main/thumb WebP assets. Continue with Chinese next rather than reintroducing any high-risk rows without audit.

- Verified database audit Chinese Batch 017 restored/corrected 25 audited Chinese dishes from quarantined generated layers, bringing Chinese coverage to 30 and the verified export to 421 dishes / 1382 aliases. Metadata was rebuilt with Chinese-specific reusable ingredients/seasonings and concrete ordering guidance, including peanut, soy/gluten, egg, shellfish, fish, pork, sesame, chili heat, fermented chili bean paste, black vinegar, and sauce/oil watch-outs. 12 expanded-layer Chinese images were accepted and code-stamped; all 13 global-depth Chinese images were replaced because the candidate sheet showed wrong duplicate images. `hainanese-wonton-noodles` was corrected to `wonton-noodles`, and duplicate `shumai-dim-sum` was replaced by distinct `scallion-pancake` under code 111030.

- Verified database audit World Layer Batches 018-021 restored 120 audited dishes from quarantined `world-dishes.js` in four <=30-dish batches, bringing the verified export to 541 dishes / 1716 aliases and reducing quarantine to 543 rebuild + 26 remove. The batch adds 12-dish verified coverage for Indian, Vietnamese, Indonesian, Malaysian/Singaporean, Turkish, Middle Eastern, Mexican, American, and Moroccan cuisines, plus 12 Greek world-layer classics. Metadata was rebuilt with dish-specific composition/flavor/texture/order guidance, all 120 existing images were human-reviewed via contact sheets and code-stamped, and Turkish/Middle Eastern baklava plus Mexican ceviche aliases were narrowed to avoid cross-cuisine collisions. New reusable global ingredients `tempeh`, `crab`, `lobster`, and `milk-solids` were added for truthful composition instead of using tofu/shrimp/dairy stand-ins.

- Verified database audit Indonesian Batch 027 restored the final 6 Indonesian global-depth dishes (`siomay-bandung`, `martabak-telur`, `martabak-manis`, `klepon`, `es-cendol`, `sambal-goreng-kentang`) after rejecting duplicate/mismatched candidate images and generating replacement-quality code-stamped assets. Indonesian coverage is now 30 dishes; verified export is 643 dishes / 1964 aliases, with 441 rebuild and 26 remove rows still quarantined.

- Added a project-local Codex skill at `skills/dishkai-verified-dish-review/` to preserve the strict verified dish database audit workflow. Future DishKAI dish review/rebuild tasks should update this skill when the review process, quality gates, image workflow, or validation commands change.

- Verified database audit World Truth Batches 022-023 attempted a 200-dish continuation but accepted only 48 rows after content, duplicate, alias, and image review. `cataplana` stayed quarantined because it overlaps the already verified `cataplana-de-marisco`, and `pom` stayed quarantined because the current image reads as roast chicken/potatoes rather than Pom casserole. The accepted rows add Surinamese 11, Ethiopian 12, Scandinavian 1, Peruvian 12, and Brazilian 12 verified dishes, bringing the verified export to 589 dishes / 1834 aliases and quarantine to 495 rebuild + 26 remove. Future 200-scale validation requires replacement-quality images for the rejected global-depth/europe-depth candidates before they can enter verified.
- Corrective note: do not use abstract deterministic schematic/cartoon plate renders as verified dish images. Leo flagged these as too crude to identify dishes at a glance, so the Global Truth Batches 024-033 verified promotions were reverted. Future rebuilds need restaurant-realistic or otherwise clearly recognizable dish images that pass manual visual review, not merely code-matched diagrams.
- 2026-06-20 verified image re-review found `ensaladilla-rusa` had a misleading visual reference that reads closer to a tuna/green-bean composed salad than Spanish mayo potato salad. It was removed from `auditedGeneratedDishIds` and returned to rebuild/replace-image status, reducing the verified export to 588 dishes / 1830 aliases. Do not restore it without a replacement-quality image that clearly shows the creamy potato salad form.
- 2026-06-20 follow-up replaced `ensaladilla-rusa` with a restaurant-realistic creamy potato-mayonnaise salad image showing tuna, egg, peas, olives, and red pepper, then restored it to `auditedGeneratedDishIds`. Spanish is back to 30 verified dishes and the verified export is back to 589 dishes / 1834 aliases. Keep this as the standard for correcting bad verified images: remove first, replace only with a visibly dish-specific image, then restore.
- Indian Depth Batch 025 completed the Indian 30-dish verified target by rebuilding `prawn-curry-indian`, `fish-curry-indian`, `idli`, `vada`, `pakora`, and `kulfi`. The broad bare `prawn curry` and `fish curry` aliases were removed because they can overmatch non-Indian menus; keep seafood curry aliases cuisine-qualified unless a future matcher has menu-context disambiguation. All six rows received restaurant-realistic generated replacement images with local metadataCode stamping. Current verified export is 607 dishes / 1872 aliases; remaining quarantine is 477 rebuild + 26 remove.
- Southeast Asia Depth Batch 026 verified 30 additional global-depth rows: 18 Vietnamese dishes completed Vietnamese coverage at 30, and 12 Indonesian dishes brought Indonesian coverage to 24. Existing quarantined images for these rows were rejected as repeated or semantically wrong, so every accepted row received a restaurant-realistic generated replacement image with local metadataCode stamping. Current verified export is 637 dishes / 1952 aliases; remaining quarantine is 447 rebuild + 26 remove.
- 2026-06-20 text-only verified metadata review audited the 637-dish verified export without changing images. The pass removed internal starter-database/candidate wording from exported base descriptions, replaced café/brunch internal criteria text with diner-facing guidance, tightened allergen/risk alignment for gluten, soy, fish/dashi, sesame, alcohol, pork, egg, dairy, peanut, and shellfish, corrected component modeling for nachos, samosa, mole poblano, duck confit, and loempia, and cleaned mixed English phrases from verified Chinese/Dutch descriptions. Future verified rows should keep riskFlags synchronized with composition allergens and avoid internal audit language in user-facing metadata fields.

- Italian Batch 028 reviewed the optional European depth layer for `101031`-`101060`, rejecting the old mismatched Italian candidate sheet and replacing all 30 images with restaurant-realistic generated assets stamped with exact metadataCode values. The batch rebuilt dish-specific metadata, added reusable Italian ingredients `wild-boar`, `tripe`, `arugula`, and `bresaola`, added safe Italian alias variants for accents/apostrophes/specific menu names, and brought Italian verified coverage to 60 dishes / full verified export to 673 dishes / 2035 aliases. Future European depth work should remain optional and batch-limited rather than restoring all 60-row Europe layers wholesale.

- French Batch 029 reviewed the optional European depth layer for `103031`-`103060`, rejecting the old mismatched French candidate sheet and replacing all 30 images with restaurant-realistic generated assets stamped with exact metadataCode values. The batch rebuilt dish-specific metadata, added reusable French ingredients for Alpine cheese, frisée, galette/socca bases, charcuterie, crème anglaise, puff pastry, lemon curd, orange caramel sauce, pike quenelle, duck breast, and entrecôte, added safe accent/menu-name aliases, and brought French verified coverage to 60 dishes / full verified export to 703 dishes / 2120 aliases. Remaining European depth rows stay quarantined until strict <=30-dish review batches.

- Malaysian/Singaporean Batch 030 completed the 30-dish target by rebuilding `118013`-`118030` after rejecting the old mismatched candidate sheet. All 18 accepted rows received restaurant-realistic generated replacement images stamped with exact metadataCode values, dish-specific metadata, reusable Malaysian/Singaporean ingredients/seasonings, and safe alias variants. Malaysian/Singaporean verified coverage is now 30 dishes; full verified export is 721 dishes / 2182 aliases. Continue with other below-30 world cuisines before optional European depth.

- World Depth Batches 031-033 restored 90 verified dishes across Turkish, Middle Eastern, Mexican, Moroccan, and Ethiopian after rejecting the existing mismatched/shifted candidate images and generating restaurant-realistic replacement assets with visible metadataCode stamps. `makloubeh` stayed out as a duplicate transliteration of `maqluba`, and `kunafa` was added as the independent Middle Eastern replacement under `120031`. Turkish, Middle Eastern, Mexican, Moroccan, and Ethiopian are now each at 30 verified dishes; full verified export is 811 dishes / 2423 aliases. Remaining below-30 cuisines are American, Surinamese, Peruvian, and Brazilian.

- World Depth Batches 034-037 restored 120 verified dishes across American, Surinamese, Peruvian, Brazilian, British-Irish, and Portuguese. American, Surinamese, Peruvian, and Brazilian are now at 30 verified dishes; British-Irish is 59 and Portuguese is 48 through optional reviewed depth. Eight existing American cafe/brunch images were accepted, 112 rows received restaurant-realistic code-stamped replacement images, `scrambled-eggs` remains quarantined, `minted-peas` is modeled as a side, and broad aliases such as bare `cheesecake`, `cha siu`, `kip sate`, `tapioca`, and `alfajores` were narrowed. Full verified export is now 931 dishes / 2713 aliases.

- Remaining European Depth Batches 039-044 restored 158 additional verified dishes after rejecting mismatched candidate sheets and regenerating restaurant-realistic code-stamped images. Dutch, Spanish, German, and Scandinavian now have 60 verified dishes; Belgian is 56, Portuguese is 59, Greek is 45, and the full verified export is 1089 dishes / 3042 aliases. Duplicate/unsafe rows such as `cataplana`, `makloubeh`, `beef-tartare-belgian`, `grey-shrimp-tomato`, and `americain-prepare` stayed quarantined or had narrow aliases remapped to canonical verified dishes. `scripts/import-generated-dish-image.py` is now the safe local helper for copying generated PNGs into batch archives and producing stamped main/thumb WebP assets.

- Added a special unmatched-card path for `chef special pasta` / chef-special-style menu items. It stays `metadataSource: unmatched` and `verified: false`, uses a generic "Chef Special / Ask the staff" visual asset, and tells diners to ask the server about today's sauce, main ingredients, allergens, and portion instead of pretending the dish has a fixed verified recipe.

- Real Menu Miss Batch 045 reviewed the centralized `DISHKAI_UNMATCHED_DISHES` KV backlog snapshot (14 events, 123 raw sightings, 98 unique not-yet-verified items) and promoted only 12 stable, reusable restaurant dishes: `pad-prik-kaeng`, `pad-pong-karee`, `teriyaki-salmon`, `mojama`, `pan-de-cristal`, `ravioles-gratin`, `onglet-de-boeuf`, `andouillette`, `tete-de-veau`, `truite-grenobloise`, `truite-aux-amandes`, and `moelleux-au-chocolat`. It also added safe aliases for already verified `cilbir`, `bbq-ribs`, `sticky-toffee-pudding`, and `jamon-iberico`. Generic proteins, sides, menu buckets, and restaurant-specific specials stayed unverified/fallback-only. Verified export is now 1101 dishes / 3116 aliases.
- Compound Menu Miss Batch 046 promoted 9 stable compound/assembled dishes from the remaining real-menu miss backlog: `schiacciata-mortadella-stracciatella`, `oeuf-en-cocotte`, `poulet-aux-ecrevisses`, `poulet-aux-morilles`, `aceitunas-rellenas-de-anchoas`, `sardinas-en-aceite`, `tandoori-chicken-naan`, `blackened-eggplant-tahini`, and `poke-bowl`. The batch added reusable ingredients for crayfish, morel mushrooms, naan bread, mortadella, and stracciatella cheese, plus risk inference for mortadella/naan. Future compound backlog reviews should abstract to stable dish boundaries and keep one-off garnish stacks or generic sides out of verified. Verified export is now 1110 dishes / 3160 aliases.
- DishKAI v0.2.28 added a universal generic ordering-card layer for restaurant-common broad terms: fries, salad, steak/ribeye, grilled chicken, prawns/shrimp, dessert, and drinks. These cards reduce avoidable unmatched results and KV backlog noise but remain `matchStatus: universal`, `metadataSource: universal-generic`, and `verified: false`; they are guidance cards, not verified dish metadata.
- Real Menu Miss Batch 047 promoted 8 stable Greek/French backlog items with restaurant-realistic code-stamped images: `bekri-mezes`, `arnaki-tigania`, `fromage-blanc-dessert`, `religieuse`, `tarte-amandine`, `cafe-gourmand`, `chocolat-liegeois`, and `cafe-liegeois`. It also added `cheese platter` / `cheese plate` / `assiette de fromages` aliases to existing `plateau-de-fromages`. Generic proteins, drinks, and one-off dessert names stayed out of verified. Verified export is now 1118 dishes / 3219 aliases.
- Real Menu Miss Batch 048 promoted `almendras-fritas` and `murcon-aux-ravioles` with restaurant-realistic code-stamped images, and remapped explicit Belgian tartare aliases to existing `filet-americain` instead of duplicating `beef-tartare-belgian`. Bokit, Accra, and Coconut pie should remain deferred until a Caribbean/French-Caribbean cuisine taxonomy decision is made. Verified export is now 1120 dishes / 3238 aliases.
- General Batch 001 created the verified `general` cuisine for stable cross-restaurant dishes that are more specific than universal fallback cards. It added `coleslaw`, `corn-on-the-cob`, `garlic-bread`, `onion-rings`, `mashed-potatoes`, `mixed-vegetables`, `grilled-vegetables`, and `side-rice` under metadata codes `100001`-`100008` with restaurant-realistic code-stamped images. Keep `general` for specific verified menu items only; broad buckets such as steak, salad, dessert, drink, lamb chops, and sole fillet should stay universal/context-aware unless later reviewed as stable dish records. Verified export is now 1128 dishes / 3296 aliases across 28 cuisines.
- 2026-06-23 live `DISHKAI_UNMATCHED_DISHES` KV check found 18 upload events, 142 unique unknown/AI-generated menu items, and 175 total sightings stored online; latest event was 2026-06-23T10:22:52Z. This is historical raw storage and may include items already solved by later metadata batches until the KV backlog is filtered or cleared.
- General Batch 002 extended verified `general` coverage with `potato-wedges`, `roasted-potatoes`, `baked-potato`, `tomato-soup`, `cream-of-mushroom-soup`, `mozzarella-sticks`, `garlic-mushrooms`, and `baked-beans` under metadata codes `100009`-`100016`. The batch added restaurant-realistic code-stamped images and narrow aliases, including `gebonden tomatensoep` and `gebonden champignonsoep` from the live KV signal, and removed the old overbroad `roasted potatoes` / `geroosterde aardappels` alias from `greek-restaurant-sides`. Verified export is now 1136 dishes / 3357 aliases across 28 cuisines.
- AI Generated Backlog Batch 049 reviewed the remaining AI-generated backlog signal and promoted only stable reusable items: Spanish `chorizo-tapas` plus general `smoothie-bowl`, `ice-cream-sundae`, `fruit-sorbet-plate`, `applesauce-side`, `chicken-skewer`, `chicken-fillet-mushroom-sauce`, `lamb-chops`, and `sole-fillet`. Broad items such as `cheesecake`, `beef tenderloin`, `pork tenderloin`, `lamb fillet`, and `white chocolate dessert` should stay universal unless later reviewed as specific dish records. Verified export is now 1145 dishes / 3444 aliases across 28 cuisines.
- General Batch 003 promoted 10 additional stable cross-restaurant dishes into verified `general`: `waffles`, `grilled-salmon`, `mixed-grill`, `tuna-salad`, `chicken-wings`, `roast-chicken`, `side-salad`, `fruit-salad`, `cheesecake`, and `chocolate-cake` under metadata codes `100025`-`100034`. Exact `grilled salmon` / `zalm` / `solomos` and `mixed grill` now belong to general unless a cuisine-specific verified card exists; universal keeps only broad buckets such as `salad`, `dessert`, `cake`, and `grilled chicken`. Verified export is now 1155 dishes / 3531 aliases across 28 cuisines.
- DishKAI v0.2.29 simplified the public UI into an orange Apple/Revolut-inspired frosted-glass experience. Keep the homepage action-first with short copy, collapsed legal details, Text/Photo + Language + Analyze as the primary controls, compact ordered results first, and full dish knowledge only after selection.
- DishKAI v0.2.30 unified the footer into a single orange-glass information bar. Keep footer items on the same visual system: compact brand/version, one short product line, contact pill, and disclaimer pill with matching height, border, background, weight, and alignment.
- DishKAI v0.2.31 removed the footer version pill. Keep the version as quiet small text near the brand, without border, background, shadow, or repeated `DishKAI` wording.
- DishKAI v0.2.32 changed the footer slogan to `Know the dish with AI before you order.` The main hero can stay ordering-confidence-first, but the footer may use short AI positioning. Keep the right-side footer action pills visually identical in color, border, background, hover weight, and icon treatment.
- DishKAI v0.2.33 restored small dish thumbnails in the mobile menu list. Keep the compact ordered list first, but do not hide verified thumbnails on narrow screens; use a reduced fixed thumb column so rows stay scannable.
- DishKAI v0.2.34 changed dish detail opening from a separate lower Knowledge Card section to inline expansion inside the ordered menu list. Keep the original menu order visible and expand details in place so mobile users do not lose scroll context.
- DishKAI v0.2.35 added a verified-alias safety gate: runtime aliases are normalized, deduplicated, checked for cross-dish conflicts, and resolved only through an explicit ownership policy; broad translations that cannot safely identify one dish stay quarantined. Partial matching now prefers the longest safe alias, and `scripts/check-menu-matching.mjs` protects representative conflict and prefix cases.
- DishKAI v0.2.35 also keeps private PDC initialization off the normal public path, clears stored PDC state after confirmed session expiry/logout, bounds menu-image request streams before multipart parsing, moves unmatched-dish KV recording behind Pages `waitUntil`, and keeps the PDC entry visible only after successful private authentication.
- DishKAI v0.2.36 added a shared AI transparency layer: the public footer now states AI use and links to `/ai-transparency`, direct menu analysis shows an AI interaction notice, dish cards distinguish prepared/local/AI-fallback provenance, and cards include concise food-safety and potential-allergen guidance. The dedicated page is available in the existing English, Chinese, and Dutch UI languages; no recipe, allergen, nutrition, model, privacy, or infrastructure logic was changed. The existing PIL-based image import path converts assets to WebP without carrying upstream machine-readable provenance, so this remains a known limitation rather than a claimed preservation guarantee.

- 2026-10-11 — DishKAI v0.2.37 hardens menu scanning after reports of intermittent photo failures. Image extraction output ceiling increased from 2,200 to 12,000 tokens; text budgets scale with line count. Reject length-limited/incomplete/refused responses explicitly, preserve original ordering and verified metadata, and keep the existing local text fallback. Shared OpenAI transport now times out both headers and body, retries transient failures once within 60 seconds, honors Retry-After, and never retries quota/authentication/timeouts. Public errors are sanitized; backend diagnostics contain codes/model/timing/request IDs without uploaded content or credentials.
- Frontend v0.2.37 prevents concurrent menu submissions, releases the busy state on every exit, uses a 125-second full-response deadline, validates compressed image MIME/8 MB size, and explains errors in English/Chinese/Dutch. Root/public files and all cache/version references remain synchronized. Offline API, frontend-upload, and matching regression helpers require no real API key or added dependencies.
- Before-fix live checks on 2026-10-11: three-dish and 24-dish synthetic menu photos succeeded with gpt-5.4-mini (about 3 and 6 seconds). A dense synthetic 60-variant menu returned a non-JSON 502, without enough diagnostics to attribute it to one cause. Yesterday's reported failure is not conclusively diagnosed; do not claim API credits, credentials, or OpenAI availability caused it without the relevant error/log. Use wholly synthetic menu fixtures for external diagnostics instead of exporting the internal database.

- After pushing d061ba1 on 2026-10-11, the public frontend reported v0.2.37 and the same wholly synthetic 60-variant photo succeeded: HTTP 200, all 60 items matched and ordered, about 14 seconds. The before/after scan supports improved dense-menu reliability, but does not establish the exact cause of the user's historical failure.

- 2026-10-11 — DishKAI v0.2.38 adds native Gemini menu extraction, defaulting to `gemini-3.8-flash` when `DISHKAI_GEMINI_API_KEY` or `GEMINI_API_KEY` is present. Gemini model overrides are separate from existing OpenAI variables; `DISHKAI_AI_PROVIDER` chooses auto/Gemini/OpenAI, and `DISHKAI_AI_PROVIDER_FALLBACK=false` disables other-provider failover. Each extraction phase shares a 60-second budget across provider attempts, safety refusals are terminal, and the actual provider/model is reported. Verified metadata, ordering, temporary images, unverified estimate labels, and private Workers AI PDC behavior remain unchanged.
- Leo's Gemini key is stored in MapKAI Cloudflare Secrets, which does not make it available to DishKAI and cannot be read back. Activation requires adding the original key separately to DishKAI's production secrets and deploying with that binding. No secrets, MapKAI files, or Cloudflare settings were accessed or changed during the code integration. Offline Gemini 37-case, existing AI 28-case, matching 17-case, frontend upload, syntax, and root/public cache synchronization checks passed. Do not claim live Gemini activation based only on passing mocked regressions.

- 2026-10-11 — Leo added encrypted `DISHKAI_GEMINI_API_KEY` to DishKAI Production and explicitly authorized deployment. Retried production commit `a6c2fb5` through Cloudflare; deployment `f4c4b54e-51d2-46e0-8dee-57cc2ef5bb74` succeeded. Live `www.dishkai.com` v0.2.38 photo analysis returned HTTP 200, `extractionSource: gemini-vision`, and `model: gemini-3.8-flash`; a wholly synthetic three-dish menu matched Pad Thai, Nasi goreng, and Carbonara in original order in about 4 seconds. Gemini is now verified active in production, with OpenAI retained as backup. No secret values were read or exposed.

- 2026-10-11 — v0.2.39 reviews DishKAI against the current consolidated EU AI Act, including adopted Regulation (EU) 2026/1744. The present menu utility was not identified as an Annex I/III high-risk use; the branded application still needs its own transparency assessment. `docs/ai-act-review.md` records roles, Article 50 nuances, changes and open evidence; `docs/ai-operations.md` adds practical literacy exercises and an explicitly uncompleted record. Do not claim full legal certification, completed training, robust machine marking, or restaurant confirmation from these documents or labels.
- Menu/PDC notices now explain real capabilities and Google Gemini/OpenAI/Workers AI processing in all three UI languages; `/ai-transparency#data` is readable before the safety gate. Stored knowledge, temporary generated estimates, actual reading source, AI illustrations, local PDC placeholders and rule-based summaries are distinguished. Thumbnail AI labels are visible/accessibly named at first exposure. Cards explain estimated composition, restaurant variation, unconfirmed allergens and cross-contact; the internal `safe-choice` tag now displays as familiar flavors instead of “Safe/安全/Veilig”. Legal acknowledgment preserves statutory rights and is separate from optional contributions.
- Unknown-dish collection now requires a separate unchecked opt-in across public text/photo/legacy APIs and local routes. New contributions use canonical/clean dish examples, reject obvious contact/address information and expire as independent KV events after 90 days. Stores without individual event expiry decline new writes while analysis still works; legacy aggregate reads remain available. Historical cloud/local backlog records were not accessed, modified or bulk-deleted. Private browser PDC state/settings expire after seven days since saving, and expired/legacy browser records are removed on reads; the clear action accurately clears local PDC data only. PDC errors no longer return raw provider messages.
- Future generated-image imports preserve exact original bytes plus origin/hash manifests under content-specific filenames. Recognised C2PA/JUMBF/content-credential markers block transformation before changing website assets. This is a conservative marker guard, not signature validation or invisible-watermark detection; no existing images were regenerated or re-signed. Operator identity, provider tier/contracts/DPA/transfers/retention, historical backlog lifecycle, robust Article 50(2) marking/detection and actual literacy participation remain open. No secrets, MapKAI files, Cloudflare settings, dependencies or persisted database schema were changed.
- Verification for v0.2.39: original AI 28, Gemini 37 and matching 17 offline cases pass; new AI transparency 16-case, actual frontend disclosure/opt-in/expiry checks, image provenance guard checks and upload regressions pass. Local browser review confirms Chinese notices, unchecked contribution, original menu order, actual local reading source, thumbnail AI labels and full-card uncertainty notices. Root/public HTML, scripts and styles plus all cache/version references are synchronized.
- 2026-10-11 — Leo confirmed that DishKAI is personally operated to explore AI application development, and hello@dishkai.com remains the contact email. v0.2.40 reflects these facts in the three-language transparency statement and review/docs. An identifying public name/address has not been supplied; do not infer it from accounts or repository information, claim nonprofit status, or assume a legal exemption from personal operation. Prior AI/privacy controls remain unchanged.
- 2026-10-11 — On Leo's question about mandatory identity disclosure, the review now separates Article 50's AI notices from GDPR controller identification. No general individual-name/home-address publication rule was identified under Article 50 for the current menu utility; Article 16(b) applies to high-risk systems. GDPR Article 13 requires controller identity/contact when applicable, and an email alone does not establish identity. Visitor IP-based in-memory rate limiting is an existing personal-data assessment trigger; its window is not a hard deletion deadline. Do not assume a household exemption from a free/personal project or publish inferred identity/address. v0.2.40 and its confirmed personal-purpose/email text were verified live; identifying details and the precise separate legal scope remain open.

- 2026-10-11 — Leo requested a password so DishKAI can be used as a personal AI experiment. v0.2.41-private-beta adds a dedicated three-language login and a root Pages middleware/local-server gate covering the application, metadata, dish images and APIs. Only exact login assets/logo and login/status/logout endpoints remain open. The three menu APIs also check signed sessions before parsing, AI calls or contributions. Missing authentication configuration closes access; all responses use private/no-store and noindex, and the app rechecks sessions on startup, API 401 and browser-history restoration. Password values are immediately cleared from fields and never stored in browser storage. Keep root/public files, cache versions and the all-path `_routes.json` synchronized.
- Private-use scope is conditional: AI Act Article 2(10) concerns purely personal non-professional deployer activity, while provider obligations, prior public operation and upstream AI providers need separate assessment. The existing AI-origin, uncertainty and external-provider notices remain after login. Do not claim a blanket AI Act/GDPR exemption or reopen public access without reassessment. No personal name/address was inferred or published.
- Hosting settings were read only: Cloudflare Production already had Fail closed enabled and encrypted authentication-secret names configured. A historical v0.2.39 hash deployment was confirmed still public; new middleware cannot change its historical code. Restricting old hash/branch URLs needs an explicit Cloudflare-policy decision and verification. Existing shared-password holders and unexpired signed sessions can still authenticate; password changes alone do not revoke sessions. No credential values, Cloudflare settings, old deployments, dependencies or MapKAI files were changed in this update.
- Private-access verification uses synthetic credentials only: 11 backend/actual local HTTP groups and frontend login/session/recovery/redirect checks pass, together with menu-upload, transparency, AI and Gemini regressions. Local browser review confirms a cleared-field wrong-password error, successful login, ordered menu output, PDC opening, and sign-out returning to the password page. Production authenticated use and exclusive access across historical deployments require separate verification.

- 2026-10-11 — Leo explicitly authorised the historical-deployment access restriction. Cloudflare preview access is now restricted for `*.dishkai.pages.dev`, with one allow policy containing only the owner's account email. A previously public v0.2.39 hash URL was verified to redirect to Cloudflare Access sign-in. No legacy deployment was deleted. The base production URL and custom domains remain protected by the application password gate; do not broaden the historical allowlist or publish the account email.
- v0.2.42 adds the owner's requested three-language visitor notice: European AI regulations and potential risks motivated the personal decision to restrict this self-developed website to personal use. It does not say the law mandates a password or claim a full legal exemption. New cookies require the owner subject and session version 2, so older signed shared-tool sessions are rejected even before their original expiry. Twelve synthetic backend/local-HTTP groups and existing frontend/AI/Gemini/transparency checks pass. The owner reported completing the requested access-password change in Cloudflare, and the encrypted saved state was observed. No credential value was read back from Cloudflare or entered into its configuration by the agent, or embedded in source, test fixtures or public notices. Keep future browser credential entry/saving as an owner handoff.
- Production code commit `8f0fe4e` was verified on 11 October 2026: the current login page shows the requested notice, routine application sign-in with the owner-provided password succeeds, and the authenticated homepage reports v0.2.42-private-beta. The formerly public v0.2.39 hash page and menu-text API both redirect unauthenticated requests to Cloudflare Access. This verifies the access controls and normal login; it is not proof of a legal exemption or of resistance to guessing a weak password.
- 2026-10-11 — v0.2.43 updates the visitor notice at Leo's request: DishKAI is his personal AI exploration tool, temporarily closed to the public while potential European AI regulatory obligations are reviewed; close friends may contact him if interested. English is directly visible in the Chinese/Dutch views, with synchronized translations and root/public assets. This is a contact invitation, not an access grant, password disclosure or legal exemption. Actual use by friends requires reassessment. The supplied name Leo is approved for this wording and does not establish full GDPR controller identity. Password, session version and historical-deployment policy are unchanged.
- 2026-10-11 — v0.2.44 replaces the narrow password notice with a responsive public product showcase, as requested by Leo. A fixed, original-order Italian sample menu (Carbonara, Margherita Pizza, Tiramisu) opens multilingual dish previews with existing AI illustrations, taste, estimated composition and restaurant-confirmation notes. Sites presentation-led design guidance was used within the existing repository/Cloudflare setup; no new hosting or dependencies. Keep the curated demo script and three exact image paths independent of the private database. Demo clicks are local; visitors cannot upload, invoke analysis/PDC or access full data. The owner password form is secondary and expandable; credentials/session version/historical allowlist are unchanged. English remains visible in the default Chinese notice, now distinguishing a public sample from private actual functionality. Public presentation does not establish legal exemption.
- v0.2.44 verification: the curated-data/image validator and sample/frontend/session checks pass, together with twelve access-control/local-HTTP groups. Local browser checks cover three-language rendering, mobile selection without horizontal overflow, owner-entry expansion and cleared-field password rejection. Existing image bytes/provenance are retained; the visible crop is presentation only. Tiramisu's sample watch-out asks the restaurant to confirm caffeine, alcohol use and egg preparation without asserting that every recipe uses alcohol or raw egg.

- 2026-10-11 — v0.2.45 removes Personal PDC at Leo's request. The page/entry, role/group/round state, client requests, PDC-only styles, endpoint and four supporting backend modules are gone; DishKAI stays focused on menu understanding. Unknown authenticated API paths now return JSON 404; anonymous requests remain gated. Main-app startup removes only `dishkai-pdc-state` and `personalPdcCustomGroups` without reading them, preserving menu preferences. Public sample, menu AI/providers, owner session version and credentials are unchanged. Earlier PDC memory/review entries are historical and superseded by this decision; no upstream records were erased.
- v0.2.45 verification: 14 access/local-HTTP groups, 12 transparency groups, 28 menu-AI cases, 37 Gemini cases and 17 matching cases pass, alongside frontend upload/session/transparency/demo regressions. Local authenticated browser review confirms ordered menu results, working dish details, no PDC text/entry and no horizontal overflow. All root/public mirrors and cache versions are synchronized.
- 2026-10-11 — v0.2.46 simplifies the menu-page footer at Leo's request: aligned brand/version and existing AI/restaurant reminder, a shared wrapping resource/contact row, and an in-flow full-width disclaimer. Retired competing footer grid/popup CSS is consolidated; the redundant hidden about paragraph is removed. All safety/privacy disclaimer text, session behavior and menu functionality remain intact. Public showcase content and form layout are outside this footer update.
- v0.2.46 verification: existing private/frontend, upload, three-language transparency and public-demo checks pass. Browser checks cover 360px Dutch, 390px Chinese, 768px and 1024px English, plus the default desktop width; footer content does not overflow. Expanded disclaimer is in normal flow, remains readable in accessibility output, and does not overlay menu content. Disclaimer wording was compared with the prior release and preserved exactly. Temporary viewport overrides were reset.

- v0.2.47 routes online menu text, photos and optional unknown-dish estimates through MapKAI's authenticated menu endpoint to OpenAI `gpt-5.4-mini`. Both backends need the same encrypted `DISHKAI_MENU_BRIDGE_SECRET`. The local Node server alone may use `openai_free_credit_key` directly when no bridge is configured. Retired provider settings and model overrides have no effect. Text can still match aliases locally, with explicit provenance. Distinguish a local result from successful live extraction. Owner login, verified dish metadata, the public demo and optional contributions stay unchanged. Redirects and ambiguous upstream failures do not resend menus.

- 2026-12-24 — v0.2.48 makes the private Menu Scan photo-first. Choosing one photo immediately runs the existing image endpoint in the saved language. Suppress duplicate submissions, allow same-photo retry, hide stale results and show the ordered list on success. Pasted text remains an expandable fallback. Keep the existing owner session, first-use acknowledgment, optional unchecked contribution and MapKAI/OpenAI connection.

- 2026-12-24 — v0.2.49 opens the scanner to anonymous visitors by owner request. /login redirects to /. Photo auto-submit and a visible text form lead straight to ordered visual dishes. Keep visible AI disclosures and safety guidance, opt-in contributions, protected administration and the authenticated MapKAI bridge. Historical private-use assumptions no longer apply to this public scanner.

- Anonymous production menu checks passed on both sites for synthetic three-item photos and text, including WebP thumbnails and full images. The former Pages /index.html rewrite redirected /ai-transparency to /. Serve the shell internally for both variants of the information URL.

## 2026-12-24 · v0.2.50
- Both public readers use the same server-side English, Chinese and Dutch glossary for textures, tastes, flavors, dietary notes and category labels. Keep the glossary in functions/_shared and run node scripts/check-menu-languages.mjs when adding metadata.
- Local changes of language use alternate text for the matched cards only. Temporary estimates stay in their requested language and require a new scan for another language. No automatic re-upload.
- The scanner now includes the expandable disclaimer beside the processing notice. Keep the opt-in separate and unchecked.

## 2026-12-24 · v0.2.51
- Public text and image analyses issue short-lived single-purpose tickets for unrecognized names after successful extraction. The browser requests one trilingual guide and one illustration per distinct dish via MapKAI. No rescan on language changes. No persistent generated card or image storage and no verified metadata codes for estimates.
- Keep functions/_shared/dish-ticket.js identical on both services. The existing bridge secret signs tickets, and MapKAI checks expiry, replay, D1 budgets and the AI response. No key in the browser. Provider refusals, vague names and missing illustrations must not block other dishes.

## 2026-12-25 · v0.2.52
- The scanner accepts long pasted menus without cutting off the text or dish names. Process complete lines in sections, append ordered results, and resume after an interrupted request. Keep bounded uploads, per-call model budgets, origin checks, opt-in and rate limits. Only successful remote rows may start generation.
- Exact lists of pictured dishes can skip the model. The gallery also recognizes 488 additional exact localized names across 414 dishes. Keep ambiguous and quarantined labels out. Check translated guide names again before requesting an illustration.
- Use stored guides for image-only jobs. Share jobs across duplicate rows, prioritize the open dish, retain images and provenance across language changes, and release temporary images on a new scan. Keep the existing MapKAI ticket protocol and budgets. Run check:menu-results alongside the menu AI, metadata, access and asset checks.

## 2026-12-25 · v0.2.53
- After the curated gallery, signed jobs reuse AI illustrations across scans. Store the original WebP, digest and AI provenance under keyed dish identifiers in the existing KV binding (`dishkai:gallery:v1:`) or locally in ignored `data/private/generated-dishes/`. No automatic expiry. No raw names, menus, uploads, guides or tickets in gallery records. Keep optional contribution cleanup separate.
- Keep visible AI marks on the image, thumbnail and detail view in all languages, including after reuse. Temporary guides stay unverified. A saved illustration never changes text provenance. Test reuse with `check:menu-results` and a signed `cacheOnly` image lookup.
- Bridge key rotation changes lookup IDs. Concurrent requests share generation in one worker, but KV propagation can delay other workers. Rolling back to `cc0c6a0` stops gallery reads and writes without removing stored records.

## 2026-12-25 · v0.2.54
- Leo requested persistent reuse of AI introductions. After reviewed and generic matches, the signed card route checks `dishkai:guides:v1:` in existing KV or `data/private/generated-guides/` locally. Keep all three translations and declared provenance. Do not retain raw menu rows, tickets or uploads. Generated names can coincide with menu names.
- Validate and authenticate the guide under the normalized dish name. Recheck gallery assets and issue a fresh image ticket only when eligible. Keep AI-generated and unverified labels visible in the list and details across image states and language changes. No promotion to verified metadata. No automatic expiry. Keep optional contribution cleanup separate.
- Run `check:menu-results` and verify a second signed card request with `cacheOnly: true`. Rotation of the existing bridge secret changes lookup keys. Rolling back to `29b0c80` disables the new guide store without deleting it or changing image reuse.

## 29 December 2026 · Menu fallback and read-only audits

Keep the original menu line for display. Strip explicit list markers only from the matching name so brands and portion sizes such as 7UP and 12 oz survive local fallback. Use `node scripts/audit-verified-dishes.mjs --check` for inspection. The command without flags still regenerates the reports and image overviews.
