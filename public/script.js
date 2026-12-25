const APP_VERSION = "DishKAI v0.2.54";
const VISIT_COUNT_KEY = "dishkai-local-visit-count";
const USAGE_COUNT_KEY = "dishkai-local-usage-count";
const MENU_IMAGE_MAX_EDGE = 1800;
const MENU_IMAGE_JPEG_QUALITY = 0.82;
const MENU_IMAGE_MAX_BYTES = 8 * 1024 * 1024;
const MENU_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MENU_REQUEST_TIMEOUT_MS = 125_000;
const HOME_TITLE = "DishKAI | Know the dish before you order";
const TRANSPARENCY_PATH = "/ai-transparency";

const translations = {
  en: {
    readingPart: "Reading section {part} of {total}…",
    interrupted: "Stopped at section {part} of {total}",
    resumeScan: "Continue with remaining dishes",
    preparingDishes: "Still preparing details for {count}",
    textTooLarge: "Please add line breaks between dishes.",
    uploadProcessingNotice: "DishKAI reads menus with OpenAI via MapKAI. We save AI-generated dish guides and illustrations for everyone to reuse. Leave out personal details.",
    dataNoticeLink: "AI and data details",
    contributeUnknownDishes: "Optional: share unknown dish-name suggestions to improve DishKAI (kept for up to 90 days). No photo or full menu is saved for this contribution.",
    compositionEstimateNote: "Estimated composition. Actual ingredients and proportions vary by restaurant.",
    allergensNotConfirmed: "Not confirmed; ask the restaurant.",
    menuReadBy: "Read by {provider}. Tap a dish for details.",
    localMenuReading: "local parsing",
    otherAiReading: "AI",
    aiDataTitle: "Your menu and data",
    aiDataProcessing: "DishKAI runs on Cloudflare. It matches exact lists of known dishes directly. Other menu sections and photos go to OpenAI through an authenticated MapKAI connection. Dish names and descriptions may be sent separately to fill in missing details or images. If recognition fails, pasted text can still be matched locally.",
    aiDataRetention: "DishKAI saves AI-generated dish guides in English, Chinese and Dutch, along with illustrations, encoded dish identifiers and source details. All users can see the same guides and images on later scans. They have no automatic expiry. This shared library excludes full menus and uploaded photos. It works independently of optional dish-name contributions. AI and hosting providers may retain or use data under their own settings and terms.",
    aiDataContribution: "You can choose to share unknown dish names to improve the knowledge base. If you tick the box, we retain these suggestions and limited language and source information for up to 90 days. The box is off by default. You can scan without ticking it. Keep personal details out of dish names.",
    aiDataLegacy: "Previously collected unknown-dish records need a separate operator review and deletion or retention decision; this update does not claim they have already been cleared.",
    aiDataLocal: "This browser stores your language and local usage counts. Clear site data to remove your saved preferences and counts.",
    aiDataRights: "For an incorrect result, privacy question, or access/deletion request, contact hello@dishkai.com. You may also contact your competent data-protection authority.",
    aiDataTermsTitle: "Provider data terms",
    heroTitle: "Menu Scan",
    heroSubtitle: "Choose a photo or paste your menu. Open any dish while the illustrations load.",
    textMode: "Paste text", contributionTitle: "Optional contribution", menuTextPlaceholder: "Boeuf Bourguignon\nCoq au Vin\nRatatouille", menuImageLabel: "Take or choose a photo",
    outputLanguage: "Language", generate: "Generate visual menu", loading: "Analyzing menu...", compressionStatus: "Compressed {from} to {to}. Analyzing menu...", noItems: "No menu items were found. Please paste clearer menu text.", imageUnavailable: "Image analysis is not available yet. Please paste menu text instead.",
    imageRequired: "Choose a menu photo before analyzing.",
    imageTooLarge: "This photo is still larger than 8 MB after compression. Choose a smaller photo or crop the menu.",
    imageUnsupported: "Please use a JPEG, PNG, or WebP photo. If a GIF or HEIC photo is rejected, convert it to JPEG first.",
    imageNoItems: "No dishes could be read from this photo. Try a clearer photo, crop to one menu section, or paste menu text.",
    menuNetworkError: "The connection was interrupted. Check your internet connection and try again.",
    menuTimeout: "Menu analysis took too long. Try a smaller menu section or paste menu text.",
    menuServerResponse: "The server returned an unexpected response. Please try again shortly.",
    aiRateLimited: "Menu recognition is busy. Please wait a moment before trying again.",
    aiQuotaExceeded: "Menu recognition is unavailable because the AI service quota has been reached. Please try again later.",
    aiAuthError: "Menu recognition is unavailable because the AI service connection needs attention. Please try again later.",
    aiModelUnavailable: "The menu recognition model is unavailable. Please try again later.",
    aiInvalidRequest: "The AI service could not process this menu. Try a smaller photo or paste menu text.",
    aiServiceUnavailable: "The AI service is temporarily unavailable. Please try again shortly.",
    aiOutputTruncated: "The photo contains more than the scanner could read. Crop one section or paste the full menu text.",
    aiInvalidResponse: "The AI service returned an incomplete result. Please try again or paste menu text.",
    aiResponseRefused: "The AI service could not read this menu. Try another menu photo or paste menu text.",
    menuListEyebrow: "Menu list", menuListTitle: "Detected dishes", emptyCard: "Select a dish.",
    footerText: "Know the dish with AI before you order.",
    footerAiDisclosure: "AI menu reading, guides and illustrations · Check dishes and allergens with the restaurant",
    footerAiTransparency: "AI Transparency",
    footerDisclaimerLabel: "View disclaimer",
    footerVisitTotalLabel: "Total views",
    footerUsageTotalLabel: "Uses",
    legalEyebrow: "Important disclaimer",
    dietary: "Dietary notes",
    legalTitle: "Use as a menu guide only.",
    legalPrivate: "DishKAI is an AI tool for menu understanding. It is not a professional, medical, nutritional, allergy, legal, or restaurant advisory service.",
    legalAccuracy: "AI may misread or mistranslate the menu. Images are illustrations. Taste, texture, proportions and ingredients can differ by restaurant.",
    legalAllergy: "Ask the restaurant about allergens, cross-contact, substitutions, raw ingredients, alcohol and dietary restrictions before ordering.",
    legalPrivacy: "Upload only the menu. Do not include faces, payment details, addresses, phone numbers, private conversations, or other personal or sensitive information. See the data notice for AI processing and optional contributions.",
    legalResponsibility: "You choose what to upload and order. These limitations do not exclude rights or responsibilities that applicable law does not allow us to exclude.",
    visitCountLabel: "Local visits",
    matched: "matched", universal: "universal", unmatched: "Not in starter database yet", aiEstimated: "AI estimate", tapForDetails: "Tap for details", tapForUniversal: "Universal ordering guide", tapForEstimate: "Tap for note", aiGenerated: "AI-generated guide · Unverified", universalGuidance: "Universal guidance, not a verified fixed dish.", aiImageLabel: "AI-generated visual reference. Actual dish may vary by restaurant.", aiInteractionDisclosure: "AI can misread dishes. Check the menu and confirm ingredients and allergens with staff.", safetyNote: "Ingredients and allergens are not confirmed by the restaurant. Ask staff about actual ingredients, substitutions, and cross-contact.", potentialAllergens: "Potential allergens & watch-outs", aiGeneratedLabel: "AI-generated", aiAssistedLabel: "AI-assisted", preparedContentLabel: "DishKAI knowledge base", localRuleBasedLabel: "Rule-based guidance", aiGeneratedImageLabel: "AI-generated image", aiTransparencyBack: "Back to DishKAI", aiTransparencyEyebrow: "AI Transparency", aiTransparencyTitle: "AI Transparency", aiTransparencySubtitle: "How AI is used across DishKAI.", aiTransparencyIntro: "DishKAI uses AI to read menus. We look up each dish and its illustration first. AI can fill in missing guides or images. Both keep their AI labels when reused.", aiTransparencyContentMix: "DishKAI’s knowledge base contains general dish information. AI may have helped draft it before review. Newly generated and reused AI guides remain unverified. Ask the restaurant about its own ingredients and preparation.", aiTransparencyLimitations: "AI can misread a menu, translate incorrectly, match the wrong dish, or miss ingredients and allergens. Composition percentages are estimates; recipes and cross-contact risks vary by restaurant.", aiTransparencyPurpose: "DishKAI helps you understand unfamiliar menu names before ordering. It does not provide recipes or certify whether food is safe for you.", aiTransparencyCheckIntro: "Before ordering, confirm with the restaurant:", aiCheckIngredients: "actual ingredients", aiCheckAllergens: "allergens and cross-contact", aiCheckDietary: "dietary and religious restrictions", aiCheckSubstitutions: "substitutions and restaurant variations", aiCheckSafety: "raw ingredients, alcohol, and any food-safety concerns", aiTransparencyIndependent: "DishKAI is a personally operated menu tool for exploring AI application development. Questions or feedback: hello@dishkai.com.", aiTransparencyBoundary: "DishKAI is not a medical, nutritional, allergy, or professional food-safety advisory service. Familiarity or ordering tags do not mean allergy-safe.", aiTransparencyLabelsIntro: "Labels distinguish how a menu was read, where dish knowledge comes from, and whether an image was generated. A database match is not a guarantee of the restaurant's ingredients.", aiTransparencyLabelsTitle: "Transparency labels", aiLabelGenerated: "AI-generated", aiLabelGeneratedDescription: "AI created the guide or illustration. AI guides remain unverified even when reused. Illustrations show how a dish might look. The restaurant’s version may differ.", aiLabelAssisted: "AI-assisted", aiLabelAssistedDescription: "AI helped read, extract, translate, or organise the menu. The dish description may separately come from stored knowledge.", aiLabelPrepared: "DishKAI knowledge base", aiLabelPreparedDescription: "General dish information from the DishKAI knowledge base. It may have been drafted with AI assistance and checked by the project team. Confirm the restaurant’s ingredients with staff.", aiLabelLocal: "Rule-based guidance", aiLabelLocalDescription: "A result assembled from stored dish data or deterministic matching rules.", original: "Original", familiar: "Familiar", verdict: "Order verdict", description: "What it is", preparation: "How it is usually prepared", composition: "Estimated composition", taste: "Basic taste", flavor: "Distinctive flavor", texture: "Texture", watchOut: "Watch out", variations: "Common variations", disclaimer: "Visual note", summary: "dishes", unknownNote: "This dish is not in the starter database yet."
  },
  zh: {
    readingPart: "正在识别第 {part} 段，共 {total} 段…",
    interrupted: "第 {part} 段未完成，共 {total} 段",
    resumeScan: "从中断处继续识别",
    preparingDishes: "正在为 {count} 道菜补充图文",
    textTooLarge: "请在菜名之间加入换行。",
    uploadProcessingNotice: "DishKAI 通过 MapKAI 调用 OpenAI 识别菜单。AI 生成的菜品介绍和示意图会保存下来，供所有用户复用。请勿上传个人信息。",
    dataNoticeLink: "AI 与数据处理说明",
    contributeUnknownDishes: "可选：分享未收录菜名建议，帮助完善 DishKAI（最多保留 90 天）。此贡献不会保存照片或完整菜单。",
    compositionEstimateNote: "成分比例仅为估算，实际配料与比例因餐厅而异。",
    allergensNotConfirmed: "尚未确认，请询问餐厅。",
    menuReadBy: "识别方式 · {provider}　点菜名查看详情",
    localMenuReading: "本地解析",
    otherAiReading: "AI",
    aiDataTitle: "你的菜单与数据",
    aiDataProcessing: "DishKAI 运行在 Cloudflare。能精确匹配的整段菜名直接查库，其余文字和菜单照片通过经过身份验证的 MapKAI 接口发送给 OpenAI。缺少介绍或图片时，系统可能另行发送菜名和菜品描述。识别失败时，粘贴的文字仍可在本地匹配。",
    aiDataRetention: "DishKAI 会保存 AI 生成的中、英、荷三语菜品介绍和示意图，以及经过编码的菜品标识与来源信息。所有用户再次扫到同一道菜时都能复用这些图文，不设自动过期时间。共享库不保存完整菜单和上传的照片。无论是否自愿贡献菜名，共享库都会正常运作。AI 和托管服务商可能按各自的设置与条款保留或使用数据。",
    aiDataContribution: "你可以自愿分享未收录的菜名，帮助完善知识库。勾选后，我们会保留菜名建议及少量语言和来源信息，最多 90 天。此选项默认关闭，不勾选也能正常扫描。请勿在菜名中包含个人信息。",
    aiDataLegacy: "以前收集的未收录菜名记录，需要运营者单独审核并决定删除或保留；本次更新不代表旧记录已清理。",
    aiDataLocal: "浏览器会保存语言和本机使用次数。清除站点数据即可移除已保存的偏好和次数。",
    aiDataRights: "如需纠正结果、咨询隐私或申请访问、删除数据，请联系 hello@dishkai.com。你也可以联系有管辖权的数据保护机构。",
    aiDataTermsTitle: "服务商数据条款",
    heroTitle: "菜单扫描",
    heroSubtitle: "拍照或粘贴菜单。先看菜名，图片会陆续补上。",
    textMode: "粘贴文字", contributionTitle: "分享未收录菜名", menuTextPlaceholder: "Boeuf Bourguignon\nCoq au Vin\nRatatouille", menuImageLabel: "拍照或选图",
    outputLanguage: "语言", generate: "生成可视化菜单", loading: "正在分析菜单...", compressionStatus: "已将图片从 {from} 压缩到 {to}，正在分析菜单...", noItems: "没有找到菜单项。请粘贴更清晰的菜单文字。", imageUnavailable: "图片分析暂不可用。请粘贴菜单文字。",
    imageRequired: "请先选择一张菜单照片。",
    imageTooLarge: "图片压缩后仍超过 8 MB。请选择较小的照片，或裁剪菜单区域。",
    imageUnsupported: "请使用 JPEG、PNG 或 WebP 图片。若 GIF 或 HEIC 照片不受支持，请先转为 JPEG。",
    imageNoItems: "没有读出照片中的菜品。请换清晰照片、裁剪一个菜单区域，或粘贴菜单文字。",
    menuNetworkError: "连接中断了。请检查网络后重试。",
    menuTimeout: "菜单识别耗时过长。请缩小菜单区域，或粘贴菜单文字。",
    menuServerResponse: "服务器返回了异常响应，请稍后重试。",
    aiRateLimited: "菜单识别服务繁忙，请稍等片刻再试。",
    aiQuotaExceeded: "AI 服务额度已用完，菜单识别暂不可用，请稍后再试。",
    aiAuthError: "AI 服务连接配置需要处理，菜单识别暂不可用，请稍后再试。",
    aiModelUnavailable: "菜单识别模型暂不可用，请稍后再试。",
    aiInvalidRequest: "AI 服务未能处理这份菜单。请缩小照片，或粘贴菜单文字。",
    aiServiceUnavailable: "AI 服务暂时不可用，请稍后重试。",
    aiOutputTruncated: "照片里的菜太多，一次没有读完。请裁剪菜单区域，或直接粘贴完整菜单文字。",
    aiInvalidResponse: "AI 服务返回的结果不完整。请重试，或粘贴菜单文字。",
    aiResponseRefused: "AI 服务未能读取这份菜单。请换一张菜单照片，或粘贴菜单文字。",
    menuListEyebrow: "菜单列表", menuListTitle: "识别到的菜", emptyCard: "选择一道菜。",
    footerText: "用 AI 在点餐前看懂这道菜。",
    footerAiDisclosure: "AI 菜单识别、菜品介绍与示意图 · 请向餐厅确认菜品和过敏原",
    footerAiTransparency: "AI 透明度",
    footerDisclaimerLabel: "查看免责声明",
    footerVisitTotalLabel: "总浏览次数",
    footerUsageTotalLabel: "使用次数",
    legalEyebrow: "重要免责声明",
    dietary: "饮食提示",
    legalTitle: "仅作为菜单参考工具使用。",
    legalPrivate: "DishKAI 是 AI 菜单助手，用于理解菜单，不是专业、医疗、营养、过敏、法律或餐厅顾问服务。",
    legalAccuracy: "AI 可能识别或翻译错误。图片仅为示意，口味、口感、配料及比例以餐厅实际出品为准。",
    legalAllergy: "点餐前请向餐厅确认过敏原、交叉接触风险、替换食材、生食、酒精及特殊饮食要求。",
    legalPrivacy: "只上传菜单，请勿包含人脸、支付信息、地址、电话号码、私人对话或其他个人、敏感信息。AI 处理与可选贡献见数据说明。",
    legalResponsibility: "请自行选择上传内容和所点菜品。以上限制不排除适用法律规定不能排除的权利或责任。",
    visitCountLabel: "本机访问次数",
    matched: "已匹配", universal: "通用项", unmatched: "暂未收录", aiEstimated: "AI 估算", tapForDetails: "点击查看详情", tapForUniversal: "通用点餐参考", tapForEstimate: "点击查看未收录提示", aiGenerated: "AI 生成介绍 · 未验证", universalGuidance: "通用参考，不是已验证固定菜。", aiImageLabel: "AI 生成的视觉参考。实际菜品可能因餐厅而异。", aiInteractionDisclosure: "AI 可能读错菜名。请核对原菜单，并向店员确认配料和过敏原。", safetyNote: "成分和过敏原未经餐厅确认。请向店员询问实际配料、替代食材及交叉接触风险。", potentialAllergens: "可能过敏原和注意事项", aiGeneratedLabel: "AI 生成", aiAssistedLabel: "AI 辅助", preparedContentLabel: "DishKAI 知识库", localRuleBasedLabel: "规则参考", aiGeneratedImageLabel: "AI 生成图片", aiTransparencyBack: "返回 DishKAI", aiTransparencyEyebrow: "AI 透明度", aiTransparencyTitle: "AI 透明度", aiTransparencySubtitle: "AI 如何参与 DishKAI。", aiTransparencyIntro: "DishKAI 用 AI 识别菜单，先查找已有的菜品介绍和示意图，缺哪项再由 AI 补充。AI 生成的介绍和图片在复用时也会保留 AI 标识。", aiTransparencyContentMix: "DishKAI 知识库提供通用菜品信息，部分内容可能由 AI 辅助起草，再由项目方检查。新生成和复用的 AI 介绍均未经验证。具体配料和做法请向餐厅确认。", aiTransparencyLimitations: "AI 可能读错菜单、误译、匹配错菜品或漏掉成分和过敏原。成分比例只是估算，实际配方和交叉接触风险因餐厅而异。", aiTransparencyPurpose: "DishKAI 帮助你在点餐前理解陌生菜名，不提供菜谱，也不认证食物对你是否安全。", aiTransparencyCheckIntro: "点餐前，请向餐厅确认：", aiCheckIngredients: "实际配料", aiCheckAllergens: "过敏原与交叉接触风险", aiCheckDietary: "饮食与宗教限制", aiCheckSubstitutions: "替代食材与餐厅做法变化", aiCheckSafety: "生食、酒精及其他食品安全疑问", aiTransparencyIndependent: "DishKAI 是个人运营的菜单解读工具，用于探索 AI 应用开发。如有问题或反馈，请联系 hello@dishkai.com。", aiTransparencyBoundary: "DishKAI 不是医疗、营养、过敏或专业食品安全咨询服务。熟悉程度和点餐标签不代表过敏安全。", aiTransparencyLabelsIntro: "标签区分菜单识别方式、菜品知识来源和图片是否由 AI 生成。匹配到数据库不保证餐厅的实际配料。", aiTransparencyLabelsTitle: "透明度标签", aiLabelGenerated: "AI 生成", aiLabelGeneratedDescription: "这份介绍或示意图由 AI 生成。复用的 AI 介绍仍未经验证。示意图仅供参考，餐厅实际出品可能不同。", aiLabelAssisted: "AI 辅助", aiLabelAssistedDescription: "AI 协助读取、提取、翻译或整理菜单，菜品说明则可能来自独立的预存知识。", aiLabelPrepared: "DishKAI 知识库", aiLabelPreparedDescription: "来自 DishKAI 知识库的通用菜品信息，可能经过 AI 辅助起草和项目方检查。实际配料请向餐厅确认。", aiLabelLocal: "规则参考", aiLabelLocalDescription: "依据存储的菜品数据或确定性匹配规则整理的结果。", original: "原始菜名", familiar: "熟悉名称", verdict: "点餐建议", description: "这是什么", preparation: "常见做法风格", composition: "估算成分", taste: "基础味道", flavor: "特色风味", texture: "口感", watchOut: "注意事项", variations: "常见变体", disclaimer: "图片说明", summary: "道菜", unknownNote: "这道菜暂时还不在 DishKAI 初始数据库中。"
  },
  nl: {
    readingPart: "Deel {part} van {total} wordt gelezen…",
    interrupted: "Gestopt bij deel {part} van {total}",
    resumeScan: "Verder lezen vanaf dit deel",
    preparingDishes: "Nog in bewerking · {count}",
    textTooLarge: "Zet elk gerecht op een aparte regel.",
    uploadProcessingNotice: "DishKAI leest menu’s met OpenAI via MapKAI. We bewaren door AI gemaakte uitleg en illustraties van gerechten voor hergebruik door iedereen. Laat persoonsgegevens weg.",
    dataNoticeLink: "AI en gegevensverwerking",
    contributeUnknownDishes: "Optioneel: deel suggesties voor onbekende gerechtnamen om DishKAI te verbeteren (maximaal 90 dagen bewaard). Hiervoor wordt geen foto of volledig menu opgeslagen.",
    compositionEstimateNote: "Geschatte samenstelling. Werkelijke ingrediënten en verhoudingen verschillen per restaurant.",
    allergensNotConfirmed: "Niet bevestigd; vraag het restaurant.",
    menuReadBy: "Gelezen door {provider}. Tik voor details.",
    localMenuReading: "lokale herkenning",
    otherAiReading: "AI",
    aiDataTitle: "Je menu en gegevens",
    aiDataProcessing: "DishKAI draait op Cloudflare. Lijsten met exact herkende gerechten worden direct gekoppeld. De overige tekst en menufoto’s gaan via een beveiligde MapKAI-verbinding naar OpenAI. Voor ontbrekende uitleg en afbeeldingen kunnen we namen en beschrijvingen apart versturen. Bij een storing kan geplakte tekst nog lokaal worden gekoppeld.",
    aiDataRetention: "DishKAI bewaart door AI gemaakte uitleg in het Nederlands, Chinees en Engels, samen met illustraties, gecodeerde gerechtcodes en brongegevens. Alle gebruikers kunnen deze uitleg en afbeeldingen bij latere scans opnieuw zien, zonder automatische vervaldatum. De gedeelde bibliotheek bevat geen volledige menu’s of geüploade foto’s. Dit staat los van vrijwillige bijdragen van gerechtnamen. AI- en hostingdiensten kunnen gegevens bewaren of gebruiken volgens hun eigen instellingen en voorwaarden.",
    aiDataContribution: "Je kunt onbekende gerechtnamen delen om de kennisbank te verbeteren. Als je het vakje aanvinkt, bewaren we deze suggesties en beperkte informatie over taal en bron maximaal 90 dagen. Het vakje staat standaard uit. Je kunt ook zonder bijdrage scannen. Neem geen persoonsgegevens op in gerechtnamen.",
    aiDataLegacy: "Eerder verzamelde onbekende-gerechtgegevens vereisen een aparte beoordeling en beslissing over verwijdering of bewaring door de beheerder. Deze update betekent niet dat ze al zijn verwijderd.",
    aiDataLocal: "Deze browser bewaart je taal en lokale gebruikstellers. Wis de sitegegevens om opgeslagen voorkeuren en tellers te verwijderen.",
    aiDataRights: "Neem voor een onjuist resultaat, privacyvraag of verzoek om inzage of verwijdering contact op via hello@dishkai.com. Je kunt ook je bevoegde gegevensbeschermingsautoriteit benaderen.",
    aiDataTermsTitle: "Gegevensvoorwaarden van aanbieders",
    heroTitle: "Menu scannen",
    heroSubtitle: "Kies een foto of plak je menu. Open alvast een gerecht terwijl de afbeeldingen laden.",
    textMode: "Tekst plakken", contributionTitle: "Vrijwillige bijdrage", menuTextPlaceholder: "Boeuf Bourguignon\nCoq au Vin\nRatatouille", menuImageLabel: "Foto maken of kiezen",
    outputLanguage: "Taal", generate: "Toon visueel menu", loading: "Menu analyseren...", compressionStatus: "Afbeelding verkleind van {from} naar {to}. Menu analyseren...", noItems: "Geen menu-items gevonden. Plak duidelijkere menutekst.", imageUnavailable: "Beeldanalyse is nog niet beschikbaar. Plak menutekst.",
    imageRequired: "Kies eerst een menufoto.",
    imageTooLarge: "De foto is na verkleinen nog groter dan 8 MB. Kies een kleinere foto of snijd het menu bij.",
    imageUnsupported: "Gebruik een JPEG-, PNG- of WebP-foto. Zet een afgewezen GIF- of HEIC-foto eerst om naar JPEG.",
    imageNoItems: "Er zijn geen gerechten uit deze foto gelezen. Probeer een scherpere foto, snijd één menugedeelte uit of plak menutekst.",
    menuNetworkError: "De verbinding werd onderbroken. Controleer je internetverbinding en probeer opnieuw.",
    menuTimeout: "De menuanalyse duurde te lang. Probeer een kleiner menugedeelte of plak menutekst.",
    menuServerResponse: "De server gaf een onverwacht antwoord. Probeer het zo nog eens.",
    aiRateLimited: "De menuherkenning is druk. Wacht even voordat je het opnieuw probeert.",
    aiQuotaExceeded: "Menuherkenning is niet beschikbaar omdat het quotum van de AI-dienst is bereikt. Probeer het later opnieuw.",
    aiAuthError: "De verbinding met de AI-dienst heeft aandacht nodig. Menuherkenning is tijdelijk niet beschikbaar.",
    aiModelUnavailable: "Het model voor menuherkenning is niet beschikbaar. Probeer het later opnieuw.",
    aiInvalidRequest: "De AI-dienst kon dit menu niet verwerken. Probeer een kleinere foto of plak menutekst.",
    aiServiceUnavailable: "De AI-dienst is tijdelijk niet beschikbaar. Probeer het zo nog eens.",
    aiOutputTruncated: "De foto bevat te veel gerechten voor één scan. Snijd een deel uit of plak de volledige menutekst.",
    aiInvalidResponse: "De AI-dienst gaf een onvolledig resultaat. Probeer opnieuw of plak menutekst.",
    aiResponseRefused: "De AI-dienst kon dit menu niet lezen. Probeer een andere menufoto of plak menutekst.",
    menuListEyebrow: "Menulijst", menuListTitle: "Gevonden gerechten", emptyCard: "Kies een gerecht.",
    footerText: "Ken het gerecht met AI voordat je bestelt.",
    footerAiDisclosure: "AI voor menuherkenning, uitleg en illustraties · Controleer gerechten en allergenen bij het restaurant",
    footerAiTransparency: "AI-transparantie",
    footerDisclaimerLabel: "Bekijk disclaimer",
    footerVisitTotalLabel: "Totaal bezoeken",
    footerUsageTotalLabel: "Gebruik",
    legalEyebrow: "Belangrijke disclaimer",
    dietary: "Dieetwensen",
    legalTitle: "Gebruik dit alleen als menugids.",
    legalPrivate: "DishKAI is een hulpmiddel met AI-toepassingen voor menu-inzicht. Het is geen professionele, medische, voedingskundige, allergie-, juridische of restaurantadviesdienst.",
    legalAccuracy: "AI kan het menu verkeerd lezen of vertalen. Afbeeldingen zijn illustratief. Smaak, textuur, ingrediënten en verhoudingen kunnen per restaurant verschillen.",
    legalAllergy: "Vraag het restaurant vóór het bestellen naar allergenen, kruiscontact, vervangingen, rauwe ingrediënten, alcohol en dieetwensen.",
    legalPrivacy: "Upload alleen het menu. Vermijd gezichten, betaalgegevens, adressen, telefoonnummers, privégesprekken en andere persoonlijke of gevoelige informatie. Zie de gegevensinformatie voor AI-verwerking en optionele bijdragen.",
    legalResponsibility: "Je kiest zelf wat je uploadt en bestelt. Deze beperkingen sluiten geen rechten of verantwoordelijkheden uit die volgens toepasselijk recht niet mogen worden uitgesloten.",
    visitCountLabel: "Lokale bezoeken",
    matched: "gekoppeld", universal: "algemeen", unmatched: "nog niet in database", aiEstimated: "AI-schatting", tapForDetails: "Tik voor details", tapForUniversal: "Algemene bestelrichtlijn", tapForEstimate: "Tik voor notitie", aiGenerated: "AI-gegenereerde uitleg · Niet geverifieerd", universalGuidance: "Algemene richtlijn, geen geverifieerd vast gerecht.", aiImageLabel: "AI-gegenereerde visuele referentie. Het echte gerecht kan per restaurant verschillen.", aiInteractionDisclosure: "AI kan gerechten verkeerd lezen. Controleer het menu en vraag het personeel naar ingrediënten en allergenen.", safetyNote: "Ingrediënten en allergenen zijn niet door het restaurant bevestigd. Vraag het personeel naar de werkelijke ingrediënten, vervangingen en kruiscontact.", potentialAllergens: "Mogelijke allergenen en aandachtspunten", aiGeneratedLabel: "AI-gegenereerd", aiAssistedLabel: "AI-ondersteund", preparedContentLabel: "DishKAI-kennisbank", localRuleBasedLabel: "Regelgebaseerde richtlijn", aiGeneratedImageLabel: "AI-gegenereerde afbeelding", aiTransparencyBack: "Terug naar DishKAI", aiTransparencyEyebrow: "AI-transparantie", aiTransparencyTitle: "AI-transparantie", aiTransparencySubtitle: "Hoe AI wordt gebruikt binnen DishKAI.", aiTransparencyIntro: "DishKAI leest menu’s met AI. We zoeken eerst naar bestaande uitleg en illustraties. AI kan aanvullen wat ontbreekt. Zowel de uitleg als de afbeeldingen behouden bij hergebruik hun AI-label.", aiTransparencyContentMix: "De kennisbank van DishKAI bevat algemene informatie over gerechten. AI kan hebben geholpen bij het opstellen ervan vóór controle. Nieuwe en hergebruikte AI-uitleg blijft ongeverifieerd. Vraag het restaurant naar de ingrediënten en bereiding.", aiTransparencyLimitations: "AI kan een menu verkeerd lezen, verkeerd vertalen, een onjuist gerecht koppelen of ingrediënten en allergenen missen. Samenstellingspercentages zijn schattingen; recepten en risico's op kruiscontact verschillen per restaurant.", aiTransparencyPurpose: "DishKAI helpt je onbekende menunamen begrijpen voordat je bestelt. Het geeft geen recepten en certificeert niet of voedsel veilig voor je is.", aiTransparencyCheckIntro: "Bevestig vóór het bestellen bij het restaurant:", aiCheckIngredients: "werkelijke ingrediënten", aiCheckAllergens: "allergenen en kruiscontact", aiCheckDietary: "dieet- en religieuze beperkingen", aiCheckSubstitutions: "vervangingen en restaurantvariaties", aiCheckSafety: "rauwe ingrediënten, alcohol en vragen over voedselveiligheid", aiTransparencyIndependent: "DishKAI is een persoonlijk beheerd hulpmiddel voor menu-inzicht en ontwikkeling van AI-toepassingen. Vragen of feedback: hello@dishkai.com.", aiTransparencyBoundary: "DishKAI is geen medische, voedingskundige, allergie- of professionele voedselveiligheidsadviesdienst. Bekendheids- en bestellabels betekenen niet dat een gerecht veilig is bij allergieën.", aiTransparencyLabelsIntro: "Labels onderscheiden hoe het menu is gelezen, waar gerechtkennis vandaan komt en of een afbeelding is gegenereerd. Een databasekoppeling garandeert de restaurantingrediënten niet.", aiTransparencyLabelsTitle: "Transparantielabels", aiLabelGenerated: "AI-gegenereerd", aiLabelGeneratedDescription: "AI heeft de uitleg of illustratie gemaakt. AI-uitleg blijft ook bij hergebruik ongeverifieerd. Illustraties laten zien hoe een gerecht eruit kan zien. De versie van het restaurant kan afwijken.", aiLabelAssisted: "AI-ondersteund", aiLabelAssistedDescription: "AI hielp het menu lezen, herkennen, vertalen of ordenen. De gerechtbeschrijving kan afzonderlijk uit opgeslagen kennis komen.", aiLabelPrepared: "DishKAI-kennisbank", aiLabelPreparedDescription: "Algemene informatie uit de kennisbank van DishKAI. AI kan hebben geholpen bij het schrijven en het projectteam kan de tekst hebben gecontroleerd. Vraag het personeel naar de gebruikte ingrediënten.", aiLabelLocal: "Regelgebaseerde richtlijn", aiLabelLocalDescription: "Een resultaat samengesteld uit opgeslagen gerechtgegevens of vaste koppelregels.", original: "Origineel", familiar: "Vertrouwd", verdict: "Besteladvies", description: "Wat het is", preparation: "Hoe het meestal wordt bereid", composition: "Geschatte samenstelling", taste: "Basissmaak", flavor: "Kenmerkende smaak", texture: "Textuur", watchOut: "Let op", variations: "Veelvoorkomende variaties", disclaimer: "Visuele noot", summary: "gerechten", unknownNote: "Dit gerecht staat nog niet in de startdatabase."
  }
};

