# Handoff — Shared Core / Cross-Version Capability Standard

> สถานะเอกสาร: **Migration baseline 24 พ.ย. 2569** จาก Handoff เดิมถึง §130 และ Source ใน `main` ณ Commit `b1813af93b45`  
> **ไม่ใช่การรับรองเวอร์ชันที่ติดตั้งบนเครื่อง หรือสถานะ production ปัจจุบัน**: ทุกครั้งที่ทำงานต้องตรวจ Source/Release/CI/Runtime ล่าสุดก่อน

> เจ้าของเรื่อง: **มาตรฐานความสามารถร่วม, compatibility contract, regression suite, feature parity และการกระจายการแก้ไข**  
> ไม่ใช่เจ้าของเกณฑ์คะแนนหรือกฎผ่อนปรนของ DB/LC/LL/DL/QA

## หลักการร่วม (สำคัญ)

1. **Read once, classify consistently, score per track**: เนื้อหาจาก Moodle, URL, labels, Course ID และ evidence ควรจัดโครงสร้างให้เทียบกันได้ แต่แต่ละ track ต้องเลือก policy และ pass gate ของตัวเอง
2. ไม่รวม rubric โดยไม่ตั้งใจ: GR/GS/GN, theoretical/practical, หน่วยกิต, legacy/current และภาคเรียนต่างกันได้
3. Source-derived evidence ต้องรักษา raw title, URL, provenance, duration, access status และ reviewer confirmation เพื่อ audit/replay ย้อนหลัง
4. Evidence uncertainty ไม่ใช่ absence: `ocr_timeout`, `play_required`, `duration_pending`, access denial และ skipped recording ต้องแยกจาก `not_found` และ `broken`
5. ยึด **scope guards + acceptance fixtures**: ประเมินกับตัวอย่างที่เคย false-positive/false-negative, ไม่อนุมานว่า port โค้ดแล้วใช้งานทุกเวอร์ชันโดยอัตโนมัติ

## Shared capability catalog

| ID | ความสามารถร่วมที่ควรกำหนดสัญญา | ตัวอย่างข้อกำหนดร่วม | เอกสารเดิม |
|---|---|---|---|
| SC-01 | Course URL / Course ID / Profile normalization | รองรับ `/course/view.php?id=N`, source+canonical URL, ไม่ทำ ID หาย | §§27, 69, 77, 82 |
| SC-02 | Track, course-type, session mapping | อ่าน section/ครั้งที่, หลีกเลี่ยงการโยกสัปดาห์ผิด, T/L/P ใช้ metadata หลายแหล่ง | §§47, 56, 69–70, 89, 106 |
| SC-03 | Moodle activity classification | Quiz Pre/Post/Assignment, Forum, File, Page, Label, Video class, LiveRecord; กันสื่อผิดประเภท | §§18–24, 50–55, 64, 107, 114, 120–128 |
| SC-04 | Document evidence | PDF จริง, file metadata, link destination, Lesson plan vs Teaching materials, ไม่ยึดชื่อผิด | §§53, 70, 118, 130 |
| SC-05 | Instructor evidence | ชื่อ รูป ช่องทางติดต่อ QR, context, lazy-load/OCR timeout, ไม่เอารูปทั่วไปมาทึกทักว่าคือรูปผู้สอน | §§59, 66–67, 91, 109, 111, 120 |
| SC-06 | Media provider reader | OneDrive/SharePoint/Google Drive/Vidyard, origin, duration confidence, retry/foreground playback | §§61, 101–102, 111, 116, 121, 126–128 |
| SC-07 | Reviewer evidence & decision provenance | raw vs confirmed, `needs_review`, idempotent replay, ไม่เพิ่มคะแนนจากข้อมูลคาดเดา | §§58, 60, 75, 100, 109, 114–115 |
| SC-08 | Runtime reliability | checkpoint/retry, timeout, completed-job idempotency, cancellation, queue safety | §§93–99, 111 |
| SC-09 | Evidence schema / export | component/session/criteria/media items, duration, source title, immutable correction trace | §§75, 83–88, 108, 114–115 |
| SC-10 | Multilingual reporting & contrast | แปลเฉพาะข้อความระบบ, คงชื่อไฟล์/ชื่อวิชา Moodle ตามต้นฉบับ; contrast dark mode | §§113, 118–119, 129–130 |

