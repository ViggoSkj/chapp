# Features and Learning Design for a Modern Mandarin Learning App (input to the Chapp overhaul)

Research date: 2026-12-03. Research budget was limited (~18 tool calls), so app coverage leans on review roundups, several of which are vendor-written (flagged below). Primary sources were used where possible: the FSRS benchmark, Duolingo's blog and its ACL paper, arXiv/peer-reviewed papers, and government HSK notices. Claims from model background knowledge that were not checked this session are marked **[unverified]** and kept out of Cited Findings.

---

## 1. What do the leading Mandarin apps offer, and what do users praise or complain about?

### Takeaway
No single app covers the whole job, so serious learners stack tools. The usual stack is a structured beginner course (HelloChinese/SuperChinese/Duolingo), a dictionary (Pleco), a graded reader (Du Chinese/Chairman's Bao), and a dedicated SRS or writing trainer (Hack Chinese/Skritter/Anki). The recurring complaints are:
- Beginner apps thin out past HSK 3–4.
- Pronunciation feedback is shallow.
- SRS is weak inside course apps.
- Readers have no SRS.
- Interfaces look dated (Pleco, Anki).

Chapp already combines many of these modes in one place, and that combination is a real differentiator if it is executed well.

### Cited Findings
- Roundups consistently recommend combining apps rather than picking one: a structured lesson app plus Pleco, adding Skritter if handwriting matters. One says the smartest move is "a small stack rather than one download". — [LingQ blog roundup](https://www.lingq.com/blog/best-app-to-learn-chinese/); [Clozemaster "Duolingo alternatives for Chinese"](https://www.clozemaster.com/blog/?p=7792)
- **HelloChinese:** HSK-aligned course, tone games, and speech recognition that flags mispronunciation. Weaknesses: advanced content thins out, upper lessons are paywalled, and feedback is "approximate, not phoneme-level". — [Prep Edu, updated 29/10/2026 (vendor-written; promotes its own product)](https://prepedu.com/en/blog/chinese-learning-apps)
- A second vendor-written roundup gives HelloChinese "Limited to HSK 1-4, weak spaced repetition, gamification that can slow progress", priced at about $12–15/month. — [HSK Lord, Feb 2026 (author's own app ranked #1)](https://hsklord.com/blog/best-hsk-apps-2026)
- **Pleco:** authoritative dictionary with a reader, clipboard lookup, and OCR/flashcards as paid add-ons ($10–30 one-time). Users criticize the dated look and the basic flashcard SRS. — [Prep Edu](https://prepedu.com/en/blog/chinese-learning-apps); [HSK Lord](https://hsklord.com/blog/best-hsk-apps-2026)
- On Reddit, users praise Pleco's handwriting recognition as "the best handwriting recognition of any app I've used". — [r/ChineseLanguage thread, Jul 2025 (via libreddit mirror)](https://libreddit.app.runonflux.io/r/ChineseLanguage/comments/1lvsw6k/why_do_so_many_people_say_pleco_is_amazing)
- **Du Chinese:** graded stories with native audio, tap-for-pinyin/translation, and integration with Pleco, Hack Chinese and Skritter. Weaknesses: "no spaced repetition", smaller library, best content paywalled. About $10–12/month. — [Du Chinese App Store listing](https://apps.apple.com/us/app/du-chinese-read-learn-chinese/id1052961520?ls=1); [HSK Lord](https://hsklord.com/blog/best-hsk-apps-2026); [Prep Edu](https://prepedu.com/en/blog/chinese-learning-apps)
- **The Chairman's Bao:** HSK-graded news with lookups. Less beginner-friendly; subscription. — [Prep Edu](https://prepedu.com/en/blog/chinese-learning-apps)
- **Skritter:** stroke-order handwriting drills with SRS, plus HSK and textbook decks. Seen as narrow and "expensive for one skill" at about $14.99/month or $99.99/year. — [HSK Lord](https://hsklord.com/blog/best-hsk-apps-2026); [Prep Edu](https://prepedu.com/en/blog/chinese-learning-apps)
- **Hack Chinese:** "customisable spaced repetition system for Chinese characters and vocabulary that syncs with other apps". Sentence-based vocab, HSK 1–6 lists, native audio. Criticized for no free tier and a less polished mobile experience. About $12–18/month depending on source. — [LingQ](https://www.lingq.com/blog/best-app-to-learn-chinese/); [HSK Lord](https://hsklord.com/blog/best-hsk-apps-2026); [Clozemaster 2026 guide (search snippet)](https://www.clozemaster.com/blog/?p=7167)
- **Duolingo Chinese:** free and good for habit, but "shallow tone and pronunciation feedback (no real speech scoring); thin character system". — [Prep Edu](https://prepedu.com/en/blog/chinese-learning-apps)
- **SuperChinese:** adaptive AI lessons with speech scoring; subscription. — [Prep Edu](https://prepedu.com/en/blog/chinese-learning-apps)
- **Anki:** free (iOS $24.99), highly customizable, steep learning curve, "no built-in HSK structure ... no HSK-level progress tracking". — [HSK Lord](https://hsklord.com/blog/best-hsk-apps-2026)
- **HSK Lord** (vendor) advertises a placement test, a "study calculator", and HSK 3.0 word lists. Its free plan allows 10 new cards/day with unlimited reviews. This is a common freemium pattern: cap new items, never cap reviews. — [HSK Lord](https://hsklord.com/blog/best-hsk-apps-2026)

### Inferences
- The features learners most often say they are missing are:
  1. a good SRS tied to what you read;
  2. content and progress past HSK 4;
  3. trustworthy tone/pronunciation feedback;
  4. measurable HSK-level progress.

  Chapp's mix of reading, listening, writing, grammar and review plus a planned skill-track XP system can address 1 and 4 directly.
- Reader-to-SRS integration (tap a word in a story, add it to reviews) is the glue users build manually today with Du Chinese plus Pleco plus Hack Chinese. Building it natively is high-value.
- "Cap new cards, never cap reviews" is a learning-friendly pattern worth copying in spirit, even without a paywall. Limit new-item intake per day so the review load stays sustainable.

### Gaps
- No primary product pages or changelogs were successfully read for Hack Chinese (homepage returned only a tagline), Mandarin Blueprint, Migaku, LingQ, or SuperChinese. From background knowledge **[unverified]**: Mandarin Blueprint uses a mnemonic "movie" method built around components, Migaku is a browser-extension sentence-mining tool for Netflix/YouTube, and LingQ is an import-anything reader with known/unknown word tracking.
- The Reddit sentiment sample is thin: only two r/ChineseLanguage threads were surfaced via mirrors. There is no quantitative app-store review analysis.
- Pricing is inconsistent across sources and region-dependent.

---

## 2. Spaced repetition: state of the art, scheduling, implementations, per-skill cards

### Takeaway
FSRS (Free Spaced Repetition Scheduler) is the de facto open standard and clearly beats SM-2 in large-scale benchmarks. FSRS-6 is the version implemented by the official TypeScript library. Reports of an FSRS-7 exist but are not consistent. A mature official TS port (`ts-fsrs`) exists. The C# ports are community-maintained, so pick carefully.

### Cited Findings
- **Benchmark size:** the open-spaced-repetition benchmark uses 9,999 Anki collections and 349,923,850 reviews, out of a dataset of about 727M reviews from 10k users. — [Expertium, Benchmark of SRS Algorithms](https://expertium.github.io/Benchmark.html)
- **FSRS-6 vs SM-2:** FSRS-6 has lower log loss than Anki SM-2 in **99.6%** of collections. — [Expertium Benchmark](https://expertium.github.io/Benchmark.html)
- **FSRS-6 vs FSRS-5:** FSRS-6 beats FSRS-5 in 88.2% of collections.
- **Optimized vs default:** FSRS-6 with per-user optimized parameters beats its default parameters in 84.3% of collections. Personalization helps, but defaults are already strong.
- Even with default parameters, FSRS beats SM-2 for about 99.5% of users. — [secondary summary via search](https://www.mindomax.com/fsrs-vs-sm2-spaced-repetition-algorithm) (secondary)
- **Same-day reviews:** same-day reviews are excluded from evaluation. FSRS-5 first used them in training, and FSRS-6 adds a parameter for them.
- **No short-term memory model:** the page states "FSRS doesn't have a short-term memory model". Neural models (RWKV) outperform FSRS "by a very big margin" but are heavier. — [Expertium Benchmark](https://expertium.github.io/Benchmark.html)
- **Version status is inconsistent across sources:**
  - The Expertium page calls FSRS-6 "the newest version" but also says "FSRS-7 is the final version". — [Expertium](https://expertium.github.io/Benchmark.html)
  - A 2026 arXiv paper describes FSRS-7 as adding short-term stability as a third state variable with 34 weights. — [arXiv 2610.10548 (search snippet)](https://arxiv.org/pdf/2610.10548)
  - Another source gives FSRS-6 as 21 trainable parameters. — [search snippet](https://forums.ankiweb.net/t/fsrs-5-vs-6-is-there-any-statictical-data-that-proofs-that-the-new-version-of-fsrs-6-is-better-than-previous-ones/59748)
- **HLR AUC:** the benchmark measures Half-Life Regression (Duolingo's model) at AUC 0.6333; Duolingo's own paper reported 0.54. — [Expertium](https://expertium.github.io/Benchmark.html)
- **Duolingo HLR (Settles & Meeder, ACL 2016):** estimates a per-word memory "half-life" from 13M learning traces. Duolingo reports HLR's error "nearly half that of the Leitner system" and a 12% gain in daily engagement in a live test. The 12% figure comes from a secondary abstract copy. — [ACL paper P16-1174](https://preview.aclanthology.org/fix_video/P16-1174.pdf); [Duolingo blog "How we learn how you learn"](https://blog.duolingo.com/how-we-learn-how-you-learn)
- **HLR follow-up:** a 2026 mixed-effects revisit of HLR exists. — [Ilídio et al., PMLR v339](https://proceedings.mlr.press/v339/ilidio26a.html)
- **ts-fsrs:** the official open-spaced-repetition TypeScript package targets FSRS-6, is MIT-licensed, and supports ESM/CJS/UMD (v5.4.1). — [ts-fsrs README](https://cdn.jsdelivr.net/npm/ts-fsrs@5.4.1/README.md); [ts-fsrs docs](https://open-spaced-repetition.github.io/ts-fsrs)
- **.NET:** there is no official open-spaced-repetition .NET library. Community ports:
  - **FsrsSharp 5.1.3:** port of py-fsrs 5.1.3 aiming for API/data-model compatibility with the Python library. — [NuGet FsrsSharp](https://www.nuget.org/packages/FsrsSharp)
  - **FSRS.Core 1.0.7:** includes dependency-injection support. — [NuGet FSRS.Core](https://www.nuget.org/packages/FSRS.Core)
  - **Fsrs.Sharp 1.0.0.** — [NuGet Fsrs.Sharp](https://www.nuget.org/packages/fsrs.sharp)
- **Ecosystem index:** maintained at [awesome-fsrs](https://github.com/open-spaced-repetition/awesome-fsrs).

### Inferences
- **Scheduler choice for Chapp:** use FSRS-6 with default parameters first, then add per-user parameter optimization once a user has enough reviews. The 84.3% figure shows optimization helps, but it is not required on day one.
- **Where to run scheduling:** the .NET backend should be the source of truth. FsrsSharp's py-fsrs compatibility makes its behaviour easy to cross-check against the Python reference. Optionally mirror with ts-fsrs on the client for offline or optimistic scheduling. Keep a raw review log (card, timestamp, rating, skill, response time) so the scheduler can be swapped or re-optimized later.
- **Per-skill scheduling:** schedule each skill as its own card, e.g. hanzi→meaning (Reading), audio→meaning (Listening), meaning→hanzi or handwriting (Writing), tone/pinyin production. These memories decay differently, and FSRS models each card independently. This maps neatly onto Chapp's five XP tracks; "Revisit" would be the review queue across tracks. Sibling cards of the same word should be buried or spread across days to avoid cueing each other (an Anki convention **[unverified]** this session).
- **Grading:** FSRS uses four ratings (Again/Hard/Good/Easy). For auto-graded exercises (multiple choice, typing, tone selection), derive the rating from correctness and response time instead of asking the user to self-rate. Chapp's "why-missed" chips could feed a separate error-type model rather than the rating.
- **Learner-facing settings:** expose a "desired retention" setting (e.g. 0.85–0.95), not raw intervals. Use the retrievability FSRS predicts to drive forecasts and "known word" counts (see Q5).

### Gaps
- Exact log-loss/RMSE values for FSRS-6 vs SM-2 were rendered as images and not extracted.
- It was not verified which C# port is actively maintained or exactly which FSRS version (5 vs 6) each implements. Check the GitHub repos before adopting one.
- FSRS-7 status, and whether ts-fsrs or the ports support it, is unclear as of Dec 2026.
- No research found specifically on per-skill (reading/listening/writing) card separation for Chinese. The recommendation above is an inference.

---

## 3. Mandarin-specific mechanics

Covers tones, components/radicals, stroke order and handwriting, graded readers, HSK 3.0, pinyin fading and measure words.

### Takeaway
The best-supported Mandarin-specific investments are:
- tone perception training with multiple speakers and two-syllable tone pairs;
- explicit component/radical knowledge (useful for most learners, though visual extras can add load);
- graded reading with tap-lookup, tied to SRS;
- alignment to the new HSK 3.0 nine-level syllabus, published Nov 2025, with regular tests reportedly from Dec 2026.

Handwriting is valued but contested. Make it optional and recognition-first.

### Cited Findings
**Tones**
- High-variability phonetic training (HVPT), i.e. many talkers and contexts, is widely used for Mandarin tones and supported by a 2025 meta-analysis of HVPT (Uchihara et al.). Talker variability "appears to facilitate L2 tone-word learning". — [Li et al., Cambridge (search snippet)](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/95B22C2242C743CD28119C06D28521F7)
- The evidence is mixed. Dong et al. (2019) found a low-variability advantage on trained items and "no evidence for a benefit of high variability" on generalization tests. Learner aptitude moderates the effect. — [Dong et al. 2019, PMC6690337](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6690337/)
- Sadakata & McQueen (2014) trained Dutch listeners on tone combinations in pseudowords. HVPT effectiveness depends on aptitude and on the categories being learned. — [Frontiers in Psychology 5:1318](https://pure.uva.nl/ws/files/25836804/fpsyg_05_01318.pdf)
- Disyllabic (tone-pair) HVPT had "not been systematically investigated" before a Kansas thesis. — [KU ScholarWorks thesis](https://kuscholarworks.ku.edu/server/api/core/bitstreams/549a93fe-9be2-4851-8176-be57f3b78071/content)

**Characters and components**
- About 97% of Chinese characters are described as semantic–phonetic compounds. Beginners tend to memorize whole shapes as pictures, which component instruction tries to fix. — [Frontiers / PMC sources via search](https://pmc.ncbi.nlm.nih.gov/articles/PMC9403612)
- A 3-week radical course improved learners' phonetic-radical awareness, semantic-radical awareness and orthographic knowledge compared with a control group. — [NUS e-FLT journal](https://e-flt.nus.edu.sg/v15n22018/he.pdf)
- Counter-evidence: Hou & Jiang (2022) found that radical markings and stroke-order animations can interfere with L2 character learning, possibly through extra cognitive load. — [Frontiers in Psychology 2022.783613](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2022.783613/epub)

**Handwriting**
- Opinion is split. One guide argues most Chinese people type via pinyin and handwriting is less necessary. A forum thread questions whether writing 2,500+ characters was worth it. A middle ground: hand-write the most important characters and type rarer ones. — [GoEast Mandarin](https://goeastmandarin.com/chinese-handwriting/); [Chinese-forums thread](https://chinese-forums.com/forums/topic/51220-is-there-a-word-for-people-like-me-who-learn-characters-but-not-handwriting)
- A vendor roundup calls handwriting's relevance "declining". — [HSK Lord](https://hsklord.com/blog/best-hsk-apps-2026)
- Skritter remains the go-to tool for those who want stroke-order recall. — [StudyCLI "What is Skritter"](https://studycli.org/what-is-skritter)

**HSK 3.0**
- Nine levels: 1–3 elementary, 4–6 intermediate, 7–9 advanced. The syllabus was released 15 Nov 2025 and a trial exam held 31 Jan 2026. — [Wikipedia: HSK](https://en.wikipedia.org/wiki/Hanyu_Shuiping_Kaoshi)
- The pilot covered levels 1–6, with registration from Dec 2025 to Jan 2026. — [Beijing municipal gov't notice, Dec 2025](https://english.beijing.gov.cn/studyinginbeijing/news/202512/t20251222_4355931.html); [Shanghai gov't](https://english.shanghai.gov.cn/en-Editor'sPick-StudyinShanghai/20251222/0c7bcb2e14d641089ee3f1cce6005a7b.html)
- **Launch date conflict:** Wikipedia cites July 2026 for full implementation. StudyCLI (updated 1 Nov 2026) reports CTI set **13 Dec 2026** as the global launch of regular tests. — [StudyCLI "The new HSK"](https://studycli.org/hsk/the-new-hsk); [HSK Lord "HSK 3.0 changes 2026"](https://hsklord.com/blog/hsk-3-0-changes-2026)
- **Vocabulary counts (cumulative), per StudyCLI's 2026 list:**

  | Level | Words |
  |---|---|
  | HSK 1 | 300 |
  | HSK 2 | 500 |
  | HSK 3 | 1,000 |
  | HSK 4 | 2,000 |
  | HSK 5 | 3,600 |
  | HSK 6 | 5,400 |
  | HSK 7–9 | 11,000 |

  The same source notes that many references still use the 2021 standard word list, which differs. — [StudyCLI vocabulary tool (Thai)](https://studycli.org/th/chinese-tools/hsk-vocabulary/)
- That's Mandarin says the HSK 1–6 vocabulary was revised again in 2026 while keeping nine levels. This was not confirmed against a CTI document. — [That's Mandarin](https://www.thatsmandarin.com/hsk/hsk-3-0-2026-update-what-chinese-learners-need-to-know/)

**Graded reading**
- Du Chinese and The Chairman's Bao are the standard graded-reading apps. Du Chinese is "most consistently recommended" for intermediate learners. — [LingQ](https://www.lingq.com/blog/best-app-to-learn-chinese/); [Prep Edu](https://prepedu.com/en/blog/chinese-learning-apps)

### Inferences
- **Tone module:**
  - Train perception with several voices (male, female, different ages; TTS voices can supplement recordings).
  - Make tone pairs (two-syllable words, the 20 tone-pair combinations including neutral tone) the core unit rather than isolated syllables.
  - Include third-tone sandhi and 一/不 sandhi explicitly.
  - Grade tones as a separate card type in the Listening/Writing tracks.
  - Because the evidence is mixed, adapt: if a learner plateaus with high variability, narrow to fewer voices first, then widen.
- **Components:** offer character decomposition (components with meaning and sound hints) as an on-demand "explain this character" panel, not always-on overlays. That respects the Hou & Jiang interference finding. Phonetic-component hints ("sounds like 青 qīng") are a cheap, high-value addition.
- **Handwriting:**
  - Make recognition (reading) the default, with handwriting as an opt-in Writing-track card for a learner-chosen subset (e.g. HSK 1–3 characters or starred words).
  - Use stroke-order data from open datasets such as Make Me a Hanzi / Hanzi Writer, which are open-source **[unverified this session]**.
  - Offer "type pinyin and pick the character" as a lighter production alternative that mirrors how natives write.
- **HSK alignment:**
  - Tag every word with its HSK 3.0 level (and the 2.0 level for legacy users).
  - Version the word lists, since the vocabulary has reportedly been revised more than once.
  - Show progress as "% of HSK n vocabulary known" using FSRS retrievability.
- **Pinyin fading:** Chapp already has optional pinyin. Make it adaptive: hide pinyin automatically for words whose reading card is mature, and show it for new or weak words. This keeps comprehension without the pinyin becoming a crutch.
- **Sentence mining:** let users add any word or sentence from a reader, grammar or listening exercise into the SRS, with its source sentence as context. Sentence-context cards are Hack Chinese's selling point.
- **Measure words:** teach them as collocations (个/本/张 + noun) via cloze cards in the Grammar track. This is a natural fit for Chapp's existing choice-option exercises.

### Gaps
- No pooled effect size was found for HVPT on Mandarin tones; the Uchihara 2025 meta-analysis was not read directly.
- No research was found on pinyin fading specifically. The recommendation is an inference.
- No research was found on tone-pair drills versus single-syllable drills in apps.
- No comparative evidence was found on whether handwriting practice improves character recognition in app settings; one forum claims it aids retention, which is anecdotal.
- No official CTI/Chinese Testing International document was read directly for the HSK 3.0 word counts or launch date.

---

## 4. Gamification that rewards genuine recall: evidence on XP, streaks, leagues, daily goals, streak freezes, why-missed reflection

### Takeaway
The evidence that streaks and gamification improve habit and engagement is solid, though mostly from the companies themselves. The evidence that they improve proficiency is thin. Peer-reviewed qualitative work documents "gamification misuse", where competitive and volume-based elements (leaderboards/points) pull learners away from learning. Design XP to reward successful recall of due or difficult material, not raw activity.

### Cited Findings
- **Duolingo streak stats (Jan 2022, company blog, correlational/A-B):**
  - Learners who reach a 7-day streak are **3.6×** more likely to complete their course.
  - A streak-milestone animation raised 7-day retention of new learners by **+1.7%**.
  - Allowing up to two equipped Streak Freezes raised daily active learners by **+0.38%**.
  - Motivation from extending a streak varies hugely with streak length: 2→3 days is a 50% increase, 200→201 only 0.5%.
  - Streak Freeze is grounded in a UPenn/UCLA study finding that some "slack" motivates more than rigid rules. Longer streaks lean on loss aversion.

  — [Duolingo blog, "How Duolingo streak builds habit" (2022, older info)](https://blog.duolingo.com/how-duolingo-streak-builds-habit)
- **Gamification misuse (Mogavi et al., ACM Learning@Scale 2022):** 9 years of Duolingo forum posts plus 15 interviews. Over-fixation on game elements wastes time and hurts learning performance, with costs to well-being and ethics. Main drivers: competitiveness, overindulgence in playfulness, and herding. — [arXiv 2203.16175](https://arxiv.org/abs/2203.16175)
- **Independent streak studies** measure motivation, enjoyment or self-reported consistency, not proficiency. A 2017 study found streaks boosted motivation and attention. A survey of 365+ day streakers looked at continued use without reminders. — [APJITM 2017 via DOAJ](https://doaj.org/article/403f5abb09754c5b9c6e2ebccfdea49b); [Univ. of Pavia thesis](https://unitesi.unipv.it/retrieve/f413802b-7e87-44ae-9389-5cab285411d5/THESIS_ROKSANA.pdf)
- **Long-term motivation:** a first-person 1,000-day account reports streak pressure faded and intrinsic motivation took over. — [ATD blog](https://www.td.org/content/atd-blog/what-1-000-days-of-duolingo-taught-me-about-microlearning-and-gamification)
- **HelloChinese gamification:** criticized as one that "can slow progress". — [HSK Lord (vendor)](https://hsklord.com/blog/best-hsk-apps-2026)
- **Learning-science baselines that XP should reward:**

  | Technique | Effect size | Caveats | Source |
  |---|---|---|---|
  | Retrieval practice (quizzing) | Hedges' g ≈ 0.50 | Classroom and lab meta-analyses (Rowland 2014) | [via search, NSF PAR](https://par.nsf.gov/servlets/purl/10518320) |
  | Spaced vs massed practice | g = 0.74 | High heterogeneity (Latimier et al. 2021) | [PMC10950551](https://pmc.ncbi.nlm.nih.gov/articles/PMC10950551) |
  | Interleaved vs blocked | g = 0.42 | Sometimes eliminated or reversed (Brunmair & Richter 2019) | [via search](https://pmc.ncbi.nlm.nih.gov/articles/PMC10950551) |

- **L2 spacing:** the Kim & Webb (2022) meta-analysis of spacing in L2 learning covered 98 effect sizes from 48 experiments (N = 3,411). — [UWO thesis re-analysis](https://ir.lib.uwo.ca/etd/8600/)
- **Massed retrieval for L2 vocabulary:** one dissertation found spacing effects much larger than massed-retrieval effects. Massed L2→L1 translation retrieval may not be effective for vocabulary. — [MSU dissertation](https://d.lib.msu.edu/etd/48649/FULL_TEXT/view)

### Inferences
**XP design for Chapp's five tracks**
- Award XP per successful retrieval, weighted by difficulty. Example: XP ∝ (1 − predicted retrievability) at the moment of review, so recalling a nearly forgotten item earns more than re-answering something seen 2 minutes ago.
- Give zero or near-zero XP for massed re-answers of the same item within a session. This rewards spacing, which has the strongest evidence.
- Give partial XP for a miss followed by a "why-missed" reflection. This rewards metacognition without rewarding errors.
- Cap daily XP from easy or new-item farming, and never cap reviews.
- Show the five tracks as a profile (radar/bars), not a single competitive number. That reduces the competitiveness driver of misuse.

**Daily goal**
- Define the daily goal as "clear due reviews + N new items" or a minutes target, not an XP amount. Duolingo-style XP targets invite farming.

**Streaks**
- Keep them; the habit evidence is strong.
- Include built-in slack: earned freezes (e.g. earned by clearing a full review queue), up to 2 banked, and "weekend/rest day" options.
- Make streak loss gentle, e.g. "streak repaired by doing double tomorrow".
- Since marginal motivation falls with streak length, shift long-streak users' emphasis to mastery milestones ("500 words at ≥90% retention").

**Leagues and leaderboards**
- Make them opt-in or skip them. If included, rank on retention-weighted XP or on goal completion, and use cohorts of similar level.
- Evidence of harm from competitiveness is the clearest negative finding.

**Why-missed reflection**
- Chapp's existing feature is well aligned with the evidence on metacognition. No direct study was found this session, so treat it as plausible but untested.
- Use the reasons (tone confusion, similar character, forgot meaning, typo) to route items to targeted drills, e.g. confusable-character pairs or tone-pair drills.

### Gaps
- No independent RCT showing streaks or XP improve language proficiency was found.
- Duolingo numbers are company-reported and date from 2022; newer Duolingo streak data (2024–2026) were not retrieved.
- The full Mogavi et al. design recommendations were not extracted; only the abstract was read.
- No study was found on "why-missed" or error-reflection prompts in SRS apps specifically.

---

## 5. Onboarding, placement tests, adaptive difficulty, and learner analytics

### Takeaway
Placement tests and HSK-level progress tracking are standard selling points (HSK Lord advertises a placement test and "study calculator"; Anki is criticized for lacking HSK progress tracking). FSRS's per-item retrievability makes honest learner analytics possible: known-word counts, retention rates and review forecasts. Little rigorous evidence was found on which analytics improve learning.

### Cited Findings
- **HSK Lord:** markets a placement test and study calculator; its free plan caps new cards (10/day) but not reviews. — [HSK Lord](https://hsklord.com/blog/best-hsk-apps-2026)
- **Anki:** criticized for "no HSK-level progress tracking" and no built-in HSK structure. — [HSK Lord](https://hsklord.com/blog/best-hsk-apps-2026)
- **SuperChinese:** marketed as "adaptive AI lessons". — [Prep Edu](https://prepedu.com/en/blog/chinese-learning-apps)
- **Calibration:** FSRS predicts recall probability per item, with calibration measured by RMSE (bins) and log loss. This underpins trustworthy forecasts. An "AVG" baseline that just predicts average retention reaches only AUC slightly above 0.5, so per-item models carry real information. — [Expertium Benchmark](https://expertium.github.io/Benchmark.html)

### Inferences
**Placement**
- Use a short adaptive vocabulary check: show HSK 3.0 words sampled by level and ask "know / don't know", with a few verification questions to catch over-claiming.
- Estimate a starting level, then bulk-mark lower-level words as "known – verify later". Those cards enter FSRS with a long initial interval instead of being taught from scratch.
- Add an optional tone/pinyin check and a "can you read hanzi?" branch, so pinyin-only beginners get a different path.

**Adaptive difficulty**
- Choose new items by HSK level plus frequency.
- Pick exercise types by track weakness, e.g. more listening if the Listening track's retention is lowest.
- Throttle new items when the forecast review load exceeds the user's daily time budget.

**User-facing analytics, all derived from FSRS retrievability and the review log**
- Known-word count (words with retrievability ≥ 0.9), overall and per HSK level.
- Per-track retention, i.e. true retention of reviews.
- A 7/30-day review-load forecast.
- A per-word "memory strength" indicator.
- Streak and time studied.
- A "words at risk" list.
- Show retention honestly: e.g. "you remember ~88% of what you review", not inflated XP totals.

### Gaps
- No primary-source evidence was found on placement-test accuracy, or on whether showing retention curves or forecasts improves outcomes or motivation.
- No details were found on how HelloChinese, SuperChinese or Duolingo adapt difficulty, beyond marketing claims.

---

## 6. Social/accountability, offline/PWA/mobile, accessibility

### Takeaway
This session found no reliable sources on social or accountability features, offline/PWA, or accessibility in Mandarin apps. The only social signal is the documented harm from competitive leaderboards (Q4) and the integrations between reading and SRS apps (Du Chinese ↔ Pleco/Hack Chinese/Skritter).

### Cited Findings
- Du Chinese integrates with Pleco, Hack Chinese and Skritter, i.e. it exports words to other tools. — [App Store listing](https://apps.apple.com/us/app/du-chinese-read-learn-chinese/id1052961520?ls=1); [LingQ summary](https://www.lingq.com/blog/best-app-to-learn-chinese/)
- Competitiveness and herding are main drivers of gamification misuse. — [Mogavi et al., L@S 2022](https://arxiv.org/abs/2203.16175)

### Inferences
**Social**
- Prefer cooperative, low-pressure features: study buddy or "friend streaks", shared decks or reading lists, a teacher/class view.
- Avoid public global leaderboards.

**Offline / PWA**
- Reviews are the most common daily action and the most latency-sensitive.
- A PWA with a service worker, a local review queue (IndexedDB) and a client-side FSRS scheduler (ts-fsrs) lets reviews work offline.
- Sync the append-only review log to the .NET backend, where the server recomputes state with the C# port. This works because FSRS state is fully derivable from the log.

**Interop**
- Import/export Anki (.apkg/CSV) and Pleco flashcard files. This lowers switching cost for the large Anki/Pleco user base.

**Accessibility**
- Adjustable hanzi font size (Chapp already randomizes fonts per sentence).
- Never use colour as the only tone cue; pair tone colours with tone marks or numbers.
- Captions or transcripts for audio, adjustable audio speed, keyboard-only review flow, screen-reader labels with pinyin, and reduced-motion settings for celebrations.

### Gaps
- No sources were read on accessibility practice in Chinese-learning apps, offline usage patterns, or social-feature outcomes. These recommendations rest on general engineering and UX reasoning and should be validated.

---

## 7. Which features would add most value to Chapp? (prioritized recommendations)

### Takeaway
Highest value comes from making FSRS-based, per-skill review the spine that every exercise feeds into, and making XP measure retention rather than volume. Next come Mandarin-specific depth (tone pairs, components, HSK 3.0 tagging, adaptive pinyin) and a reader-to-SRS loop. Social and leaderboard features come last.

### Cited Findings
These recommendations derive from the findings above. Key supports:
- FSRS beats SM-2 in 99.6% of collections. — [Expertium](https://expertium.github.io/Benchmark.html)
- Spacing g = 0.74 and retrieval practice g ≈ 0.50. — [PMC10950551](https://pmc.ncbi.nlm.nih.gov/articles/PMC10950551)
- Gamification misuse is driven by competition. — [arXiv 2203.16175](https://arxiv.org/abs/2203.16175)
- Streak slack (freezes) adds engagement. — [Duolingo blog](https://blog.duolingo.com/how-duolingo-streak-builds-habit)
- No SRS in graded readers is a common complaint. — [HSK Lord](https://hsklord.com/blog/best-hsk-apps-2026)
- HSK 3.0 is live, with a nine-level syllabus. — [Wikipedia](https://en.wikipedia.org/wiki/Hanyu_Shuiping_Kaoshi)

### Inferences
**P0: foundation for the overhaul**

1. **FSRS-6 scheduler with per-skill cards.**
   - Each word or character spawns Reading, Listening, Writing (meaning→hanzi or handwriting), and Tone/pinyin cards as the user unlocks them.
   - Keep the scheduler and review log on the .NET backend (evaluate FsrsSharp / FSRS.Core), with ts-fsrs optional on the client.
   - Use auto-derived ratings from correctness and latency, a user-set desired retention, and sibling-card spacing.
   - The "Revisit" track is the unified due queue.
2. **Recall-weighted XP.**
   - XP per successful retrieval, scaled by how forgotten the item was predicted to be (1 − R).
   - Minimal XP for same-session repeats.
   - Small XP for completing a why-missed reflection.
   - Tracks shown as a profile, not one leaderboard number.
   - Daily goal = clear due reviews + N new items.
3. **HSK 3.0 data model.** Tag words and characters with versioned HSK 3.0 level (plus 2.0 legacy) and frequency, and show "% of HSK n known".
4. **Streak with slack.** Earnable freezes (max 2), rest-day option, gentle repair, and milestone celebrations that shift toward mastery milestones for long streaks.

**P1: Mandarin depth and the learning loop**

5. **Tone trainer.** Tone-pair (disyllabic) perception drills with multiple voices, sandhi rules, and minimal-pair contrasts. Errors flagged by why-missed as "tone" route here. Pronunciation/speech scoring is a later P2 because of accuracy limits.
6. **Reader → SRS loop (sentence mining).** Graded passages (Chapp's reading and sentence content) with tap-lookup and "add to reviews", keeping the source sentence as card context. The study workspace becomes the place to mine and organize.
7. **Adaptive pinyin fading.** Hide pinyin for mature reading cards and show it for new or weak ones, with a user override. This extends Chapp's existing optional pinyin.
8. **Character decomposition panel.** On-demand components with semantic and phonetic hints, plus confusable-character contrasts. Not always-on, to limit cognitive load.
9. **Placement test and new-item throttle.** A short adaptive HSK vocab check, bulk "known – verify later" seeding, and new items throttled by forecast review load.
10. **Learner analytics.** Known-word counts per HSK level, true retention per track, a 30-day review forecast, and "words at risk".

**P2: nice-to-have**

11. **Optional handwriting track.** Stroke-order practice (open stroke data) for a user-chosen subset, plus "pinyin-type and pick hanzi" as light production.
12. **Measure-word and grammar cloze cards** feeding the Grammar track, reusing the choice-options components.
13. **Interleaved mixed sessions** combining tracks and confusable items. Moderate evidence (g = 0.42) and sometimes reversed, so offer it as a session mode rather than the default.
14. **PWA offline reviews, Anki/Pleco import/export, accessibility pass** (tone colour plus marks, audio speed, keyboard flow, reduced motion).
15. **Cooperative social features** (friend streaks, shared lists, class/teacher view). Opt-in leagues only, ranked on goal completion, never on raw XP.
16. **Per-user FSRS parameter optimization** once a user has enough reviews (likely hundreds or more **[unverified threshold]**).

**Avoid**
- XP for raw activity volume.
- Mandatory public leaderboards.
- Always-on visual overlays (radical colouring or stroke animations) during recognition.
- Hard paywall-style caps on reviews.

### Gaps
- This research did not inspect Chapp's current code or the existing XP-PLAN.md in detail. Priorities should be reconciled with what is already built, e.g. the why-missed chips, optional pinyin, and the workbench layout.
- Effort estimates and A/B validation plans are out of scope for this note.