// Blocked or full storage must not prevent anonymous menu reading.
function readPreference(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function savePreference(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Optional preference. */ }
}
const storedUiLang = readPreference("dishkai-ui-lang");
let uiLang = ["en", "zh", "nl"].includes(storedUiLang) ? storedUiLang : "zh";
let latestResult = null;
// A scan owns the queue and its browser object URLs across all text batches.
let pendingDishes;
const dishMessages = {
  zh: { writing: "正在整理菜品介绍…", drawing: "正在加载示意图…", noImage: "暂时没有示意图，仍可查看介绍。", unclear: "菜名信息不足，请向店员确认。", unavailable: "介绍暂不可用，请向店员确认。", limited: "生成额度暂不可用，已保留现有结果。" },
  en: { writing: "Preparing dish details…", drawing: "Loading illustration…", noImage: "Illustration unavailable. You can still read the details.", unclear: "This name is unclear. Please ask the staff.", unavailable: "Details unavailable. Please check with staff.", limited: "Generation limit reached. Existing results are still available." },
  nl: { writing: "Uitleg wordt gemaakt…", drawing: "Illustratie wordt geladen…", noImage: "Illustratie niet beschikbaar. De uitleg blijft zichtbaar.", unclear: "De naam is onduidelijk. Vraag het personeel om uitleg.", unavailable: "Uitleg niet beschikbaar. Vraag het personeel om advies.", limited: "Generatielimiet bereikt. Eerdere resultaten blijven zichtbaar." },
};

