# DishKAI EU AI Act review

> Scope update, 24 December 2026. The menu reader now accepts anonymous text and photos. Earlier owner-only assessments are historical. Reassess public use, data processing and provider arrangements separately. Administrator access remains restricted.

Review date: **11 October 2026**. Original scope: the publicly available menu tool, its stored dish illustrations, optional generated estimate cards, unmatched-dish backlog, and private PDC room. The owner subsequently requested password protection for personal use and removal of the PDC feature in v0.2.45; those changes and their limits are recorded below. The original review scope is historical, while the capability table describes the current release. This is a documented engineering and operational assessment, not a legal certification. Provider contracts, staff training, the production KV contents, and the operator's legal identity were not inspected or verified. Only the limited hosting settings expressly noted below were read.

## Current legal basis

Use the [27 July 2026 consolidated AI Act](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02024R1689-20260727), including enacted [Regulation (EU) 2026/1744](https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng). The Digital Omnibus is adopted law, not merely a proposal.

Article 50 generally applies from 2 August 2026. Article 111(4) allows generative systems placed on the market before that date until 2 December 2026 to meet Article 50(2). Evidence of DishKAI's launch and whether the October Gemini integration constitutes the same system is still needed before relying on that transition. It does not postpone visible-disclosure duties. High-risk implementation dates were also amended, but those dates do not exempt this product from applicable transparency duties.

## Intended use and roles

DishKAI helps diners understand menu names and decide what to ask or order. AI reads or normalises menu input; aliases select internal metadata; compact results retain menu order. Ingredient percentages and ordering advice are estimates, not restaurant-specific recipes or allergen guarantees.

The operator likely acts as a downstream **AI-system provider** for an application offered under the DishKAI name and as a **deployer** when using another AI system to create published illustrations. Using an upstream API does not remove the application's own duties. DishKAI does not currently train or place a general-purpose AI model on the market. See [Article 3 definitions](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-3).

| Function | Current boundary | Assessment |
| --- | --- | --- |
| Public menu text/photo analysis | Exact lists can use local metadata directly. Other menus use OpenAI extraction through the MapKAI backend with local text fallback. | AI-assisted menu understanding. Faithful extraction must be distinguished from newly invented information. |
| Shared AI estimate cards | Signed requests save and reuse trilingual guides under keyed dish identifiers, separately from optional contributions. Generated names may echo the menu name. There is no automatic expiry. | Mark AI origin and unverified status in lists and details for every reuse. Review the shared retention policy and correction process. |
| Stored dish images | AI illustrations imported into website assets | Illustrative references; must not imply photographs of the user's restaurant meal. |
| Generated illustration gallery | Signed requests can reuse or save AI WebPs under keyed dish identifiers, independently of optional name contributions. The images have no automatic expiry. | Mark every new and reused illustration at thumbnail and full size. Keep AI guides unverified and review the separate retention policy. |
| Receipt analysis, legacy standalone image endpoint, profile/rating writes | Endpoints currently return disabled responses | No active capability to certify. Reassess before enabling. |

For the present intended use, no Annex I regulated-product/safety-component or Annex III decision use case was identified. This is therefore an assessment **outside the high-risk categories**, not an Article 6(3) exemption for an Annex III system. High-risk registration, CE conformity, mandatory high-risk logs and a fundamental-rights impact assessment are not indicated for this menu utility. Review again before medical/clinical use, recruitment, eligibility decisions or other regulated uses are introduced. See [Article 6](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-6).

## Applicable transparency and literacy