## Feature Parity Matrix — baseline เอกสาร ไม่ใช่ live certification

**สัญลักษณ์:** `D` = มีหลักฐานใน Handoff/Source ว่า *เคยรองรับหรือเคยพัฒนา*; `?` = ต้องตรวจ implementation/runtime หรือยังไม่พบหลักฐานชัด; `N/A` = ไม่มีเป้าหมายใช้งานตาม track. ตัว `D` **ไม่แปลว่าพฤติกรรมตรงกันหรือผ่าน acceptance ล่าสุด**.

| Feature | DB | LC | LL | DL | QA | เงื่อนไขก่อนถือว่า Parity สำเร็จ |
|---|---|---|---|---|---|---|
| Course ID, Course Profile, ชนิดวิชา | D | D | D | D | ? | กรณี URL/Section/Course Type เดียวกันแปลง schema ถูก; ใช้ policy คนละชุดได้ |
| Section / Week topology | D | D | D | D | ? | ไม่สลับ Week; ทดสอบ 15 ครั้งและหัวข้อ Image-only |
| Moodle Quiz Pre/Post / activity | D | D | D | D | ? | ชื่อผิด/ป้ายภาพ/Forum/Quiz tests; ตรวจขอบเขตผ่อนปรนของแต่ละ track |
| รูปผู้สอน + QR/LINE + OCR uncertainty | D | ? | D | D | ? | ห้ามนับ avatar ทั่วไป, missing name waiver ต้องมีหลักฐานและ policy |
| Video class vs LiveRecord | D | ? | D | D | ? | recording skipped ไม่ถูกคิดเป็น broken VOD |
| OneDrive/SharePoint/Drive/Vidyard duration | D | ? | D | D | ? | เปิดจริง, consent, duration confidence, no bogus zero, no cross-file access cache |
| PDF/Teaching materials classification | D | D | D | D | ? | ตรวจปลายทางจริงและ section, ไม่ทึกทักว่าไฟล์ทุกชนิดเป็น PDF |
| Reviewer confirmation reuse | D | ? | D | D | ? | ไม่ทับผลผู้ตรวจเดิม, audit trail และ no duplicate count |
| Report TH/EN & persisted evidence | D | ? | D | D | ? | ตรวจ saved PDF/actual Chrome, free-form user titles ไม่ถูกแปล |
| Publishing / Main Data sync | Web | N/A | N/A | Web | ? | ไม่บังคับ Local ใช้ queue กลาง; outcome verification อยู่ Web Platform |

ตารางนี้เป็น **starting audit** ไม่ใช่ข้อรับรองว่าทั้ง 5 สายมี code parity ให้ลง `source hash`, `test ID`, `verified at` และ `owner` เมื่อเริ่มรับงานแต่ละ feature

## วิธีรับการแก้ไขจาก Track หนึ่งไปอีก 4 Track (หรือเฉพาะ track ที่ได้รับอนุมัติ)

| Phase | กิจกรรม | ข้อกำหนดผ่าน |
|---|---|---|
| 1. Capture | บันทึก bug, source screenshot/URL, schema & false-positive/false-negative | มี reproducer และ expected/actual |
| 2. Classify | แยก **Shared reader** กับ **track-specific policy** | ไม่พ่วงคะแนน/เกณฑ์ไปอีกสาย |
| 3. Adapt | ใช้ adapter/compatibility layer สำหรับ DOM, permission, output format | เปลี่ยนเฉพาะโปรแกรมที่ยอมรับ migration |
| 4. Verify | unit/fixtures + live Moodle media/read test + compare previous known pass | ไม่เพิ่ม false-positive และไม่ทำคะแนนหาย |
| 5. Release | Tag track version; sign/check ZIP hash; deploy เฉพาะที่ต้อง deploy | เวอร์ชัน/หน้าโหลด/manifest ตรง |
| 6. Record | อัปเดต matrix พร้อม test evidence และ Handoff ของแต่ละ track ที่เปลี่ยน | มี SHA, scope, rollback, unresolved issues |