function createDishQueue(result) {
  const controller = new AbortController();
  const groups = new Map();
  const urls = new Set();
  const writers = { jobs: [], available: 2, limited: false };
  const artists = { jobs: [], available: 1, limited: false };

  async function request(ticket) {
    const abort = new AbortController();
    const cancel = () => abort.abort();
    controller.signal.addEventListener("abort", cancel, { once: true });
    const timer = window.setTimeout(cancel, 115000);
    try {
      const response = await fetch("/api/generate-dish", {
        method: "POST", signal: abort.signal, headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ticket),
      });
      if (!response.ok) return { status: response.status };
      return await response.json() || {};
    } catch { return {}; }
    finally { window.clearTimeout(timer); controller.signal.removeEventListener("abort", cancel); }
  }

  function publish(group, generation, changes = {}) {
    Object.assign(group.state, changes, { generation });
    for (const item of group.items) Object.assign(item, group.state);
    refreshRows(group.items);
    renderSummary(result);
  }

  function illustrate(group, response) {
    const { image } = response;
    if (!response.ok || typeof image !== "string" || image.length > 2800000 ||
        image.length % 4 || !/^UklGR[A-Za-z0-9+/]+={0,2}$/.test(image)) {
      return publish(group, "noImage");
    }
    try {
      const header = atob(image.slice(0, 24));
      if (header.slice(0, 4) !== "RIFF" || !/^WEBPVP8[ LX]$/.test(header.slice(8, 16))) {
        return publish(group, "noImage");
      }
      // Keep the original WebP intact in a self-contained, marked image.
      // Only its validated base64 enters this SVG. Menu text and model
      // labels must never become markup, even when opened outside DishKAI.
      const blob = new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
        <title>DishKAI · AI-generated illustration</title>
        <image width="1024" height="1024" href="data:image/webp;base64,${image}"/>
        <rect x="48" y="48" width="104" height="72" rx="15" fill="#241b15"/>
        <text x="100" y="101" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="48" fill="#fff">AI</text>
      </svg>`], { type: "image/svg+xml" });
      const src = URL.createObjectURL(blob);
      urls.add(src);
      const imageSource = response.imageSource === "generated-gallery" ? "generated-gallery" : "generated-live";
      publish(group, "", { illustration: { imagePath: src, thumbPath: src, imageOrigin: "ai-generated", imageSource } });
    } catch { publish(group, "noImage"); }
  }

  async function run(pool, group) {
    const drawing = pool === artists;
    // Both queues can still retrieve saved results after hitting a generation limit.
    const response = await request(pool.limited ? { ...group.ticket, cacheOnly: true } : group.ticket);
    if (controller.signal.aborted) return;
    if (response.status === 429 || (pool.limited && !response.ok)) {
      pool.limited = true;
      return publish(group, "limited");
    }
    if (drawing) return illustrate(group, response);
    if (!response.ok || !["en", "zh", "nl"].every(lang => {
      const card = response.cards?.[lang];
      return card?.metadataSource === "ai-fallback" && card.verified === false && card.contentOrigin === "ai-generated";
    })) {
      return publish(group, response.status === 422 ? "unclear" : "unavailable");
    }
    const changes = {
      matchStatus: "ai-generated", card: response.cards[result.targetLanguage], translations: response.cards,
      guideSource: response.guideSource === "generated-library" ? "generated-library" : "generated-live",
      guideStored: response.guideStored === true,
    };
    if (response.galleryImage?.imagePath) {
      return publish(group, "", { ...changes, illustration: response.galleryImage });
    }
    if (!response.imageTicket) return publish(group, "noImage", changes);
    publish(group, "drawing", changes);
    group.ticket = response.imageTicket;
    artists.jobs.push(group);
    drain(artists);
  }

  function drain(pool) {
    while (pool.available && pool.jobs.length && !controller.signal.aborted) {
      // Give the open dish the next free slot without changing the menu order.
      const selected = pool.jobs.findIndex(job => job.items.some(item => item.orderIndex === expandedOrderIndex));
      const [group] = pool.jobs.splice(Math.max(0, selected), 1);
      pool.available--;
      run(pool, group).finally(() => { pool.available++; drain(pool); });
    }
  }

  function add(items) {
    for (const item of items) {
      if (safeImagePath(item.card?.imagePath) || safeImagePath(item.card?.thumbPath)) continue;
      const write = item.matchStatus === "unmatched" && Boolean(item.generationTicket);
      const ticket = write ? item.generationTicket : item.imageTicket;
      if (!ticket) continue;
      const name = write ? item.cleanName || item.originalName : ticket.gallery?.id || item.matchedDishId || item.normalizedName || item.matchedCandidate;
      const id = (write ? "card:" : "image:") + (name || ticket.signature).normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ");
      if (!groups.has(id)) {
        const job = { items: [], ticket, state: { generation: write ? "writing" : "drawing" } };
        groups.set(id, job);
        (write ? writers : artists).jobs.push(job);
      }
      const group = groups.get(id);
      group.items.push(item);
      Object.assign(item, group.state);
    }
    drain(writers);
    drain(artists);
  }
  return {
    add, urls,
    abort() {
      controller.abort();
      for (const src of urls) URL.revokeObjectURL(src);
      urls.clear();
    },
  };
}

function localizedDish(item, lang, original) {
  // Stored translations are deltas. Keep the image, provenance, and any
  // fields shared by all languages even when a translation omits them.
  const card = lang === original ? item.card : { ...item.card, ...item.translations?.[lang] };
  return item.illustration
    ? { ...item, card: { ...card, ...item.illustration, imageOrigin: "ai-generated" } }
    : { ...item, card };
}

let expandedOrderIndex = null;
let menuAnalysisPending = false;

const $ = (selector) => document.querySelector(selector);

function removeRetiredPdcState() {
  try {
    localStorage.removeItem("dishkai-pdc-state");
    localStorage.removeItem("personalPdcCustomGroups");
  } catch {
    // Storage can be unavailable; retired records are never loaded or used.
  }
}

function t(key) {
  return translations[uiLang][key] || translations.en[key] || key;
}

function template(key, values) {
  return Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, value), t(key));
}

function applyLanguage() {
  document.documentElement.lang = uiLang === "zh" ? "zh-CN" : uiLang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll("[data-ui-lang]").forEach((button) => button.classList.toggle("active", button.dataset.uiLang === uiLang));
  if ($("#targetLanguage")) $("#targetLanguage").value = uiLang;
  renderAppMeta();
  if (latestResult) {
    renderAnalysis(latestResult, true);
    if (!latestResult.interrupted) setStatus(dishCount(latestResult.items.length));
  } else if ($("#statusMessage") && !menuAnalysisPending) setStatus("");
  renderPageRoute();
}

function incrementVisitCount() {
  const current = Number(readPreference(VISIT_COUNT_KEY) || 0);
  const next = Number.isFinite(current) ? current + 1 : 1;
  savePreference(VISIT_COUNT_KEY, String(next));
  renderAppMeta();
}

function incrementUsageCount() {
  const current = Number(readPreference(USAGE_COUNT_KEY) || 0);
  const next = Number.isFinite(current) ? current + 1 : 1;
  savePreference(USAGE_COUNT_KEY, String(next));
  renderAppMeta();
}

function renderAppMeta() {
  const visitCount = Number(readPreference(VISIT_COUNT_KEY) || 0);
  const usageCount = Number(readPreference(USAGE_COUNT_KEY) || 0);
  if ($("#appVersion")) $("#appVersion").textContent = APP_VERSION;
  if ($("#footerVersion")) $("#footerVersion").textContent = APP_VERSION.replace(/^DishKAI\s+/, "");
  if ($("#visitCount")) $("#visitCount").textContent = `${t("visitCountLabel")}: ${visitCount}`;
  if ($("#footerVisitTotal")) $("#footerVisitTotal").textContent = String(visitCount);
  if ($("#footerUsageTotal")) $("#footerUsageTotal").textContent = String(usageCount);
}

function setStatus(message, tone = "") {
  const el = $("#statusMessage");
  el.textContent = message;
  el.className = `status ${tone}`.trim();
}

async function fetchJson(url, options = {}, timeoutMs = 0) {
  const controller = timeoutMs > 0 ? new AbortController() : null;
  let timedOut = false;
  const timeout = controller ? window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs) : null;
  try {
    const response = await fetch(url, controller ? { ...options, signal: controller.signal } : options);
    const text = await response.text();
    let result = {};
    if (text) {
      try {
        result = JSON.parse(text);
      } catch {
        result = {
          error: "INVALID_JSON",
          message: "Server returned an unexpected response. Please try again shortly.",
        };
      }
    }
    return { response, result };
  } catch (error) {
    if (controller) {
      const menuError = new Error(t(timedOut ? "menuTimeout" : "menuNetworkError"));
      menuError.code = timedOut ? "MENU_CLIENT_TIMEOUT" : "MENU_NETWORK_ERROR";
      throw menuError;
    }
    throw error;
  } finally {
    if (timeout !== null) window.clearTimeout(timeout);
  }
}

const MENU_ERROR_TRANSLATIONS = {
  AI_REQUEST_TIMEOUT: "menuTimeout",
  MENU_CLIENT_TIMEOUT: "menuTimeout",
  MENU_NETWORK_ERROR: "menuNetworkError",
  INVALID_JSON: "menuServerResponse",
  AI_RATE_LIMITED: "aiRateLimited",
  RATE_LIMITED: "aiRateLimited",
  AI_QUOTA_EXCEEDED: "aiQuotaExceeded",
  AI_AUTH_ERROR: "aiAuthError",
  AI_MODEL_UNAVAILABLE: "aiModelUnavailable",
  AI_INVALID_REQUEST: "aiInvalidRequest",
  AI_SERVICE_UNAVAILABLE: "aiServiceUnavailable",
  AI_OUTPUT_TRUNCATED: "aiOutputTruncated",
  AI_INVALID_RESPONSE: "aiInvalidResponse",
  AI_RESPONSE_REFUSED: "aiResponseRefused",
  NO_MENU_ITEMS_FOUND: "imageNoItems",
  IMAGE_AI_NOT_CONFIGURED: "imageUnavailable",
  AI_PROVIDER_NOT_CONFIGURED: "imageUnavailable",
  IMAGE_REQUIRED: "imageRequired",
  IMAGE_TOO_LARGE: "imageTooLarge",
  REQUEST_BODY_TOO_LARGE: "imageTooLarge",
  UNSUPPORTED_IMAGE_TYPE: "imageUnsupported",
};

function menuErrorMessage(result, fallback) {
  const key = MENU_ERROR_TRANSLATIONS[result?.error || result?.code];
  return key ? t(key) : apiErrorMessage(result, fallback);
}

function apiErrorMessage(result, fallback) {
  return result?.message || result?.error || fallback;
}

function isTransparencyPage() {
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
  return pathname === TRANSPARENCY_PATH;
}

function renderPageRoute() {
  const transparencyPage = isTransparencyPage();
  document.body.classList.toggle("transparency-page", transparencyPage);
  document.title = transparencyPage ? `${t("aiTransparencyTitle")} | DishKAI` : HOME_TITLE;
  if ($("#aiTransparencyPage")) $("#aiTransparencyPage").hidden = !transparencyPage;
  if ($("#appShell")) $("#appShell").hidden = transparencyPage;
}

function formatBytes(bytes) {
  const value = Number(bytes || 0);
  if (!Number.isFinite(value) || value <= 0) return "0 KB";
  if (value < 1024 * 1024) return `${Math.max(1, Math.round(value / 1024))} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

async function compressMenuImage(file) {
  if (!file || !file.type?.startsWith("image/")) return { file, changed: false };
  if (file.type === "image/gif") return { file, changed: false };

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MENU_IMAGE_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: false });
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const blob = await new Promise((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", MENU_IMAGE_JPEG_QUALITY);
    });
    if (!blob || (blob.size >= file.size && MENU_IMAGE_TYPES.has(file.type))) return { file, changed: false };

    const compressed = new File([blob], file.name.replace(/\.[^.]+$/, "") + "-dishkai-compressed.jpg", {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
    return { file: compressed, changed: true, originalSize: file.size, compressedSize: compressed.size, width, height };
  } catch (error) {
    console.warn("DishKAI image compression failed; uploading original image.", error);
    return { file, changed: false };
  }
}

// Mirror the extraction batch size. Even JSON-escaped control characters fit
// in the 64 KiB transport envelope at 8,000 UTF-16 code units per batch.
function textBatches(text) {
  const batches = [];
  let batch = "";
  let lines = 0;
  for (let line of text.split(/\r\n?|\n/).map(value => value.trim()).filter(Boolean)) {
    if (batch && (lines >= 48 || batch.length + line.length + 1 > 8000)) {
      batches.push(batch);
      batch = "";
      lines = 0;
    }
    // Preserve even a very long single line intact when the API can receive
    // it. For oversized, unwrapped pastes prefer breaks at menu separators.
    if (line.length > 8000 && new Blob([JSON.stringify(line)]).size > 63 * 1024) {
      while (line.length > 8000) {
        const part = line.slice(0, 8000);
        const boundary = Math.max(...[";", "；", " • ", " | ", " "].map(mark => part.lastIndexOf(mark)));
        const end = boundary > 4000 ? boundary + 1 : /[\uD800-\uDBFF]$/.test(part) ? 7999 : 8000;
        batches.push(line.slice(0, end));
        line = line.slice(end);
      }
    }
    batch += (batch ? "\n" : "") + line;
    lines++;
  }
  if (batch) batches.push(batch);
  return batches;
}

async function analyzeText() {
  const parts = textBatches($("#menuText").value);
  if (!parts.length) return setStatus(t("noItems"), "error");
  await readTextParts({ parts, total: parts.length, index: 0, targetLanguage: $("#targetLanguage").value });
}

async function readTextParts(scan) {
  const { total } = scan;
  const contributeUnknownDishes = $("#contributeUnknownDishes")?.checked === true;
  for (; scan.index < total; scan.index++) {
    const progress = total > 1 ? template("readingPart", { part: scan.index + 1, total }) : t("loading");
    setStatus(progress);
    if (latestResult) {
      latestResult.progress = progress;
      latestResult.interrupted = null;
      renderSummary(latestResult);
    }
    try {
      const { response, result } = await fetchJson("/api/analyze-menu-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menuText: scan.parts[scan.index], contributeUnknownDishes,
          sourceLanguage: "auto", targetLanguage: scan.targetLanguage,
        }),
      }, MENU_REQUEST_TIMEOUT_MS);
      if (!response.ok || !result.ok) throw result;
      showMenu(result, scan.index > 0);
    } catch (error) {
      const message = error?.error === "REQUEST_BODY_TOO_LARGE" ? t("textTooLarge") : menuErrorMessage(error, t("noItems"));
      if (latestResult) {
        // Do not silently drop a tail or resubmit an already processed section.
        latestResult.interrupted = scan;
        latestResult.progress = "";
        renderSummary(latestResult);
      }
      setStatus(message, "error");
      return;
    }
  }
}

