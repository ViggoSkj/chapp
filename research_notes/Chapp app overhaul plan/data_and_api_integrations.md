# Third-party data sources and API integrations for Chapp (as of 2026-12-03)

Scope: content datasets and external APIs/services that Chapp (Next.js 16 frontend, .NET backend; vocabulary, characters/writing, grammar, sentences, listening, reviews, progress) could integrate. The focus is licensing for a possibly commercial, closed-source app. None of this is legal advice. Items marked "LAWYER" need review by counsel before commercial launch. Items marked "UNVERIFIED (background knowledge)" were not confirmed by a source in this research session and should be checked before use.

---

## 1. Dictionaries and lexical data (CC-CEDICT, Unihan, HSK 3.0/2.0, TOCFL, frequency lists, measure words)

### Takeaway
CC-CEDICT (CC BY-SA 4.0, about 125.5k entries, updated almost daily) and Unihan (Unicode License v3, MIT-like) are the core free lexical sources. CC-CEDICT's share-alike clause applies to the dictionary data and any derivative of it, not to Chapp's code, but modified or enriched CC-CEDICT data must be republished under CC BY-SA (LAWYER). HSK 3.0 lists are freely available on GitHub (ivankra/hsk30 is MIT for its packaging). The official syllabus was finalised in November 2025, and the first regular HSK 3.0 sittings are reported for mid-December 2026. SUBTLEX-CH has no clear redistribution licence.