## Shared regression fixtures ที่ต้องรักษา

- **ALB311** — รูป/ชื่อ/QR, Session 9 old video duration reuse มี reviewer trace (§109)
- **FDM313** — รูป/ชื่อทั่วไปถูกนับเป็นผู้สอนผิด ต้องกัน false-positive (§91)
- **EBC314** — 6 Video Class links, image-only label, Moodle URL-to-player, Vidyard total clock; LL live test ยังเปิด (§§123–130)
- **BUS431** — valid VOD vs skipped LiveRecord และคำเตือน “ลิงก์วิดีโอเปิดปลายทางไม่ได้” ต้องอิง media status ไม่ใช่ข้อความทั่วไป (§116)
- **ICT218 / ICT306** — Moodle Quiz tolerance และ reviewer-confirmed end-of-session exception ไม่ขยายเกณฑ์โดยไม่ตั้งใจ (§§114–115)
- **EBC211 saved PDF** — บังคับระบบภาษา EN ไม่มีไทยที่เป็นข้อความระบบ โดยรักษาชื่อเอกสารต้นฉบับ (§130)

## Open cross-track backlog

- [ ] ทำ authoritative source/version inventory **แยก DB/LC/LL/DL/QA** พร้อม manifest hash; งานใน Local อาจไม่ได้เก็บ Source ใน repo
- [ ] รวบรวม fixture ที่ใช้ร่วมกันให้เป็นชุดตรวจเดียว แต่ parameterize policy ต่อ track
- [ ] ตรวจจริง Instructor contextual image + QR และ OneDrive foreground duration ทุก track ก่อนเลื่อน `?` เป็น `D (verified)`
- [ ] แยก source-level event `unreadable` / `not_found` / `skipped_recording` / `invalid` ใน shared evidence contract
- [ ] นำกรณีผิดพลาดที่แก้ใน DL/LL ไปประเมินว่า DB/LC ได้รับผลกระทบหรือไม่; ไม่ cherry-pick ค่าคะแนนตามกัน
- [ ] กู้/ตรวจประวัติ §§28–46 จาก Git history (ต้นฉบับมี pre-existing truncation; ดู [INDEX](INDEX.md))


## Cross-version rollout decision register — baseline 2026-11-24

| หัวข้อที่เคยแก้ | Track ต้นทางในประวัติ | แนะนำให้ตรวจผลกระทบกับ | ข้อห้ามขณะ backport |
|---|---|---|---|
| Moodle Quiz Pre/Post ชื่อผิด/ป้ายภาพ (§§21–24, 121–122) | LL | DB, LC, DL | ห้ามเปลี่ยนเกณฑ์นับช่วงสัปดาห์หรือคะแนนโดยไม่แยก policy |
| Video Class ชื่อ/ภาพ/Pre-record vs LiveRecord (§§123–128) | LL | DB, LC, DL | ห้ามเหมารวม recording กับ VOD; ห้ามเครดิตเวลาเพราะกดลิงก์เปิดได้ |
| เครดิต Moodle Quiz เกณฑ์ผ่อนปรน 1/2569 (§114) | DL | LL เฉพาะ review policy, DB/LC เฉพาะ classifier | **ห้ามคัดลอกการผ่อนปรน 2–10 ไป current** |
| รูปผู้สอน/QR/LINE และชื่อไม่ครบ (§§59,66–67,109,114) | DB/DL/LL | ทุก track | Generic QR/ภาพประกอบไม่ใช่รูปผู้สอนจริง; การ waive ชื่อต้องเก็บเหตุผล |
| PDF English rendering ของ EBC211 (§130) | LL | DB/LC/DL ในส่วนรายงาน | แปลข้อความระบบเท่านั้น ไม่แปลชื่อวิชาและชื่อไฟล์อาจารย์ |
| Wrong broken-video banner ของ BUS431 (§116) | Web Platform | ทุก track ที่ส่ง media status | `duration_unreadable` และ `skipped_recording` ไม่ใช่ `link_error` |