async function analyzeImage(image = $("#menuImage").files[0]) {
  if (!image) {
    setStatus(t("imageRequired"), "error");
    return;
  }
  setStatus(t("loading"));
  const uploadImage = await compressMenuImage(image);
  if (!MENU_IMAGE_TYPES.has(String(uploadImage.file.type || "").toLowerCase())) {
    setStatus(t("imageUnsupported"), "error");
    return;
  }
  if (uploadImage.file.size > MENU_IMAGE_MAX_BYTES) {
    setStatus(t("imageTooLarge"), "error");
    return;
  }
  if (uploadImage.changed && uploadImage.compressedSize < uploadImage.originalSize) {
    setStatus(template("compressionStatus", {
      from: formatBytes(uploadImage.originalSize),
      to: formatBytes(uploadImage.compressedSize),
    }));
  }
  const formData = new FormData();
  formData.append("image", uploadImage.file);
  formData.append("sourceLanguage", "auto");
  formData.append("targetLanguage", $("#targetLanguage").value);
  formData.append("contributeUnknownDishes", String($("#contributeUnknownDishes")?.checked === true));
  const { response, result } = await fetchJson("/api/analyze-menu-image", { method: "POST", body: formData }, MENU_REQUEST_TIMEOUT_MS);
  if (!response.ok || !result.ok) {
    setStatus(menuErrorMessage(result, t("imageUnavailable")), "error");
    return;
  }
  showMenu(result);
}