Article 50(1) concerns direct interaction; the Commission distinguishes genuine two-way exchanges from background processing or one-way automated responses. The remaining menu form has a narrower scope requiring a case-specific assessment; its explicit AI notice is retained regardless. Information must be clear, accessible and available at first interaction/exposure. See [Commission Article 50 FAQ](https://digital-strategy.ec.europa.eu/en/faqs/transparency-obligations-under-article-50-ai-act).

The same FAQ states that content generated before 2 August 2026 does not need retrospective labelling. Creation-date evidence has not been verified for every legacy asset; clearer labels are retained as a practical transparency measure.

Article 50(2) requires marking and detectability for synthetic content, with exceptions for standard editing and non-substantial semantic changes. Faithful OCR, format conversion and translation may fall within those exceptions; invented dish descriptions, recommendations and substantive summaries do not automatically do so. Realistic food images require contextual assessment for misleading authenticity under Article 50(4); not every illustration is a deepfake. Public-interest text publication also requires an assessment of purpose and meaningful editorial responsibility, rather than assuming every private scan is such a publication. See the [final Commission guidelines](https://ec.europa.eu/newsroom/dae/redirection/document/131215), particularly sections 3, 4 and 6.

Current [Article 4](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-4) requires measures supporting the development of staff/contractor AI literacy in context. It does not require guaranteeing an individual's proficiency level. The accompanying [operator guide](ai-operations.md) is a support measure; actual reading, exercises and completion have not been recorded.

## Findings and changes in this revision

The implementation items below describe the coordinated update. Local checks and release evidence must confirm them before an operator treats them as deployed controls.

| Finding | Update or control | Status / practical limit |
| --- | --- | --- |
| Transparency copy described recipes, nutrition and cooking instructions that the menu product does not provide | Replace with menu extraction, dish knowledge, ordering uncertainty and actual provider/data flow | Included in this revision; test all three languages and root/public copies. |
| Stored content, generated estimates and AI menu extraction were not explained consistently | Distinguish database content, local rules, extracted menu input and unverified generated text; retain actual provider/model information | Included in this revision. `verified` is an internal database status, not regulatory approval or restaurant confirmation. |
| A thumbnail could expose an AI illustration before its card disclosure | Show image-origin disclosure at first exposure; retain the visual-reference limitation | Included in this revision; labels must remain perceivable and accessible. |
| A short "Safe" taste-familiarity tag could imply food/allergy safety | Display it as "Familiar flavors" in every supported language, preserving the internal tag ID | Included in this revision; restaurant confirmation and cross-contact notices still apply. |
| API/DOM provenance was incomplete | Add structured provenance and visible labels for the relevant output parts | Included in this revision as baseline transparency. Plain JSON/DOM fields do **not** demonstrate robust Article 50(2) compliance. |
| The image importer re-encoded sources and could discard provenance | Archive the original bytes and block transformation when recognised content-credential markers are found | Included in this revision as a conservative guard, not signature validation or invisible-watermark detection. Existing assets are not thereby re-signed or retroactively certified. |
| Unknown names were collected automatically, and privacy wording implied a broader absence of storage | Make new contribution optional and unchecked by default; minimise contributed fields, filter obvious personal data, and add 90-day TTL to new writes | Included in this revision. Filtering is not proof of anonymity or a complete lawful-basis assessment. |
| Existing KV records may predate consent/minimisation/TTL changes | No bulk deletion or retrospective modification performed | Open: inspect under owner authorisation and decide deletion, redaction, retention and any access-request handling. |
| No project-specific literacy completion evidence | Add a practical guide and an uncompleted record template | Guide included; actual participation and completion remain open. |

## Marking evidence still required

The [final voluntary Transparency Code](https://ec.europa.eu/newsroom/dae/redirection/document/129555), measures 1.1–1.2, describes signed metadata, imperceptible watermarking where applicable, detection and preservation of recognisable upstream marks. It is not compulsory to sign the Code, but alternative measures need adequate evidence. Existing provenance fields, hashes and UI labels alone are not a substitute for robust marking/detection. Never copy an original cryptographic signature onto changed pixels and present it as valid.

The remaining work is to obtain provider-specific marking/detection evidence, identify supported content formats, assess short versus longer text, test transformations and exports, and document an appropriate interoperable solution. No new signing key, paid toolchain, dependency or provider contract was established in this review. The launch-date transition assessment also remains open.

## Operator identity follow-up

The owner asked whether a personally operated AI exploration site must publish an individual's name or address. The current menu utility does not have a general personal-name or residential-address publication duty under [Article 50](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50). The provider name/contact-address requirement in [Article 16(b)](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-16) concerns **high-risk** systems; that classification was not identified here.

This does not settle the separate privacy question. Where GDPR applies, [Article 13(1)(a)](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng) requires the controller's identity and contact details when obtaining personal data. A project mailbox supplies a contact route; it does not by itself establish the responsible person's identity. Article 13 does not expressly require publishing a residential address. The Article 2(2)(c) household exception is narrower than personal ownership or a free service.

The EDPB-endorsed [WP260 transparency guidelines](https://www.edpb.europa.eu/system/files/2023-09/wp260rev01_en.pdf), Annex entry for Article 13(1)(a), distinguish easy controller identification from preferred multiple contact methods; telephone, email and postal address are examples. This supports separating identity from an assumed duty to disclose a home address.

`functions/_shared/security.js` uses visitor IP headers as in-memory rate-limit keys. Public upload processing and privacy correspondence also need assessment. The rate window is not a hard deletion deadline: expired buckets are replaced on reuse or pruned under capacity pressure. These are reasons to assess GDPR scope and retention, rather than assume that avoiding retention of uploaded photos and full menus removes personal-data processing. Platform logs, operator establishment and the actual controller remain unverified. The practical assessment is that controller identification is likely needed in an accessible privacy notice, while publication of a home address has not been established as necessary.

Separate website-provider rules may require a name and establishment address where the activity qualifies as an information society service: see [Directive 2000/31/EC, Article 5](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:02000L0031-20240217). Personal ownership alone does not decide economic scope. Operator country, commercial/indirect funding facts and applicable national implementation remain unconfirmed; this review does not establish an address-disclosure exemption or a complete Dutch-law conclusion.

Keep the confirmed personal-project description and hello@dishkai.com. Do not publish inferred names or addresses, present the mailbox-only notice as complete, or treat the user's question as authorisation to disclose identity. Any further identity/address wording must follow a documented applicability assessment and explicit owner-provided details.

## Private-use conversion — 11 October 2026

The owner requested a password to use the project personally. The coordinated code update requires a backend-verified session for the main application, static dish data/images and menu APIs, with only a dedicated login page/assets and authentication endpoints open. It reuses the current access-code/session configuration; values have not been read or changed. Code and local checks must be followed by deployment verification.

[Article 2(10)](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-2) excludes deployer obligations for natural persons using AI in purely personal non-professional activity. The [Commission's final Article 50 guidelines](https://ec.europa.eu/newsroom/dae/redirection/document/131215), paragraphs 19–20, explain that this does not exclude the system or its provider obligations. DishKAI's own provider role needs independent assessment, and Gemini or other upstream providers do not become exempt because this application has a password. Paragraphs 21–22 distinguish solely scientific R&D and pre-market/pre-service testing from already deployed or real-world use. A private-use conversion does not retroactively establish those exceptions.

GDPR's purely personal/household exception may apply to qualifying personal activities, while processors providing their tools remain subject to the applicable rules. A public login endpoint still receives external requests and IP-based security processing; earlier visitor records, correspondence and retained cloud data require separate assessment. Do not claim that password protection eliminates every privacy obligation or fulfils outstanding identity information.

The Cloudflare production configuration was read: **Fail closed** was already enabled and both authentication-secret names existed as encrypted values. No credential contents were read. A historical v0.2.39 deployment URL was initially observed serving the public safety gate without a password. After explicit owner authorisation, preview access was restricted for `*.dishkai.pages.dev`; its single allow policy includes only the owner's Cloudflare account email. The earlier v0.2.39 URL was then verified to redirect to Cloudflare Access sign-in. This policy covers historical hash and branch URLs; the production base and custom domains use the current application gate. No historical deployment has been deleted.

The v0.2.42 cutover rejects all earlier shared-tool sessions through a required owner-session version. The owner reported completing the requested password change in Cloudflare; its encrypted saved state was observed, without reading its value or embedding it in code or public documentation. Anyone who knows or guesses the configured password can still log in to the production application, so the password alone does not prove exclusive personal use. The three-language login notice frames restriction as the owner's decision in light of European AI regulations and potential risks. Keep AI-origin, restaurant-uncertainty and provider-processing notices after login, and reassess the earlier public-operation scope before reopening access.

The v0.2.43 visitor wording, expressly requested by the owner, describes Leo's personal AI exploration tool as temporarily closed to the public while potential European AI regulatory obligations are reviewed. Close friends are invited to contact Leo if interested; this is not an automatic access grant. English is directly visible alongside Chinese or Dutch, without repeating it in the English view. The existing password and historical-deployment allowlist stay in place. Actual access by friends needs a renewed assessment of the activity and roles under Article 2; the personal-use exception must not be assumed from this notice. The owner supplied the name Leo for this product wording; it does not settle the separate controller-identification question.

### Fixed public showcase — v0.2.44

At the owner's request, the public entrance is now a product demo instead of a password-focused notice. It shows three fixed, curated dish examples with locally selectable details and labelled existing AI illustrations. This exposes a limited sample of stored content; it does not run menu recognition, accept uploaded input or grant access to live menu analysis. The public route allowlist adds only the exact demo-data file and its three selected images. Existing passwords, session version, full-database restrictions and historical-deployment policy are unchanged.

The visitor copy distinguishes the publicly viewable sample from private live functionality and retains the personal-project/contact note in three languages with English directly visible. Public demonstration of prepared AI-assisted content is not proof of a personal-use or research exception. This change is an engineering boundary and presentation improvement, not a certification that the publicly displayed content or the operator is exempt from legal obligations.

### Personal PDC removal — v0.2.45

At the owner's request, the personal-decision room, role/group/round logic, frontend API calls and dedicated backend endpoint/provider modules have been removed. The current product scope is menu understanding and the prepared public sample. Unknown API paths return an authenticated JSON 404 rather than falling through to an HTML page; unauthenticated requests remain gated.

On the next main-application startup, only the obsolete `dishkai-pdc-state` and `personalPdcCustomGroups` browser-storage keys are removed, without reading their contents. Menu language, acknowledgment and usage preferences remain. No new PDC inputs are collected or sent by this release. Removal does not retroactively change earlier operation, erase upstream provider records or establish a legal exemption. Historical review and memory entries are retained as evidence of the former scope.

## Operational and privacy matters still open

These are related operational/GDPR matters, not duties invented under the AI Act. Article 2 preserves other applicable privacy and consumer law.

- The owner confirmed on 11 October 2026 that DishKAI is personally operated for exploring AI application development and that hello@dishkai.com remains the contact email. Leo is now expressly requested in the visitor notice, while complete controller-identifying details remain pending and mailbox delivery has not been tested. No additional name or address has been inferred from repository/account information, and no exemption or nonprofit status is assumed from personal operation.
- Verify Google, OpenAI and Cloudflare account terms, billing/service tier, prompt use, provider retention, processing regions, transfers, relevant DPA terms and the actual production fallback configuration. An inline request and absence of application storage for uploaded menu photos do not mean upstream providers retain nothing.
- Confirm the legal basis and user-information requirements for analysis and optional contributions. A disclaimer checkbox is not a general privacy waiver, and the contribution opt-in is not proof that all processing is lawful.
- New KV event records expire 90 days after writing. Stores without event storage and individual expiry decline new contributions; legacy compatibility aggregates remain readable by private tools without rewriting or deleting them. Production store behavior and legacy records still need an operator review. This review did not access production data.
- Browser state includes language/disclaimer preferences and counters. The two retired decision-tool keys are selectively removed on main-application startup. Clearing local state does not delete Cloudflare backlog entries or upstream service records. Check platform logs and retention independently; application error logs intentionally omit uploaded content and keys.
- Confirm meaningful human-review evidence before applying a human-reviewed label. Stored/prepared content and database inclusion alone do not prove the Article 50(4) editorial exception.

The scope should be revisited after a provider/model change, a new publication/export mode, new stored fields, or a change to the product's intended use. Maintain release checks, asset-origin records and completed operational records without adding unnecessary prompt or image retention.