**ตารางนี้ยังเป็น `needs evaluation`** ไม่ใช่คำสั่งให้ merge หรืออ้างว่าแต่ละรุ่นผ่านแล้ว. ทุกงานที่รับเข้าต้องระบุ `source version`, `target track/version`, fixture, expected behavior, acceptance result และ release commit ก่อนเปลี่ยน Parity Matrix

## QA Track adoption contract — 2026-11-25 (design only)

- [HANDOFF_QA.md](HANDOFF_QA.md) เป็น Handoff ของสายที่ 5. คอลัมน์ QA ใน Matrix เป็น `?` = **ยังไม่ยืนยันว่า QA vNext รองรับและทดสอบแล้ว** แม้ QA repo จะมี integrated 0.13.34 อยู่; ห้ามใช้ Matrix เป็นสัญญารับรอง runtime.
- Reuse *reader + evidence* ด้วย Adapter และ fixtures โดยไม่ขยาย rubrics current/legacy ของ DB/LC/LL/DL ไป QA โดยปริยาย; QA ต้องมี source/term/group-specific policy registry.
- ห้ามเอา `spu-course-catalog-2569.json`, Supabase/Google Sheets sync หรือ Dashboard origin เข้า QA; QA Backend Neon เป็นเจ้าของ `source + course ID + term + credits + rubric + target generation + lease`, schema2 allowlist และ privacy.
- ประเด็นที่ต้องให้ OWNER ตัดสินก่อน code: Audit Eligibility จาก raw master vs QA `effective_visible` ที่ใช้อยู่, GN rubric, ผล published เก่าและ multi-term readiness.

## Cloud folder evidence contract — 30 November 2026

Owner-approved semantics: confirmed destination restriction, missing/deleted source or proven source corruption -> fail for that evidence; local connection, timeout, processing or extension/session prerequisite -> retry, then needs_review if not attributable. Do not equate unreadable with missing. A separate valid item can satisfy the component according to each track's rubric.

LL 0.3.31 local candidate adds Google Drive visible inventory document evidence, contextual URL promotion, duplicate/shared-folder session safeguards, TH/EN reasons and three-attempt fresh-tab/longer-wait/foreground retry. 13/13 new tests; full suite 62/63 with Chromium timeout. Not authenticated/browser verified; only visible metadata, not all child contents/permissions. OneDrive/SharePoint/nested folder and all-destination taxonomy rollout pending. See HANDOFF_LL.md for actual artifact hash and acceptance. DB/LC/DL/QA untouched; evaluate backport without importing LL scoring. Do not mark parity verified.

## LL 0.3.32 folder reader follow-up — 30 November 2026

0.3.31 user report: correct teaching-material classification, unresolved folder inventory sessions 2/3. 0.3.32 expands semantic DOM list recognition/nested ID handling, supports structured metadata name-only evidence without inventing URL, and exposes specific per-attempt failure reasons. Confirmed source failure vs local uncertainty contract unchanged. Targeted 19/19, full 67/68 (Chromium profile cleanup error), 103 syntax checks. Live Drive/Moodle and exact root cause remain unverified. Other tracks unchanged; no parity claim. See HANDOFF_LL.md for hash and rollback.

## LL 0.3.33 confirmed empty state — 30 November 2026

OWNER confirms LL 0.3.32 populated folders scan normally; sessions 12/13 are actually empty. LL 0.3.33 recognizes definitive rendered empty prompt in TH/EN and separates stale aria-busy from visible progress. Verified no eligible documents -> fail; unknown/loading/network remains retry/review. Positive file reader unchanged. Folder tests 23/23, combined regression 72/73 across runs (Chromium timeout), syntax 103/103. Live acceptance of 0.3.33 pending. Backport only after acceptance; other tracks unchanged. See LL Handoff.