function setMenuAnalysisPending(pending) {
  menuAnalysisPending = pending;
  $("#menuForm").setAttribute("aria-busy", String(pending));
  for (const selector of ["#menuImage", "#generateButton", "#targetLanguage", "#contributeUnknownDishes", "#menuText"]) {
    const control = $(selector);
    if (control) control.disabled = pending;
  }
}

function showMenu(result, append = false) {
  const items = result.items;
  if (append) {
    const offset = latestResult.items.length;
    items.forEach((item, index) => { item.orderIndex = offset + index + 1; });
    latestResult.items.push(...items);
    if (result.extractionSource !== latestResult.extractionSource) {
      latestResult.extractionSource = [result.extractionSource, latestResult.extractionSource]
        .some(source => source?.startsWith("openai")) ? "openai-local" : "local-fallback";
    }
    latestResult.progress = "";
    pendingDishes.add(items);
    renderSummary(latestResult);
    const rows = items.map(item => localizedDish(item, uiLang, latestResult.targetLanguage));
    if (offset) $("#visualMenuGrid").insertAdjacentHTML("beforeend", rows.map(menuRowMarkup).join(""));
    else renderVisualMenu(rows);
  } else {
    latestResult = result;
    expandedOrderIndex = null;
    pendingDishes = createDishQueue(result);
    pendingDishes.add(items);
    incrementUsageCount();
    renderAnalysis(result);
    $("#visual-menu").scrollIntoView({ block: "start" });
  }
  setStatus(dishCount(latestResult.items.length));
}