### Cited Findings
- CC-CEDICT is licensed under Creative Commons Attribution-ShareAlike 4.0 International. The MDBG page lists 125,500 entries and a latest release of 2026-12-02 23:34:53 GMT. Entries are reviewed and released "frequently" with no fixed schedule. Reusers must credit the source and share improvements or additions under the same licence. — [MDBG CC-CEDICT page](https://www.mdbg.net/chinese/dictionary?page=cc-cedict)
- Unicode data files and software fall under the Unicode License v3 unless a release states otherwise. — [Unicode Terms of Use](https://www.unicode.org/terms_of_use.html)
- Unicode describes its licence as an OSI-approved, MIT-like licence that expressly covers data files. — [Unicode licensing policy](https://www.unicode.org/policies/licensing_policy.html); [SPDX Unicode-3.0](https://spdx.org/licenses/Unicode-3.0.html)
- No Unihan-specific exception turned up in this search. One third-party package says Unihan data files fall under the Unicode licence agreement. — [hexdocs unicode_unihan license](https://hexdocs.pm/unicode_unihan/license.html)
- Make Me a Hanzi's `dictionary.txt`, which gives definition, pinyin, decomposition, radical and etymology for over 9,000 characters, is derived from Unihan and CJKlib. It is licensed under LGPL v3 or later. — [makemeahanzi COPYING](https://raw.githubusercontent.com/skishore/makemeahanzi/master/COPYING); [makemeahanzi README](https://github.com/skishore/makemeahanzi)
- HSK 3.0 word lists on GitHub:
  - **ivankra/hsk30** is MIT-licensed. It is a CSV with one row per term, 11,092 terms, and a JSON column for variants. — [ivankra/hsk30](https://github.com/ivankra/hsk30)
  - **drkameleon/complete-hsk-vocabulary** provides per-level JSON for both the new and old systems, for example `wordlists/inclusive/new/2.json`. Its licence type was not confirmed. — [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary)
  - **krmanik/HSK-3.0** covers levels 1–9 in several formats, including Hanzi, handwriting, word and grammar lists. Its licence was not confirmed. — [krmanik/HSK-3.0](https://github.com/krmanik/HSK-3.0)
- HSK 3.0 structure: nine levels in three stages. The cumulative word targets are 300, 500, 1,000, 2,000, 3,600 and 5,400 for HSK 1–6, plus 11,000 for HSK 7–9. The syllabus separates characters you must recognise from a smaller set you must handwrite. Speaking is mandatory from level 3. — [StudyCLI "The New HSK" (updated 2026-11-01)](https://studycli.org/hsk/the-new-hsk); [ivankra/hsk30](https://github.com/ivankra/hsk30)
- Timeline: the finalised syllabus was reportedly released in November 2025 (one source says 15 November 2025, citing CLEC) and marked for July 2026 implementation.
  - Several commercial guide sites report the first regular HSK 1–6 sitting on the new system as 13 December 2026. Another says sittings stay on HSK 2.0 until CTI announces the launch.
  - Official mock tests went live in January 2026.
  - Sources: [StudyCLI](https://studycli.org/hsk/the-new-hsk); [HSKLord guide](https://hsklord.com/blog/new-hsk-3-0-complete-guide); [Shanghai Education Commission, "official HSK mock tests now live" (2026-01-07)](https://edu.sh.gov.cn/study_en_hsk/20260107/5292266eca744a959c1db43237fbc185.html)
- SUBTLEX-CH is built from film and TV subtitles: 46.8M characters and 33.5M words, published in PLOS ONE in 2010. The CC BY 4.0 licence covers the article, not necessarily the dataset. — [PMC article](https://pmc.ncbi.nlm.nih.gov/articles/PMC2880003)
- The wordfreq project says it got e-mail permission from Marc Brysbaert to redistribute SUBTLEX data. This implies the data is not openly licensed by default. — [wordfreq NOTICE (via nodewordfreq)](https://cdn.jsdelivr.net/npm/nodewordfreq@0.2.1/NOTICE.md)

### Inferences
- **CC-CEDICT, commercial use:** CC BY-SA 4.0 allows commercial use. The share-alike obligation attaches to adapted dictionary material: if Chapp edits or enriches CEDICT entries, it must offer those adapted entries under CC BY-SA 4.0. Pleco, MDBG and many commercial apps use CEDICT.
  - A safe pattern is to keep CEDICT-derived data in a separate, attributable layer (for example a downloadable "dictionary data" file plus a credits page).
  - Keep Chapp's own original content, such as curated definitions, example sentences and grammar notes, as separate works so they are not adaptations.
  - Whether a database that merges CEDICT with proprietary fields counts as an "adaptation" is a LAWYER question.
- **HSK lists:** The word lists themselves come from a Chinese government/CTI standard (GF0025-2021 and the 2025 syllabus). The MIT licence on a GitHub repo covers only that repo's packaging. Facts such as "word X is HSK level N" are generally low-risk, but this is a LAWYER check, especially for copying CTI's English glosses.
- **HSK versions:** Since HSK 3.0 is only now replacing HSK 2.0 in regular exams, Chapp should tag words with both levels (old 1–6 and new 1–9). complete-hsk-vocabulary already carries both, pending licence confirmation.
- **Frequency data:** For an openly licensed source, the wordfreq approach (aggregated frequencies, redistributed with permission) or a self-built frequency list from Tatoeba/OPUS/Leipzig may be cleaner than shipping SUBTLEX-CH raw.

### Gaps
- **HanDeDict:** Chinese–German, historically CC BY-SA 2.0, largely unmaintained. Not checked this session. UNVERIFIED (background knowledge).
- **Wiktionary extracts:** For example kaikki.org/wiktextract. Wiktionary text is CC BY-SA 4.0 (plus GFDL historically). Not checked this session.
- **CJKlib:** cburgmer/cjklib, mostly LGPL/MIT mixed, dormant since about 2011. Not checked.
- **Jun Da character frequency and BCC corpus:** Licences not checked. Jun Da's lists are traditionally free for non-commercial research use. BCC (BLCU) is a web query interface, not a bulk download. Both UNVERIFIED.
- **TOCFL (Taiwan) vocabulary lists:** Published by SC-TOP as free downloads, about 8,000 words in bands. The licence was not checked.
- **Measure words:** No dedicated open dataset found. CC-CEDICT entries include classifiers in `CL:` notation, which is the practical source. Not verified with a citation this session.
- **Official HSK 3.0 PDF:** The official 2025 syllabus PDF/word list from CTI/CLEC could not be fetched or cited directly.

---

## 2. Characters and writing (stroke data, decomposition, radicals, handwriting recognition)

### Takeaway
Hanzi Writer (MIT code) with its Make Me a Hanzi-derived stroke data (Arphic Public License) is the de facto standard for stroke animation and quizzes, and APL permits commercial redistribution with conditions. Make Me a Hanzi's `dictionary.txt` is LGPL, and cjkvi-ids is GPLv2 or CHISE terms, so decomposition data needs care. Handwriting recognition can run offline in the browser with HanziLookupJS or its Rust/WASM port, but its licence is ambiguous.

### Cited Findings
- **Make Me a Hanzi:**
  - It provides data for "over 9000 of the most common simplified and traditional Chinese characters", split into two files because their sources have different licences. — [makemeahanzi README](https://github.com/skishore/makemeahanzi)
  - `graphics.txt` (stroke SVG paths and medians) is derived from the Arphic PL KaitiM GB and Arphic PL UKai fonts and covered by the Arphic Public License. `dictionary.txt` (decomposition, radical, etymology) is LGPL v3 or later. — [makemeahanzi COPYING](https://raw.githubusercontent.com/skishore/makemeahanzi/master/COPYING)
- **Hanzi Writer:** The code is MIT-licensed. Its data (hanzi-writer-data) is derived from Make Me a Hanzi "with some slight tweaks", and the README says it can be redistributed and modified under the Arphic Public License (ARPHICPL.TXT in the data repo). — [chanind/hanzi-writer](https://github.com/chanind/hanzi-writer)
- **cjkvi-ids:** `ids.txt` (Ideographic Description Sequences) is derived from CHISE, and "License follows their terms". All other data in the repo is GPLv2, and the extension file is said not to be limited to GPLv2. — [cjkvi/cjkvi-ids](https://github.com/cjkvi/cjkvi-ids)
- **HanziLookupJS:**
  - It is an open-source JavaScript handwriting recogniser based on Jordan Kiang's HanziLookup, with data derived from Make Me a Hanzi. A Rust + WebAssembly port exists.
  - Its licence is ambiguous: GitHub shows "other", the README points to LICENSE-APL, and another description says GPL to match the original HanziLookup.
  - Source: [ecosyste.ms entry for gugray/HanziLookupJS](https://awesome.ecosyste.ms/projects/github.com%2Fgugray%2FHanziLookupJS)
- An ES-module rewrite called `hanzilookup-js` exists on npm. Its licence was not confirmed. — [pkgstats hanzilookup-js](https://www.pkgstats.com/pkg:hanzilookup-js)

### Inferences
- **Arphic Public License:** APL is a GPL-like, font-oriented licence. Bundling stroke data with a closed app and serving it to clients is the common practice (Hanzi Writer is used commercially). Modified versions of the data must stay under APL, and the licence text should be shipped.
  - Keep stroke data as separate, unmodified JSON files served to the client, for example via the hanzi-writer-data CDN or self-hosted, with ARPHICPL.TXT included.
  - LAWYER: confirm that serving APL data from a closed app needs no source disclosure for Chapp's own code.
- **LGPL `dictionary.txt`:** Using LGPL data as a separate, replaceable data file is generally compatible with closed code. Avoid compiling it into proprietary binaries. Prefer deriving decomposition and radicals from Unihan (Unicode License v3) where possible.
- **cjkvi-ids GPLv2 and CHISE:** Treat this as higher risk for a closed commercial product. Use it only server-side for internal derivation, or replace it with Unihan `kRSUnicode` plus Make Me a Hanzi decomposition. LAWYER.
- **Handwriting:** Offline in-browser recognition (HanziLookupJS/WASM) avoids per-call costs and privacy issues, but check the licence first. For the existing writing exercises, Hanzi Writer's built-in stroke-by-stroke quiz mode already gives per-stroke grading without full recognition.

### Gaps
- **animCJK:** parsimonhi/animCJK, stroke SVGs for Chinese/Japanese/Korean. Its licence (believed Arphic PL/LGPL-style, derived from Arphic and other fonts) was not checked this session. UNVERIFIED.
- **CHISE licence terms:** Not retrieved.
- **Radical lists:** For the 214 Kangxi radicals, the Unicode Kangxi Radicals block and Unihan `kRSUnicode` are the obvious sources (Unicode licence). Not separately cited this session.
- **Cloud handwriting APIs:** Google Input Tools has an unofficial, undocumented endpoint with no public terms. Using it in a product is risky and probably against Google's terms; not verified.
- **Browser APIs:** The W3C Handwriting Recognition API (Chrome origin trial on ChromeOS in earlier years) is not broadly available. Its current status was not checked.

---

## 3. Sentences and reading (Tatoeba, Chinese Grammar Wiki, OPUS, Leipzig, graded readers)

### Takeaway
Tatoeba is the best openly licensed source of example sentences: CC BY 2.0 FR, with some sentences CC0, and weekly exports. Commercial use is allowed with attribution, but each audio clip carries its own licence. The AllSet Chinese Grammar Wiki is CC BY-NC-SA 3.0 and explicitly bars any revenue-generating (even ad-supported) site or app, so Chapp must not copy its content. Link to it at most.

### Cited Findings
- **Tatoeba licensing:**
  - Sentences are released under CC BY 2.0 FR, and "a part of our sentences are also available under CC0 1.0".
  - Audio licences are chosen by each contributor. If the licence field is empty, the audio may not be reused outside Tatoeba.
  - Source: [Tatoeba downloads](https://tatoeba.org/en/downloads)
- **Tatoeba exports:** Weekly exports refresh every Saturday at 06:30 UTC, as tab-separated files compressed as .tar.bz2. They cover sentences (id, lang, text), links (sentence_id, translation_id), sentences with audio (sentence id, audio id, username, license, attribution URL), and a detailed variant with username and dates. — [Tatoeba downloads](https://tatoeba.org/en/downloads)
- **Chinese Grammar Wiki (AllSet Learning):**
  - Content is licensed CC BY-NC-SA 3.0.
  - It may not be used for commercial purposes. The page states that "no website or app that generates any revenue at all through advertising may legally use Chinese Grammar Wiki content".
  - Permitted reuse requires a link on every page or view to "AllSet Learning Chinese Grammar Wiki" at https://resources.allsetlearning.com/chinese/grammar/.
  - Source: [Chinese Grammar Wiki: Copyrights](https://resources.allsetlearning.com/chinese/grammar/Chinese_Grammar_Wiki:Copyrights)

### Inferences
- **Tatoeba ingestion:** Import Tatoeba cmn–eng pairs from the weekly export, store the sentence ID and contributor username, and show attribution, for example "Sentence #12345 by user X, Tatoeba, CC BY 2.0 FR" with a link.
  - Prefer the CC0 subset where the attribution UI is awkward.
  - Re-sync weekly or monthly.
- **Tatoeba quality:** Quality varies, so filter by HSK coverage (all words in the learner's known or target set), sentence length, and the native-speaker flags or ratings in Tatoeba's user-skill files. This is UNVERIFIED (background knowledge) but those files exist in the export.
- **Tatoeba audio:** Import only clips whose licence field is non-empty and allows reuse. Otherwise use TTS.
- **Grammar content:** Chapp's grammar module must use original explanations. Grammar point names and structures (for example "Subj. + 把 + Obj. + Verb") are facts and not copyrightable as such, but the wiki's prose and example sentences are. Linking out to Grammar Wiki pages from each grammar point is allowed and useful. Check whether a revenue-generating site may even attribute-link without copying (it can; linking is not reuse).

### Gaps
- **OPUS corpora** (for example OpenSubtitles, UN, CCMatrix zh–en): Each sub-corpus has its own licence. OpenSubtitles-derived data has unclear copyright for commercial use. Not checked this session.
- **Leipzig Corpora Collection:** Chinese news/web sentence lists, historically CC BY (or CC BY-NC for some) with download terms. Not checked.
- **Graded readers:** No openly licensed graded-reader corpus was identified. Mandarin Companion, Du Chinese and The Chairman's Bao are commercial with no public content licence (UNVERIFIED). An AI-generated graded-reader pipeline constrained to HSK vocabulary is the likely route, but outside this research scope.
- **Licence of individual Tatoeba Mandarin sentences:** The share of the Chinese subset that is CC0 was not quantified.

---

## 4. Audio (Forvo, Wikimedia Commons, Tone Perfect, TTS pricing and caching)

### Takeaway
For syllable/tone drills, MSU's Tone Perfect has very high quality: 410 syllables × 4 tones × 6 speakers, about 9,840–9,860 files. Access is by request and the licence is unconfirmed, so contact MSU for commercial terms. Forvo's API reportedly forbids caching and caps daily requests, which makes it poorly suited.
For words and sentences, pre-generated neural TTS is cheapest and most reliable:
- Google Chirp 3 HD at about $30 per 1M characters with a 1M free tier.
- ElevenLabs Flash at about $0.05 per 1k characters ($50 per 1M), with commercial rights only on paid plans.
- Azure Neural per-character pricing with commitment tiers; exact 2026 rates not retrieved.
Caching and storage terms need checking per vendor.

### Cited Findings
- **Tone Perfect (MSU):** It covers the full catalogue of 410 Mandarin monosyllables in all four tones, recorded by six native speakers (three female, three male). The total is 9,860 audio files in one source and 9,840 in another. — [MSU College of Arts & Letters](https://cal.msu.edu/news/professor-creates-unique-teaching-and-research-tool/); [Tone Perfect site](https://tone.lib.msu.edu)
- **Tone Perfect access:** The project's usage page asks users to fill in a request form to get the dataset and provides a suggested citation. No explicit licence was found. — [Tone Perfect "Using and Citing Data"](https://tone.lib.msu.edu/cite)
- **Forvo:** Third-party summaries say:
  - API audio links are valid for two hours and caching pronunciations is not allowed.
  - Daily quotas are 500 requests (Non-Profit), 10,000 (Commercial Small Business) or 100,000 (Corporate), and each playback counts.
  - Prices are about $2/month Non-Profit (non-commercial only) and $28.95/month Commercial Small Business, which requires attribution.
  - Wikipedia lists the Non-Profit fee as $2/year, which conflicts with the monthly figure.
  - These are not Forvo's own terms.
  - Sources: [positioniseverything Forvo review](https://www.positioniseverything.net/tools/forvo/); [Wikipedia: Forvo](https://en.wikipedia.org/wiki/Forvo)
- **Google Cloud TTS:**
  - Chirp 3 HD voices cost $30 per 1M characters ($0.00003 per character) with a free tier of up to 1M characters per month. Instant custom voice costs $60 per 1M.
  - Billing counts all characters, including spaces, newlines and SSML tags except `<mark>`.
  - Gemini 2.5 Flash TTS is listed at $16 per 1M characters.
  - Sources: [Google Cloud TTS pricing](https://cloud.google.com/text-to-speech/pricing); [es-419 version](https://cloud.google.com/text-to-speech/pricing?hl=es-419)
  - The $30 figure was confirmed only from translated versions of the page. The English page did not render for the fetcher.
- **Azure Speech TTS:**
  - TTS is billed per character. Standard Neural, Neural HD, custom and personal voices are priced separately.
  - Commitment tiers exist at 80M, 400M and 2,000M characters per month.
  - The free allowance appears as 0.5M characters/month on one Azure page and 5M on another, so this is conflicting.
  - Actual dollar figures did not render in the fetched pages.
  - Source: [Azure Speech pricing](https://azure.microsoft.com/en-us/pricing/details/speech/)
- **ElevenLabs:**
  - The Flash/Turbo TTS API costs $0.05 per 1,000 characters.
  - The free tier requires attribution and carries no commercial licence. Commercial rights reportedly start on the Starter plan at about $6/month.
  - One third-party article quotes $0.04 per 1k for Flash instead.
  - Sources: [ElevenLabs API pricing](https://elevenlabs.io/pricing/api); [Puter ElevenLabs pricing breakdown (Jun 2026)](https://developer.puter.com/tutorials/elevenlabs-api-pricing/); conflicting [Activepieces](https://www.activepieces.com/blog/elevenlabs-pricing-2026-plans-credits-and-costs)

### Inferences
- **Cost scale:** Pre-generating audio is cheap. All ~11k HSK 3.0 words plus ~20k example sentences at ~15 characters each is roughly 0.3–0.5M characters. That fits inside Google's 1M/month Chirp 3 HD free tier, or costs about $15–25 on ElevenLabs Flash.
  - Generate once, store as Opus/MP3 in blob storage or a CDN keyed by text+voice hash, and serve statically.
  - Avoid live TTS calls per user.
- **Caching terms:** Google and Azure standard cloud terms are generally understood to let customers store and reuse synthesised output. ElevenLabs grants commercial rights to output on paid plans. LAWYER/terms check is still needed per vendor; this session did not retrieve the exact service-terms clauses on output ownership and caching.
- **Forvo:** No caching, per-playback quotas and attribution requirements make Forvo unsuitable as a primary audio source for a review-heavy app. Use it at most as an optional "hear a native speaker" deep link.
- **Tone Perfect:** Ideal for tone-pair and tone-perception drills. Request it via the form and ask explicitly about commercial use. If refused, record or synthesize 1,640 syllable+tone clips, or use Wikimedia Commons recordings (see Gaps).
- **Neutral tone and sandhi:** TTS voices handle 一/不 sandhi and third-tone sandhi in connected speech, but single-syllable TTS for drills can sound unnatural. Real recordings such as Tone Perfect are better for isolated syllables.

### Gaps
- Exact 2026 Azure Neural price per 1M characters. It was historically $15/1M for neural (UNVERIFIED), but the 2026 page did not render.
- Vendor terms clauses on storing and caching TTS output (Google Cloud Service Specific Terms, Microsoft Product Terms, ElevenLabs ToS) were not retrieved.
- **Wikimedia Commons Mandarin pronunciation recordings:** For example the "Zh-*.ogg" files and Lingua Libre recordings, typically CC BY-SA or CC0 per file. Not checked this session.
- Forvo's official API terms page could not be cited directly.
- The Tone Perfect licence is unknown. Its download page and the request form's terms should be checked.

---

## 5. Text processing libraries (segmentation, pinyin, traditional/simplified, tone sandhi)

### Takeaway
On the frontend, pinyin-pro (MIT, self-reported ~99.8% accuracy, polyphone support) is the clear choice for pinyin annotation. On .NET, jieba.NET (on NuGet; latest seen 0.42.2) handles segmentation, and OpenCCNET (an unofficial C# OpenCC port that depends on jieba.NET) handles simplified/traditional conversion. Confirm both licences on GitHub; upstream jieba is MIT and OpenCC is Apache-2.0 (UNVERIFIED).

### Cited Findings
- **pinyin-pro:**
  - It is MIT-licensed and has about 49k weekly downloads. — [Snyk advisor: pinyin-pro](https://snyk.io/advisor/npm-package/pinyin-pro)
  - The README claims 99.846% accuracy, higher than `pinyin` and `@napi-rs/pinyin`, using benchmark scripts in the repo. It supports multiple readings for polyphones, a `customPinyin` override for polyphones from v3.19.0, and an optional `@pinyin-pro/data` package for extended coverage. — [pinyin-pro README (unpkg)](https://unpkg.com/pinyin-pro@3.27.0/README.md)
  - The accuracy claim is self-reported, with no independent audit found.
- **OpenCCNET:** It targets .NET Standard 2.0 and describes itself as an unofficial C# version of OpenCC. It uses BYVoid/OpenCC dictionaries and anderscui/jieba.NET for segmentation, with a dependency on jieba.NET ≥ 0.42.2. — [NuGet OpenCCNET](https://www.nuget.org/packages/OpenCCNET/)
- A Gitee mirror of opencc-net lists Apache-2.0, but it is a mirror and unverified. — [Gitee cosineg/opencc-net](https://gitee.com/cosineg/opencc-net)
- jieba.NET is on NuGet; the latest version seen was 0.42.2. — [NuGet jieba.NET](https://www.nuget.org/packages/jieba.NET)

### Inferences
- **Architecture:** Do segmentation and pinyin at content-ingest time on the backend, and store word boundaries and pinyin per sentence in the DB. Keep pinyin-pro on the client only for user-entered or free text, such as the free workspace.
  - This avoids shipping large dictionaries to the browser.
  - It also lets editors fix polyphone errors once in the data.
- **Tone sandhi:**
  - Store underlying (citation) tones in data, which is the norm in dictionaries.
  - Optionally render surface tones for 一, 不 and 3-3 sequences with a small rule layer.
  - pinyin-pro has `toneSandhi` handling for 一/不 in recent versions (UNVERIFIED, background knowledge). Confirm in the docs before relying on it.
- **Supply-chain hygiene:** pinyin-pro is pre-1.0 per Socket.dev, so pin exact versions and review updates, given 2025–2026 npm supply-chain incidents.

### Gaps
- jieba.NET licence: upstream jieba is MIT. Not confirmed this session for anderscui/jieba.NET.
- **pkuseg** (Python, MIT, higher accuracy on some domains) and **HanLP** (Apache-2.0; HanLP 2.x is Python/REST with a paid cloud API): not checked this session. Running either requires a Python sidecar or a REST call from .NET.
- **NPinyin (.NET):** Old, unmaintained, poor polyphone handling. **pypinyin** (MIT, Python) was not checked. A .NET-native pinyin option of pinyin-pro quality was not found, so using CC-CEDICT readings plus segmentation is the practical .NET path. This is an inference.
- OpenCC upstream licence (Apache-2.0 per background knowledge) was not cited this session.

---

## 6. Platform services (auth, email, push, payments, export/import with Anki/Pleco)

### Takeaway
Payments: Lemon Squeezy is being shut down. Sign-ups closed 16 Nov 2026 and processing stops 31 Mar 2027, so do not adopt it. For EU-VAT-handling merchant-of-record, the options are Paddle (5% + 50¢) or Stripe Managed Payments (Stripe's MoR via its Lemon Squeezy affiliate, 3.5% plus Stripe processing). Anki interop is feasible via the documented .apkg ZIP+SQLite format, with mature Python/JS/Go libraries but no C# library found. Pleco interop is a simple tab-separated text format.

### Cited Findings
- **Lemon Squeezy shutdown:**
  - New store sign-ups closed on 16 November 2026, and payments and subscription renewals stop on 31 March 2027.
  - Stripe migration tooling opens on 2 December 2026, and migrations can take up to 8 weeks.
  - Sources: [Lemon Squeezy 2026 update](https://www.lemonsqueezy.com/blog/2026-update); [Checkout Page summary](https://checkoutpage.com/blog/lemon-squeezy-shutting-down); [ecorpit summary](https://ecorpit.com/lemon-squeezy-shutting-down-stripe-managed-payments-migration-2027/)
  - Most detail comes from competitor blogs. The official blog URL was found but not fetched.
- **Stripe Managed Payments:**
  - Stripe's terms say it is provided by Stripe's affiliate Lemon Squeezy LLC, acting as merchant of record. — [Stripe Managed Payments terms (preview)](https://stripe.com/nz/legal/managed-payments)
  - Third parties report a standard fee of 3.5% plus normal Stripe processing, a promotional 1.5% for migrating Lemon Squeezy merchants until 1 Dec 2027, availability in 37 countries, and no storefront, file delivery, licence keys or affiliates. — [devtoolpicks](https://devtoolpicks.com/blog/lemon-squeezy-to-stripe-managed-payments-what-you-lose); [ecorpit](https://ecorpit.com/lemon-squeezy-shutting-down-stripe-managed-payments-migration-2027/)
- **Paddle:** It charges 5% + 50¢ per transaction as merchant of record, covering tax/VAT collection and filing, fraud, chargebacks and buyer support, with no monthly fee. Critics note FX spreads (about 1%) and custom pricing for products under $10. — [Paddle pricing](https://www.paddle.com/pricing); [Dodo Payments critique](https://dodopayments.com/blogs/paddle-fees-explained)
- **Anki .apkg format:**
  - An .apkg is a ZIP containing an SQLite collection: `collection.anki2` (legacy), `collection.anki21`, or `collection.anki21b` (latest). — [anki-apkg-parser](https://github.com/74Genesis/anki-apkg-parser)
  - Importing an .apkg adds to the user's collection rather than overwriting it. — [Anki manual: exporting](https://docs.ankiweb.net/manual/exporting)
- **Anki libraries:**
  - genanki (Python) is the reference generator. It is described as unmaintained for a few years, and genanki2 has been proposed as a successor. — [genanki](https://github.com/kerrickstaley/genanki); [genanki2 forum thread](https://forums.ankiweb.net/t/genanki2-a-spiritual-successor-to-genanki/74487)
  - ankipack (JS/TS) claims support for the newest V18 schema. — [ankipack](https://github.com/ImGajeed76/ankipack)
  - No C# library was found.
- **Pleco import format:** One card per line, tab-separated `headword<TAB>pinyin<TAB>definition`. Categories go on lines prefixed `//`. A "Fill in missing fields" import option completes cards from Pleco's dictionaries. — [Pleco forums: flashcard import format](https://plecoforums.com/threads/flashcard-import-format.508); [Pleco manual: flashcards](https://pleco.com/ipmanual/flash.html)

### Inferences
- **Payments:** If Chapp sells to EU/EEA consumers, a merchant of record removes the VAT OSS registration and filing burden.
  - Paddle is the more mature, feature-complete MoR.
  - Stripe Managed Payments fits if Chapp wants to stay in the Stripe ecosystem; check country eligibility.
  - Plain Stripe Billing (lower fees, about 1.5–2.9% + fixed) requires Chapp itself to handle VAT/OSS. Stripe Tax can calculate it, but registration and filing remain Chapp's.
- **Anki export:** Generating .apkg from .NET is feasible by writing SQLite (Microsoft.Data.Sqlite) using the legacy `collection.anki2` schema, which current Anki still imports, and zipping it.
  - Alternatively, export Anki-friendly CSV/TSV with a note-type hint; Anki's text importer supports it. This is lower effort and robust.
  - Import of .apkg should parse the notes table (fields separated by 0x1f) and map fields heuristically, because deck structures vary.
- **Pleco export:** Trivial to implement, and very valuable for the many learners who use Pleco as their dictionary.
- **Other services:** Passkeys, Web Push and email are commodity choices with low lock-in. See Gaps.

### Gaps
Not researched this session (no citations collected); background-knowledge suggestions, UNVERIFIED:
- **Auth:**
  - ASP.NET Core Identity supports external providers (Google, Apple, Microsoft), and .NET 10 adds built-in passkey (WebAuthn) support in Identity. Verify the release notes.
  - Alternatively, use a hosted provider (Auth0/Okta, Clerk, Microsoft Entra External ID, Supabase Auth).
  - Apple Sign-in requires a paid Apple Developer account.
- **Transactional email:**
  - Amazon SES (cheapest, about $0.10 per 1,000 emails historically).
  - Postmark (best deliverability reputation, paid from about $15/month).
  - Resend (developer-friendly, free tier of about 3,000/month historically).
  - Prices are unverified for 2026.
- **Web Push:**
  - Standard Web Push with VAPID works in Chrome, Edge and Firefox, and on iOS Safari 16.4+ only for web apps added to the Home Screen.
  - Self-hosting with the `WebPush` NuGet package is free. OneSignal adds a dashboard and segmentation and has a free tier.
- **Calendar reminders:** Generating .ics files or per-user ICS feed URLs for review sessions is a simple option. Not researched.
- **Exact current Stripe Managed Payments and Paddle fees:** Should be confirmed on the official pricing pages. The 3.5% figure is from third parties.

---

## 7. Public APIs from the Chinese-learning ecosystem (Skritter, Du Chinese, LingQ, Pleco, Anki)

### Takeaway
None of these offers a clear, published third-party integration programme suitable for a competing app.
- Skritter has only a legacy API accessed via per-user integration tokens while "a new version is being built", with no published developer terms.
- Pleco and Anki integration is best done through their file import/export formats, not APIs.
- Du Chinese and LingQ API status was not confirmed.

### Cited Findings
- **Skritter:**
  - Its help docs say integration tokens can be used "to access our legacy API while a new version is being built". Tokens require an active Skritter account and are generated in account settings → Integrations. — [Skritter docs: API access using integration tokens](https://docs.skritter.com/article/299-api-access-integration-tokens)
  - The legacy API docs say to e-mail team@skritter.com to create a "client" account. — [Skritter API v0 docs](https://www.skritter.com/api/v0/docs/usage)
  - No public developer terms were found.
- AnkiWeb has no public sync API in the sources found. Interop is via .apkg/text files (see section 6). — [Anki manual: exporting](https://docs.ankiweb.net/manual/exporting)

### Inferences
- **Skritter:** A "bring your Skritter progress" import could use a user-supplied integration token, but without published terms and with a legacy API, this is fragile. Ask Skritter in writing before building it.
- **Practical interop:**
  - Pleco: tab-separated import/export.
  - Anki: .apkg/CSV import/export.
  - A generic CSV of "known words" so users can seed Chapp's known-vocabulary model from another app. This is lower risk and covers most users.

### Gaps
- **LingQ:** Has historically had a REST API (v2/v3) with per-user tokens. Current terms not checked.
- **Du Chinese:** No known public API (UNVERIFIED).
- **HelloChinese, Hack Chinese, The Chairman's Bao:** No public APIs known (UNVERIFIED).
- Pleco has no public API; it uses file import/export and URL schemes (`plecoapi://`) for lookups (UNVERIFIED, background knowledge). A "open this word in Pleco" deep link could be handy.

---

## 8. Recommended shortlist (synthesis)

### Takeaway
A licence-safe core stack for a possibly commercial Chapp:

| Need | Source | Licence |
|---|---|---|
| Dictionary | CC-CEDICT, kept as a separate attributed data layer | CC BY-SA 4.0 |
| Character metadata | Unihan | Unicode v3 |
| Stroke data | Hanzi Writer + hanzi-writer-data | MIT + APL |
| HSK 3.0 tagging | ivankra/hsk30 | MIT packaging |
| Example sentences | Tatoeba | CC BY 2.0 FR / CC0, attribution per sentence |
| Audio | Pre-generated Google Chirp 3 HD (or Azure/ElevenLabs) cached in blob storage; Tone Perfect for syllable drills if MSU grants commercial permission | — |
| Text processing | pinyin-pro (frontend); jieba.NET + OpenCCNET (backend) | — |
| Interop | Pleco TSV + Anki CSV/.apkg export | — |
| Payments, if monetised | Paddle or Stripe Managed Payments (not Lemon Squeezy) | — |

Avoid: Chinese Grammar Wiki content (NC), Forvo as a primary audio source (no caching), SUBTLEX-CH redistribution without permission, GPL cjkvi-ids in shipped artefacts.

### Cited Findings
- **CC-CEDICT:** CC BY-SA 4.0, 125.5k entries, updated 2026-12-02. — [MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict)
- **Hanzi Writer:** MIT code with APL data. — [hanzi-writer](https://github.com/chanind/hanzi-writer)
- **Make Me a Hanzi:** APL for graphics, LGPL for dictionary.txt. — [makemeahanzi COPYING](https://raw.githubusercontent.com/skishore/makemeahanzi/master/COPYING)
- **ivankra/hsk30:** MIT, 11,092 terms. — [ivankra/hsk30](https://github.com/ivankra/hsk30)
- **Tatoeba:** CC BY 2.0 FR plus a CC0 subset, weekly exports. — [Tatoeba downloads](https://tatoeba.org/en/downloads)
- **Grammar Wiki:** BY-NC-SA, no revenue-generating use. — [AllSet Copyrights](https://resources.allsetlearning.com/chinese/grammar/Chinese_Grammar_Wiki:Copyrights)
- **Google Chirp 3 HD:** $30/1M characters, 1M free. — [Google TTS pricing](https://cloud.google.com/text-to-speech/pricing)
- **Lemon Squeezy:** Shutdown on 31 Mar 2027. — [Checkout Page](https://checkoutpage.com/blog/lemon-squeezy-shutting-down)

### Inferences
- **Priority order:**
  1. CC-CEDICT + Unihan + HSK 3.0 tagging (also keep HSK 2.0 tags during the transition).
  2. Tatoeba sentence import with an attribution UI.
  3. Pre-generated TTS cache.
  4. Hanzi Writer stroke data, likely already in use.
  5. Pleco/Anki export.
  6. Tone Perfect request.
  7. Payments only when monetisation is decided.
- **Attribution page:** Add an "Attributions / Data sources" page listing CC-CEDICT (CC BY-SA 4.0), Tatoeba (CC BY 2.0 FR) with per-sentence credit, Arphic PL, Unicode, LGPL notices and HSK list sources. This is cheap and satisfies most attribution obligations.
- **Licence registry:** Keep a licence registry (source, version/date, licence, obligations) in the repo so a lawyer can review the whole stack in one pass before commercial launch.

### Gaps
- No lawyer-level analysis of CC BY-SA "adaptation" scope for databases mixing CEDICT and proprietary fields. This is the single most important LAWYER item.
- The Tone Perfect commercial licence, the jieba.NET and OpenCCNET licences, and the drkameleon and krmanik HSK repo licences remain to be confirmed from their LICENSE files.