## LL 0.3.34 whole-course folder integration — 30 November 2026

0.3.33 still pending on owner-confirmed empty sessions 12/13. 0.3.34 normalizes rendered empty prompts and checks visible progress/foreground stability within existing whole-course scan; optional direct probe not required. Targeted 30/30, full 75/76 (Chromium cleanup error), syntax 103/103. Actual Drive acceptance pending. No scoring changes or backport; see LL Handoff.

## LL 0.3.36 folder and dual mode — 30 November 2026

OWNER confirms 0.3.34 regression: populated session 10 unresolved and empty 12/13 unresolved. LL 0.3.36 includes separate serial folder batch, transient polling recovery, retained positive evidence, per-attempt diagnostics and explicit empty-vs-local handling. Simulated 10/12/13 batch passes; authenticated verification still pending. Targeted 45/45, full 89/90 (Chromium ETIMEDOUT), syntax 109/109. Fully Online mode/rubric is LL-specific; never copy to other tracks implicitly. DB/LC/DL/QA and backend untouched. See LL Handoff for hash and limits.

## Change log

- **2026-11-25 — QA track:** บันทึก QA เป็นสายที่ 5 ใน Shared Core และขยาย Parity Matrix; การพัฒนาและ testing ยังเป็น `planned` ไม่มีการแก้ Scanner/QA Production.

- 2026-11-24 — เพิ่มข้อมูลปฏิบัติจาก Archive: policy/เวอร์ชันที่มีหลักฐาน, test/ZIP/checksum, regression guard และข้อห้ามข้าม track; Source-grounded enrichment commit `2200787f6e2d`. สถานะดังกล่าวเป็น historical baseline ไม่ได้ยืนยัน runtime วันนี้

- 2026-11-24 — สร้างมาตรฐาน Shared Core และ Parity baseline; ยังไม่แก้/รวม Source Code หรือเปลี่ยนผลตรวจ


## LL 0.3.38 folder diagnostics and report surfaces — 1 December 2026

Local LL candidate based on the 0.3.37 full archive. It recognizes the exact Google Drive English empty prompt, gives explicit destination failure banners precedence over stale virtual rows, preserves per-poll/per-attempt diagnostics in the internal report, removes the duplicated session status badge from the detail heading, and gives status cards neutral theme surfaces with theme-aware links. Automated evidence: full suite 95 passed / 0 failed / 1 skipped (Chromium DOM fixture unavailable); targeted suite 50/50; 108 syntax checks; manifest references 6/6; configured text/link contrast exceeds 4.5:1 in both themes. Session 10/12/13 and error cases were simulated in fixtures; authenticated live Drive/Moodle and saved-PDF acceptance remain pending. LL-only; no parity claim or other-track adoption. No deployment. See HANDOFF_LL.md for artifact SHA, scope, limitations and rollback.


## LL 0.3.39 Drive empty-state follow-up — 1 December 2026

Owner-provided 0.3.38 structure scan confirms session 12 teaching-material URL classification; the supplied 200-event diagnostics export contained no Drive folder observation, so the live DOM cause remains open. LL 0.3.39 narrows unrecognized file rows to actual listing evidence and requires two stable empty observations; a later file wins, genuine unknown rows and progress remain unresolved. The diagnostic export keeps a separate folder event history to prevent tab events from displacing poll/attempt evidence. Fixture and full regression results: 14/14 focused, 97 passed / 0 failed / 1 skipped full suite, 108 syntax checks. No authenticated Drive acceptance, no other-track adoption or parity claim, no deployment. See LL Handoff for artifact and rollback.

## LL 0.3.40 Drive folder diagnosis — 1 December 2026

The owner's 0.3.39 whole-course diagnostic export finally includes 15 per-folder events. Populated sessions 1–11 passed, including 13 PDF documents in session 10. Empty sessions 12–15 stayed pending because the rendered empty message, complete online page and zero file rows coexisted with one persistent unrecognized DOM candidate; that same unreadable candidate is also present in populated sessions. An authenticated Chrome view of Week 12 independently displayed Drive's empty prompt and no file rows. The misleading `loading_or_network` final reason came from the unknown-row veto, not demonstrated connectivity trouble.