function scanSelectedPhoto() {
  const picker = $("#menuImage");
  const image = picker.files[0];
  if (!image) return;
  picker.value = ""; // Permit a deliberate retry with the same photo.
  return submitMenu(() => analyzeImage(image));
}

async function submitMenu(analyze, resume = false) {
  if (menuAnalysisPending) return;
  setMenuAnalysisPending(true);
  try {
    if (!resume) {
      pendingDishes?.abort();
      pendingDishes = null;
      latestResult = null;
      $("#visual-menu").hidden = true;
    }
    await analyze();
  } catch (error) {
    setStatus(menuErrorMessage(error, t("menuServerResponse")), "error");
  } finally {
    setMenuAnalysisPending(false);
  }
}

function renderAnalysis(result, keepOpen = false) {
  if (!keepOpen) expandedOrderIndex = null;
  renderSummary(result);
  const items = (result.items || []).map(item => localizedDish(item, uiLang, result.targetLanguage));
  renderVisualMenu(items);
  $("#visual-menu").hidden = false;
}

function provenanceLabelKey(card) {
  return {
    "dishkai-database": "preparedContentLabel",
    "universal-generic": "localRuleBasedLabel",
    unmatched: "localRuleBasedLabel",
    "ai-fallback": "aiGenerated",
  }[card?.metadataSource] || "";
}