LL 0.3.40 narrows that veto to ignore the exact two-candidate structural residue only with a positive rendered two-part empty prompt, no recognized files, and the existing URL, network, progress, row-error and two-observation safeguards. More unknown rows and a document appearing later still take precedence. The serial course scan and diagnostics remain intact. Fixture suite 13/13; full regression 98 passed / 0 failed / 1 skipped; syntax 108/108. Only LL was edited: no shared-core implementation, backend, policy, duration, instructor detector or production change. Runtime acceptance of the newly packaged 0.3.40 in the owner's Chrome remains open; see HANDOFF_LL.md for artifact hash and rollback.

## LL 0.3.41 quiz destination consistency — 1 December 2026

Owner screenshots show the same broken Google Forms destination from both Pre-test and Post-test, while the Fully Online report gave Fail versus Needs review. LL previously inspected each quiz separately and sampled the page gate once. The LL-only change shares one exact resolved URL inspection during the whole-course run, polls completed pages for delayed explicit error text, requires two matching errors before fail and three stable gate-free reads before pass, and retains per-quiz observation reasons. Missing permission, login, loading and DOM errors remain review. The presence-only Pre/Post criterion and Moodle Quiz exception are intact; no Legacy, shared-core, backend, video or production changes. Full suite 105 passed / 0 failed / 1 skipped; syntax 110/110. See HANDOFF_LL.md for the local 0.3.41 artifact hash and authenticated acceptance still pending.

## LL 0.3.42 PDF pagination — 1 December 2026

Owner print preview showed Fully Online Session 12 split across A4 pages. LL-only print CSS now keeps sessions together when they fit, prevents card and table-row splits, increases card type, and uses cleaner framing. The beforeprint/afterprint cycle reveals evidence links in saved PDF and restores disclosure state on screen. Representative Chrome-rendered 15-session English and Thai PDFs each had Session 12 intact on one page and clickable links. Full suite 105 passed / 0 failed / 1 skipped; syntax 110/110. This is not an authenticated PDF of the owner's complete report. Chrome-generated URL/date/page footers require the user to disable Headers and footers in Print settings. No policy, shared implementation, backend, other track or production change. See HANDOFF_LL.md for artifact hash and rollback.

## LL 0.3.43 print-only table and regression correction — 1 December 2026

Owner evidence confirms LL 0.3.42's expanded-disclosure and whole-session print rules produced blank pages/giant borders. The owner supplied a nine-page 0.3.20 Legacy PDF for visual reference only. LL 0.3.43 uses a separate print-only four-column table while reading the current Fully Online model, activity details, statuses, coverage counts and manual decisions. The on-screen DB report, rubrics and all shared inspectors stay unchanged. Representative Chrome A4 TH/EN fixtures rendered six pages each without blank pages, including a 15-video-per-session stress case; current fail and clickable single evidence links survive. Full suite 106 passed / 0 failed / 1 skipped; syntax 112/112. Owner's real saved PDF acceptance is still open. No production deploy. See HANDOFF_LL.md for full ZIP hash and rollback to 0.3.41 rather than regressed 0.3.42.


## 2026-12-16 — first-session interaction and selective DL → LL adoption

Owner requested DL 0.13.47 plus LL update. Session-1 activity evidence now recognizes explicit self-introduction, instructor/peer questions and discussion across supported native activity modules, resolved known interaction links and explicit learner-directed text, preserving manual decisions and avoiding ordinary assessments, media, AI Tutor, bios, announcements and decorative banners. DL GR legacy and LL GR/GS scoped separately. LL 0.3.44 also adopts DL explicit Week mapping, video/recording and document role safeguards, and contextual instructor scanning; retains LL scoring, folder reader and reporting. Both local packages passed 98 targeted assertions each. Not full detector parity, no backend deployment or live acceptance; DL nested video/audio folder adapter and other newer inspection differences remain separate. See per-track Handoffs for test limits, hashes and rollback.