function renderProvenanceLabel(card) {
  const key = provenanceLabelKey(card);
  if (!key) return "";
  return `<p class="provenance-label provenance-${key.replace(/Label$/, "").replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)}"><span aria-hidden="true">ⓘ</span>${escapeHtml(t(key))}</p>`;
}

function renderSafetyNote() {
  return `<p class="safety-note"><span aria-hidden="true">ⓘ</span>${escapeHtml(t("safetyNote"))}</p>`;
}

function isAiGeneratedImage(card, path) {
  if (!path || path.includes("/placeholders/")) return false;
  if (pendingDishes?.urls.has(path)) return true;
  if (card?.imageOrigin) return card.imageOrigin === "ai-generated";
  return ["dishkai-database", "unmatched", "ai-fallback"].includes(card?.metadataSource);
}

function renderImageProvenanceLabel(card) {
  const imagePath = safeImagePath(card?.imagePath) || safeImagePath(card?.thumbPath);
  if (!isAiGeneratedImage(card, imagePath)) return "";
  return `<span class="image-provenance-label"><span aria-hidden="true">ⓘ</span>${escapeHtml(t("aiGeneratedImageLabel"))}</span>`;
}

function menuReadingProvider(source) {
  if (source === "openai-local") return `OpenAI + ${t("localMenuReading")}`;
  if (String(source || "").startsWith("openai")) return "OpenAI";
  if (["local-fallback", "local", "local-parser"].includes(source)) return t("localMenuReading");
  return t("otherAiReading");
}

function dishCount(count) {
  const unit = count === 1 ? { en: "dish", nl: "gerecht" }[uiLang] : null;
  return `${count} ${unit || t("summary")}`;
}

function renderSummary(result) {
  const waiting = result.items.filter(item => ["writing", "drawing"].includes(item.generation)).length;
  const details = [dishCount(result.items.length)];
  if (result.progress) details.push(result.progress);
  if (waiting) details.push(template("preparingDishes", { count: waiting }));
  if (result.interrupted) details.push(template("interrupted", {
    part: result.interrupted.index + 1, total: result.interrupted.total,
  }));
  const summary = $("#menuSummary");
  const source = template("menuReadBy", { provider: menuReadingProvider(result.extractionSource) });
  const html = `<strong>${escapeHtml(details.join(" · "))}</strong>
    <span class="menu-reading-source">${escapeHtml(source)}</span>`;
  if (summary.innerHTML !== html) summary.innerHTML = html;
  const resume = $("#resumeScan");
  if (resume) resume.hidden = !result.interrupted?.parts;
}

function renderVisualMenu(items) {
  $("#visualMenuGrid").innerHTML = items.length
    ? items.map(menuRowMarkup).join("")
    : `<p class="empty-state">${t("noItems")}</p>`;
}

function menuRowMarkup(item) {
  const card = item.card || {};
  const thumbPath = safeImagePath(card.thumbPath) || safeImagePath(card.imagePath);
  const thumbLabel = isAiGeneratedImage(card, thumbPath)
    ? `<span class="thumbnail-provenance-label" role="img" aria-label="${escapeAttribute(t("aiGeneratedImageLabel"))}">AI</span>` : "";
  const thumb = thumbPath
    ? `<span class="menu-card-thumb"><img src="${escapeAttribute(thumbPath)}" alt="" loading="lazy">${thumbLabel}</span>`
    : `<span class="menu-card-thumb waiting" aria-hidden="true"><img src="/assets/brand/dishkai-cloche-logo.svg" alt=""></span>`;
  const tags = (card.iconTags || []).slice(0, 3).map(tag =>
    `<span class="icon-tag">${tag.icon ? escapeHtml(tag.icon) + " " : ""}${escapeHtml(tag.label)}</span>`).join("");
  const detailId = `dish-detail-${item.orderIndex}`;
  const expanded = item.orderIndex === expandedOrderIndex;
  const status = item.generation ? dishMessages[uiLang][item.generation]
    : ({ unmatched: t("unmatched"), universal: t("universal") })[item.matchStatus];
  return `
    <article class="menu-card ${item.matchStatus} ${expanded ? "expanded" : ""}" data-order-index="${item.orderIndex}">
      <button class="menu-card-button has-thumb" type="button" data-open-card="${item.orderIndex}" aria-expanded="${expanded}" aria-controls="${detailId}">
        <span class="order-index">${item.orderIndex}</span>
        ${thumb}
        <span class="menu-card-copy">
          <span class="menu-name">${escapeHtml(item.originalName)}</span>
          ${card.familiarName && card.familiarName !== item.originalName ? `<span class="menu-translation">${escapeHtml(card.familiarName)}</span>` : ""}
          ${tags ? `<span class="icon-row">${tags}</span>` : ""}
          ${card.metadataSource === "ai-fallback" ? `<small>${escapeHtml(t("aiGenerated"))}</small>` : ""}
          ${status ? `<small>${escapeHtml(status)}</small>` : ""}
        </span>
      </button>
      <div id="${detailId}" class="inline-knowledge-card" ${expanded ? "" : "hidden"}>${expanded ? renderKnowledgeCardMarkup(item) : ""}</div>
    </article>`;
}

// Replace only the rows that changed. Other open details, loaded images and
// keyboard focus stay in place as later batches and illustrations arrive.
function refreshRows(items) {
  const grid = $("#visualMenuGrid");
  const focused = document.activeElement?.dataset?.openCard;
  for (const item of items) {
    const row = grid.querySelector(`[data-order-index="${item.orderIndex}"]`);
    if (!row) continue;
    row.outerHTML = menuRowMarkup(localizedDish(item, uiLang, latestResult.targetLanguage));
    if (focused === String(item.orderIndex)) {
      grid.querySelector(`[data-open-card="${focused}"]`)?.focus({ preventScroll: true });
    }
  }
}

function toggleDish(event) {
  const button = event.target.closest("[data-open-card]");
  if (!button || !latestResult) return;
  const index = Number(button.dataset.openCard);
  const previous = expandedOrderIndex;
  expandedOrderIndex = index === previous ? null : index;
  const rows = [latestResult.items[index - 1]];
  if (previous && previous !== index) rows.push(latestResult.items[previous - 1]);
  refreshRows(rows);
  const current = $(`[data-open-card="${index}"]`);
  current.focus({ preventScroll: true });
  if (current.getBoundingClientRect().top < 0) current.scrollIntoView({ block: "start" });
}

function renderKnowledgeCardMarkup(item) {
  const progress = item.generation ? `<p class="notice">${escapeHtml(dishMessages[uiLang][item.generation])}</p>` : "";
  if (progress && item.matchStatus === "unmatched") return progress;
  const card = item.card || {};
  const imagePath = safeImagePath(card.imagePath) || safeImagePath(card.thumbPath);
  const composition = (card.composition || []).map((part) => `
    <li><span>${escapeHtml(part.name || part.role)}</span><strong>${Number(part.estimatedPercent || 0)}%</strong></li>
  `).join("") || `<li><span>—</span><strong></strong></li>`;
  const tags = (card.iconTags || []).map((tag) => `<span class="icon-tag">${escapeHtml(tag.icon)} ${escapeHtml(tag.label)}</span>`).join("");
  const variations = renderVariations(card.commonVariations);
  const universalNotice = card.verified === false && card.metadataSource === "universal-generic" ? `<p class="notice">${t("universalGuidance")}</p>` : "";
  const provenance = renderProvenanceLabel(card);
  const imageProvenance = renderImageProvenanceLabel(card);
  return `
    <div class="knowledge-card">
    ${imagePath ? `<div class="knowledge-image"><img src="${escapeAttribute(imagePath)}" alt="" loading="lazy">${imageProvenance}</div>` : ""}
    <div class="knowledge-copy">
      ${card.cuisineName ? `<p class="eyebrow">${escapeHtml(card.cuisineName)}</p>` : ""}
      <h3>${escapeHtml(card.familiarName || item.cleanName || item.originalName)}</h3>
      <p class="original-name"><strong>${t("original")}:</strong> ${escapeHtml(item.originalName)}</p>
      ${provenance}
      <p class="verdict">${escapeHtml(card.orderVerdict || t("unknownNote"))}</p>
      ${renderSafetyNote()}
      ${imagePath ? `<p class="notice">${escapeHtml(isAiGeneratedImage(card, imagePath) ? t("aiImageLabel") : card.visualDisclaimer || "")}</p>` : ""}
      ${progress}
      ${universalNotice}
      ${card.cuisineRole?.note ? `<p>${escapeHtml(card.cuisineRole.note)}</p>` : ""}
      <dl>
        <div><dt>${t("description")}</dt><dd>${escapeHtml(card.shortDescription || t("unknownNote"))}</dd></div>
        <div><dt>${t("preparation")}</dt><dd>${renderCooking(card.cooking)}</dd></div>
        <div><dt>${t("composition")}</dt><dd><ul class="composition-list">${composition}</ul><p class="helper">${escapeHtml(t("compositionEstimateNote"))}</p></dd></div>
        <div><dt>${t("taste")}</dt><dd>${listText(card.basicTaste)}</dd></div>
        <div><dt>${t("flavor")}</dt><dd>${listText(card.distinctiveFlavorSources)}</dd></div>
        <div><dt>${t("texture")}</dt><dd>${listText(card.texture)}</dd></div>
        ${card.dietaryNotes?.length ? `<div><dt>${t("dietary")}</dt><dd>${listText(card.dietaryNotes)}</dd></div>` : ""}
        ${variations ? `<div><dt>${t("variations")}</dt><dd>${variations}</dd></div>` : ""}
        <div><dt>${t("potentialAllergens")}</dt><dd>${Array.isArray(card.watchOuts) && card.watchOuts.length ? listText(card.watchOuts) : escapeHtml(t("allergensNotConfirmed"))}</dd></div>
        ${imagePath && card.visualDisclaimer ? `<div><dt>${t("disclaimer")}</dt><dd>${escapeHtml(card.visualDisclaimer)}</dd></div>` : ""}
      </dl>
      <div class="icon-row">${tags}</div>
    </div>
    </div>
  `;
}

function renderCooking(cooking) {
  if (!cooking?.profile && !cooking?.methods?.length) return "—";
  const methods = (cooking.methods || []).map((method) => `<span class="method-tag">${escapeHtml(method)}</span>`).join("");
  return `<div class="method-row">${methods}</div>${cooking.profile ? `<p class="cooking-profile">${escapeHtml(cooking.profile)}</p>` : ""}`;
}

function renderVariations(variations) {
  if (!Array.isArray(variations) || !variations.length) return "";
  return `<ul class="variation-list">${variations.map((variation) => `
    <li><strong>${escapeHtml(variation.label || "")}</strong><span>${escapeHtml(variation.note || "")}</span></li>
  `).join("")}</ul>`;
}

function listText(value) {
  return escapeHtml(Array.isArray(value) && value.length ? value.join(uiLang === "zh" ? "、" : ", ") : "—");
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  }[char]));
}

function escapeAttribute(value) {
  return escapeHtml(value).replace(/"/g, "&quot;");
}

function safeImagePath(value) {
  const path = String(value || "").trim();
  if (!path) return "";
  if (pendingDishes?.urls.has(path)) return path;
  if (/^\/?assets\/dishes\/[\w-]+\/[\w-]+\.webp$/i.test(path) && !path.includes("/placeholders/")) {
    return path.startsWith("/") ? path : `/${path}`;
  }
  return "";
}

document.querySelectorAll("[data-ui-lang]").forEach((button) => {
  button.addEventListener("click", () => {
    uiLang = button.dataset.uiLang;
    savePreference("dishkai-ui-lang", uiLang);
    applyLanguage();
  });
});

$("#menuImage").addEventListener("change", scanSelectedPhoto);
$("#visualMenuGrid").addEventListener("click", toggleDish);
$("#menuText").addEventListener("input", () => {
  // Edits invalidate the interrupted submission. Never send an old draft.
  if (!latestResult?.interrupted) return;
  latestResult.interrupted.parts = null;
  renderSummary(latestResult);
});
$("#resumeScan").addEventListener("click", () => {
  const scan = latestResult?.interrupted;
  if (scan?.parts) return submitMenu(() => readTextParts(scan), true);
});
$("#menuForm").addEventListener("submit", (event) => {
  event.preventDefault();
  return submitMenu(analyzeText);
});

$("#targetLanguage").addEventListener("change", () => {
  uiLang = $("#targetLanguage").value;
  savePreference("dishkai-ui-lang", uiLang);
  applyLanguage();
});

removeRetiredPdcState();
incrementVisitCount();
applyLanguage();
setMenuAnalysisPending(false);
