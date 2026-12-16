# Handoff — LL / Local Legacy

> สถานะเอกสาร: **Migration baseline 24 พ.ย. 2569** จาก Handoff เดิมถึง §130 และ Source ใน `main` ณ Commit `b1813af93b45`  
> **ไม่ใช่การรับรองเวอร์ชันที่ติดตั้งบนเครื่อง หรือสถานะ production ปัจจุบัน**: ทุกครั้งที่ทำงานต้องตรวจ Source/Release/CI/Runtime ล่าสุดก่อน

> **LL = Local Legacy**, local legacy policy และ PDF/report/reviewer workflow ของตัวเอง  
> ข้อมูล Release ล่าสุดใน Archive คือ **0.3.30** (23 พ.ย. 2569) แต่ Source/ZIP อยู่ในงาน Local ตามบันทึก ไม่ได้ถือว่า GitHub `main` มีไฟล์ Release นี้

## Policy snapshot (ต้องอ่าน scope ตอนใช้งานจริง)

- §120 ระบุวิชา T/TT: ทฤษฎีเต็ม 100 ผ่าน 70; L/LL/P: ปฏิบัติเต็ม 50 ผ่าน 40 ในบริบทที่อ้าง ณ เวลานั้น
- Week 1 แผนการสอนอยู่ร่วมกับเอกสารประกอบตามกฎ LL; video allowance ตามหน่วยกิต: Week 1 = 3/5/10 นาที, Week 2–15 = 5/10/20 นาที สำหรับ 1/2/3+ หน่วยกิต
- GS/GR/GN และ Podcast/AI Tutor ต้องใช้ policy ต่อประเภท; §56 เพิ่ม GN แบบไม่นับ Podcast/AI Tutor
- **อย่ารับนโยบาย DL ภาค 1/2569 หรือ current DB/LC เข้า LL โดยอัตโนมัติ** แม้จะแชร์ parser

## Version timeline & evidence

| Version | ประเด็นสำคัญจาก Archive | หลักฐาน/ข้อจำกัด |
|---|---|---|
| 0.1.0–0.1.7 | เริ่ม Local Legacy, Video-only, Pre/Post Chat/Page/Image/Forum | §§15–24 |
| 0.2.0 | ตรวจหลาย GR/GS และ PDF Evidence Service / Apps Script | §§25–27 |
| 0.3.9–0.3.20 | practical scoring, comments, instructor images, GN/Forum/Worksheet | §§48–56, 63, 66–67 |
| 0.3.21 | port reader/Legacy context from Dashboard Legacy 0.13.39 | §120, not a wholesale DL rubric copy |
| 0.3.22 | Moodle Quiz classification + Google Drive foreground time | §121 |
| 0.3.23 | direct Moodle Video Class URL without readable image-label | §122, patch overlay release |
| 0.3.24–0.3.28 | EBC314 URL/player/Pre-record image icon/Vidyard handling | §§124–128; live acceptance **open** |
| 0.3.29 | English teacher-facing evidence/report renderer | §129 |
| **0.3.30** | Saved PDF 8-page EBC211 localization completeness; 50/50 tests, 104 syntax checks | §130; PDF/report-only changes, EBC314 live acceptance still open |

## Active issue: EBC314 (ต้องยืนยันใน Chrome จริง)

- §123 report observed Session 1 `Video Class 1–6` มี Moodle links แต่สแกนไม่พบ/เวลาเป็น 0:00
- §§124–128 มีการแก้ source แบบสืบเนื่อง; ห้ามถือว่า automated tests เท่ากับ live playback/duration success
- ต้องเปิดเนื้อหา Section จริงใน Chrome ที่ล็อกอินและยืนยัน URL mapping, player duration, 6/6 detection, evidence report, no duplicate count
- ขอบเขต test สองรายวิชาที่ระบุใน §128 ยังไม่ปิดจาก §130

## Related Shared Core

- Classifier `Pre-test/Post-test/Quiz` ควรแยก image label และ HTML module reality (SC-03)
- Foreground duration / Vidyard/OneDrive/Drive fallback ต้องเก็บ source-confidence และไม่นำ 0:00 ที่อ่านไม่ได้ไปตัดเป็นไม่มีคลิป (SC-06)
- Saved PDF EN: แปล UI/output ของระบบ แต่คงชื่อไฟล์และหัวข้ออาจารย์เดิม (SC-10)

## Next tasks

- [ ] ทำ authenticated acceptance EBC314 + second-course baseline ตาม §128
- [ ] ตรวจ LL 0.3.30 manifest, ZIP SHA และ source path จาก artifact ที่เก็บจริง
- [ ] ตรวจข้อความไทยค้างใน EN PDF ด้วย saved-file test เหมือน §130 เมื่อมี report ใหม่
- [ ] ประเมิน code patch เป็น reusable shared fixture และเสนอ backport ไป DB/LC/DL ทีละสาย


## Operational safety — อย่าให้รายงาน Local Legacy เพี้ยน

### คะแนน/ประเภท/การอ่านหลักฐาน

- แยก Course Profile **T/TT** กับ **L/LL/P** ก่อนตัดสิน rubric; ทฤษฎี 100/70, ปฏิบัติ 50/40 ตามนโยบายที่บันทึก ณ §120. การนำตัวตรวจอ่านหลักฐานจาก DL มาปรับ LL ไม่ได้แปลว่าต้องยก legacy_12569 ของ DL มาใช้ทุกภาคเรียน
- เหตุการณ์ Week 1 มีข้อกำหนดต่างจาก current DB/LC โดย LL §120 ยืนยันว่า lesson-plan ถูกนับรวมกับ teaching materials. ระยะวิดีโอผ่อนปรน 3/5/10 นาที Week 1 และ 5/10/20 นาที Week 2–15 ตามหน่วยกิต 1/2/3+
- **GN (§56)** มีข้อยกเว้น Podcast และ AI Tutor; ห้ามบังคับใช้การตรวจ GS/GR แบบเหมารวมและห้ามเดาว่ากิจกรรม optional เป็น mandatory
- ค่า `0:00` ที่อ่านเวลาไม่ได้ไม่ใช่หลักฐานว่าสื่อไม่มีจริง: ดู media provider, redirected URL, metadata, access rights และ video category ก่อนตัดคะแนน

### EBC314 forensic history & acceptance (Course ID 19734)

| รุ่น | ปมปัญหาที่ตรวจ | สิ่งที่ต้องไม่ทำซ้ำ |
|---|---|---|
| 0.3.22 | Moodle Pre/Post Quiz จัดประเภทขัดแย้ง และ Google Drive วิดีโอ EBC411 อ่านเวลาไม่ได้ | จัดประเภทจาก title จริงก่อน override จากป้ายข้างเคียง |
| 0.3.23 | Direct Video Class links ใต้ image-only label ไม่ถูก collect | อ่าน URL ใน activity row จริง แม้ label OCR ไม่ได้; ไม่ดึงลิงก์ของรายการถัดไป |
| 0.3.24–0.3.26 | Moodle redirect, player lookup และ URL→duration reader ยังพลาด | ไล่ content→classifier→destination→provider probe→duration→report |
| 0.3.27 | Vidyard ไม่มี total clock ถาวร | อ่าน authoritative `length_in_seconds` หรือ `VidyardV4.players`, ไม่ใช้ timeline tooltip เป็น full duration |
| 0.3.28 | คำว่า `Pre record` ถูก early-branch จัดเป็น `recording` ก่อนคลาส `video` | context แบบ Pre-recorded ต้องไม่ถูกตีความเป็น LiveRecord โดย substring `record`; fixture EBC314 6/6 |
| 0.3.29–0.3.30 | รายงาน EN ยังมีข้อความระบบไทยปน | แปล **whole system sentence** และเก็บ source title/user authored text เดิม; test saved EBC211 PDF |

**สถานะความเชื่อมั่น:** §128 ผ่าน synthetic fixtures แต่กำหนดให้ทดสอบ Chrome จริงสองรายวิชาก่อนปิด Issue #1; §130 แก้ PDF/i18n ไม่ได้ปิด acceptance วิดีโอของ EBC314. อย่าอ้างว่า “แม่นยำ ≥90%” จากจำนวน unit tests เพียงอย่างเดียว

### Release integrity & checks

- §130: LL 0.3.30 — Archive ZIP 151 entries, 9,581,967 bytes, SHA-256 `781740c8655805965b9ed5cd8370a435cc3e06f045c92a4779e6f824b8dddac5`; regression 50/50, 104 JS/module syntax checks ผ่านตามบันทึกใน Archive
- แยก **patch overlay** รุ่น 0.3.23 จาก full ZIP; overlay ตัวเดียว **ติดตั้งเป็น Extension ไม่ได้** ต้องประกอบกับ source base ให้ถูก
- การแก้ LL ทุกรอบต้องรักษา Extension ID/ประวัติ Local, ตรวจ PDF ที่ Save แล้ว, ทั้ง TH/EN และไม่ไปแตะ Dashboard/Supabase/Main Data หากไม่ได้รับมอบหมาย

## 0.3.31 — Cloud Folder Evidence Update (30 November 2026)

**Local candidate built and tested; authenticated Chrome/Moodle/Drive acceptance pending.** Owner supplied screenshots of session 1 and 3 supporting-material links with image category headers, classified as end activities/missing documents; session 1 Google Drive folder visibly contains 12 ECI11167 PDF files. Owner confirmed access denial/deleted link/source corruption must fail; local connection/processing failures must retry and unresolved cause remains pending.

- Exact base LL 0.3.30 ZIP SHA-256 `781740c8655805965b9ed5cd8370a435cc3e06f045c92a4779e6f824b8dddac5`. New full local ZIP `SPU-Learning-Auditor-Local-Legacy-0.3.31.zip`: 148 file entries, 9,581,476 bytes, SHA-256 `89887e051952dbf18cc6ba0d81448f446a73f758e62519856aee9caf3f2ad57f`. ZIP integrity and manifest references checked. Artifact delivered locally; not uploaded as GitHub release.
- New `cloud-folder.js` and `background.js` integration, `external-target.js` folder URL ranking, `report.js` evidence display, `i18n.js` TH/EN system messages, manifest 0.3.31, tests and docs. Resolve contextual/Week-number URL activities and promote actual Drive folder evidence to document classification before video handling; avoid crediting an unverified folder as a document or assignment. Read visible file inventory, distinct child IDs, PDF/Office/Google editor metadata. Same folder across sessions requires matching filename session evidence; ambiguous remains review. Explicit source permission/dead/corrupt, verified empty or complete ineligible inventory fail; local/network/login/Extension permission/incomplete inventory retry up to 3 attempts (fresh tab, longer wait, then foreground); unresolved returns needs_review. Successful alternative document evidence can still satisfy the component. No scoring/legacy-policy/video reader changes, no publication, no backend or database changes.
- Validation: full Node suite 62/63 passed; existing Chromium DOM fixture timed out, not passed. New folder tests 13/13; additional checklist integration assertions passed in targeted rerun (14/14 including folder suite); 102 non-vendor JS/MJS syntax checks passed. No authenticated actual course or saved PDF validation; no claim of 90% accuracy. Folder reader verifies visible metadata, not every child file's byte-level contents or individual permissions; nested folders/shortcuts/incomplete inventories may require review. OneDrive/SharePoint folders and broader destination-error normalization are not implemented. Prior video acceptance EBC314 still open. Install over backed-up original unpacked directory and Reload to retain existing extension ID/storage; rollback to 0.3.30 ZIP.
- Next: actual sessions 1 and 3 ECI11167 folder links; compare PDF count/type, document status and no false activity credit; test restricted/empty/mixed and transient network case, saved English PDF; compare existing video results and old passing course. Port only validated shared reader/error taxonomy to other tracks after acceptance.

## 0.3.32 — Drive folder DOM and diagnostic update (30 November 2026)

**Local candidate; authenticated Drive/Moodle acceptance pending.** OWNER screenshot of LL 0.3.31 sessions 2/3: links correctly moved to teaching materials but remained needs_review after retries. Exact live root cause not established. Verified 0.3.31 base ZIP SHA-256 `89887e051952dbf18cc6ba0d81448f446a73f758e62519856aee9caf3f2ad57f`. Source defect: reader only recognized narrow same-element row/data-id and collapsed all unresolved errors into generic text. New standalone injected readDriveFolderSnapshot supports nested IDs and structured list rows with visible document filenames, excludes sidebar/header and nested duplicates, retains no-ID metadata without fabricated child URLs; caps inventory candidates at 600; avoids declaring empty when unknown rows remain. More bounded polling and foreground third attempt; explicit extension permission, Google sign-in, network, timeout, browser-script block, tab failure, destination and inventory diagnostics; attempt history and TH/EN notes. Source access failures still fail only when confirmed; no rubric, video reader, storage or previous results changed. No backend/deployment or other track modifications.
- New full ZIP `SPU-Learning-Auditor-Local-Legacy-0.3.32.zip`: 150 entries, 9,587,108 bytes, SHA-256 `f2c4afb221873a3ec9c13ed8f91e84604e6ac61797abf0c591ed28461840e2a0`, manifest 0.3.32 and ZIP integrity checked. Local artifact only.
- Tests: targeted 19/19 passed (includes mocked DOM API fixture, not real Drive DOM), full Node suite 67/68 passed; existing Chromium Moodle DOM fixture failed after ~20s with ENOTEMPTY in temporary profile cleanup. 103 JS/MJS syntax checks passed. No live accuracy claim or saved PDF acceptance.
- Next: re-scan affected session 2/3 after backed-up unpacked folder update; if unresolved use specific reported reason and attempt diagnostics. Verify real folder metadata and source access; no-ID evidence is name/type metadata only, not proof of each file's contents. Preserve existing video acceptance and rollback to 0.3.31. Backport only after live verification.

## 0.3.33 — Confirmed Drive empty-state fix (30 November 2026)

**Local candidate; user-confirmed 0.3.32 populated-folder acceptance, 0.3.33 live rescan pending.** OWNER screenshots show sessions 12/13 needs_review with loading reason; session 13 Drive screenshot shows "Drop files here / or use the New button." OWNER confirms both folders empty and other folders with files now scan normally. Correct component outcome is fail when empty folder is confirmed and no alternative valid evidence satisfies that component.

- Base verified full LL 0.3.32 ZIP SHA-256 `f2c4afb221873a3ec9c13ed8f91e84604e6ac61797abf0c591ed28461840e2a0`. New `SPU-Learning-Auditor-Local-Legacy-0.3.33.zip`: 151 entries, 9,589,847 bytes, SHA-256 `e09163278d885dc90bfe77dd7453d682da14c7a6ac7ba3b64b53e930598a9a5b`; integrity and manifest entrypoints checked. Local delivery only.
- Only runtime changes: manifest version and `cloud-folder.js` empty-state reader/classifier. Source previously truncated first main root to 2,000 characters and prioritized generic busy flags over definitive empty state. Read rendered main/body text, recognize exact TH/EN empty sentences and screenshot two-line prompt; a strong empty marker, complete page, matching destination, no rows/unrecognized items, no visible progress or network issue can supersede stale aria-busy. True loading, unknown rows, missing authorization/local errors remain unresolved/retry. Positive file-inventory paths and existing fail reasons unchanged. Exact live DOM reason not independently verified.
- Tests: new/previous folder cases 23/23 pass. Full suite initial 69/73: three failures only expected old manifest version; Chromium Moodle fixture ETIMEDOUT. Updated those three version expectations only; targeted rerun 26/26 passed. Combined 72/73 across runs, not a clean full-suite pass. Syntax 103/103. All source files retained; no scoring, video, storage, backend, deployment or other track changes. See included TEST-RESULTS-0.3.33.txt. No 90% accuracy claim.
- Next: owner rescan sessions 12/13 with 0.3.33, confirm not found documents / fail rather than needs_review; compare populated folders and existing video results. Rollback full 0.3.32 if regression. Do not rewrite previously confirmed results automatically.

## 0.3.34 — Rendered empty state and full-course scan (30 November 2026)

OWNER reported 0.3.33 still returned needs_review/loading in independently confirmed empty sessions 12/13, and explicitly requests normal whole-course scanning, not separate manual folder scans. Exact live DOM cause remains unverified. Base SHA-256 `e09163278d885dc90bfe77dd7453d682da14c7a6ac7ba3b64b53e930598a9a5b`; full 0.3.34 ZIP `SPU-Learning-Auditor-Local-Legacy-0.3.34.zip` SHA-256 `136996d12e92c9efc078152ebe43baa110b6d46bdfe9da657a1d24ed7531fef7`, ZIP integrity checked. Local candidate only.

- Normal whole-course background scan calls updated Drive reader through inspectCloudFolder; no separate popup action required. Normalizes flattened empty prompt and smart quotes, distinguishes rendered progress from hidden/offscreen indicators, allows stable foreground observations of definitive empty state on interactive page only with appropriate destination and no rows/unknown rows/network fault/visible progress. Timeout alone never means empty. Existing populated folder handling, LL scoring, video, storage and backend unchanged. Optional popup folder diagnostic is troubleshooting only.
- Targeted tests 30/30, full 75/76 (Chromium Moodle DOM fixture ENOTEMPTY temporary-profile cleanup; not verified passed), 103 non-vendor syntax checks passed. Actual authenticated Drive/Moodle and saved PDF acceptance pending. Rescan full course in 0.3.34, compare sessions 12/13 (expected fail for empty folder with no alternative evidence) and other populated folders. If unresolved obtain actual diagnostic evidence, not speculative fail. No deployment or other-track changes. Rollback 0.3.33.

## 0.3.36 — Dual Audit Mode and full-course folder reliability (30 November 2026)

**Local candidate, not authenticated live acceptance.** OWNER reported 0.3.34 still pending on confirmed empty ECI11167 sessions 12/13 and newly unresolved session 10 despite visible PDF files. OWNER then approved two selectable LL modes and DB-style session detail cards, retaining whole-course scan and existing legacy tolerances. Local 0.3.35 intermediate was not distributed; 0.3.36 includes its reliability changes and the new mode. Full ZIP `SPU-Learning-Auditor-Local-Legacy-0.3.36.zip`: 159 entries, 9,619,088 bytes, SHA-256 `ca1116880510f878b3176f4e5808cff338eac26ffdfdb731d951624497defd28`; ZIP integrity and manifest references checked. No GitHub release or deployment.

- Folder reader: serial deferred Google Drive folder inventory after concurrent linked/media tasks settle; retains 0.3.32 positive evidence path, independently handles row/empty diagnostics, polls past transient script/navigation errors, foreground retries, logs attempt history and avoids diagnostic log failure discarding verified result. Explicit empty/denied/deleted/corrupt evidence -> fail, local/unattributable error -> retry/review. No timeout-to-empty shortcut. ECI11167 session 10 (13 visible PDFs), 12/13 empty fixture verifies full batch and outcome propagation. Exact live DOM root cause not established; authentic rescan remains essential. Other provider errors and video reader unchanged.
- Queue and report persist auditMode `legacy` (default for old jobs/results) or `fully_online`; mode included in course queue dedup; catalog selection mode-aware, fully mode does not use legacy Sheet results as prior completion. Fully Online currently GR/GS only; GN retains old mode. No new payment weights; Fully Online local reports blocked from legacy Sheet/PDF sync and payment finalization. Existing legacy rubric, storage and historical results unchanged.
- Fully Online derives independent 91 required component instances across 15 sessions: course info 1, instructor 1, plan 14, materials 15 (first session combined document), video 15 with legacy credit/time tolerances, Pre/Post 14 each, Podcast 15 (external audio, 600 seconds total and confirmed time), AI Tutor 1 (resolved accessible page, not chat tested), first activity 1; later activities optional. Native Moodle Quiz allowed as explicit exception. Read-only visible question-count probe when supported; minimum 5 each, unresolved count remains review, authorized reviewer may enter verified count. No quiz starts/submissions or chat actions. Course-wide manual reviews 5 separate, no automatic assessment of all rubric content/quality/outcomes. Fully Online report has overview counts/missing/pending sessions, DB-style selectable session cards, evidence links, manual instructor/quiz/Podcast confirmations, history access, diagnostics, print/CSV. Existing legacy UI gains session navigation; no redesign of legacy scoring. TH/EN labels and existing theme; saved PDF and all newly composed sentence translations not verified.
- Tests: targeted 45/45; complete Node run 89/90 with pre-existing Chromium Moodle DOM fixture ETIMEDOUT; 109/109 non-vendor JS/MJS syntax. Included exact logs. No authenticated Chrome/Moodle/Drive acceptance, no >=90% accuracy claim. Next: inspect ECI11167 sessions 10/12/13 and previously passing folders, compare legacy video results, test both modes and mode history/sync isolation, quiz/Podcast/AI Tutor and saved PDF. If unresolved inspect automatically retained internal diagnostics, not speculative failure. Rollback using backed-up 0.3.34 or 0.3.32 for positive-folder baseline.

## 0.3.37 — Fully Online quiz presence exception (30 November 2026)

OWNER explicitly removed question-count verification after seeing Pre/Post review controls in 0.3.36. For Fully Online only, eligible Moodle Quiz or external quiz presence now passes without minimum question count, count scraping or manual confirmation. Confirmed destination failures remain fail and actual unresolved access remains needs_review; alternative eligible evidence can satisfy the component. Removed fully-quiz.js, obsolete count tests and count review UI/message handler; no quiz starts or submissions. Legacy policy, folder/video readers and other components unchanged. Existing stored reports not batch-mutated; reopening Fully Online reports derives current display; rescan for fresh persisted evidence under 0.3.37, especially prior access errors. No deployment or other track changes.

Full ZIP `SPU-Learning-Auditor-Local-Legacy-0.3.37.zip`, 158 entries, 9,623,309 bytes, SHA-256 `a5ed120f50ba63bb6c705afeac7156b806a425faab79f055aa943361a3339cd9`. Targeted 16/16, full 90/91 (existing Chromium Moodle fixture ETIMEDOUT), syntax 107/107. Local ZIP integrity and version verified; authenticated live acceptance pending. Rollback 0.3.36.

## Change log

- 2026-11-24 — เพิ่มข้อมูลปฏิบัติจาก Archive: policy/เวอร์ชันที่มีหลักฐาน, test/ZIP/checksum, regression guard และข้อห้ามข้าม track; Source-grounded enrichment commit `2200787f6e2d`. สถานะดังกล่าวเป็น historical baseline ไม่ได้ยืนยัน runtime วันนี้

- 2026-11-24 — แยก LL ด้วยบริบทจาก §§15–27, 48–56, 63, 66–67, 120–130; ไม่ย้าย Source/ZIP หรือเปลี่ยนผลตรวจ


## 0.3.38 — Drive folder evidence and report clarity (1 December 2026)

**Local candidate only.** Built from the user-provided full 0.3.37 archive (base SHA-256 `A5ED120F50BA63BB6C705AFEAC7156B806A425FAAB79F055AA943361A3339CD9`). Full package `SPU-Learning-Auditor-Local-Legacy-0.3.38.zip`: 160 entries, 9,625,657 bytes, SHA-256 `DFB2B09D8DB0C3B30699FF17602538CA0AA0F4153A3DBA6CFDC4C0BEF4940613`; ZIP CRC and manifest 0.3.38 verified. Stored as a full local package; no GitHub Release or deployment.

- Drive reader now recognizes the exact English prompt `Drop files here or use the "New" button.` as a rendered empty marker alongside Thai/English empty states. A confirmed destination access denial, missing/deleted target, or readable source-error banner takes precedence over stale virtualized rows. Empty confirmation still requires rendered evidence for the matching folder; blank DOM, a timeout, or absent selectors alone do not prove empty. Network/loading/incomplete processing retries up to three attempts; unknown cause remains needs_review. Whole-course serial folder processing is unchanged. Per-attempt and per-poll status, reason, row counts, empty marker, ready state, progress and online diagnostics remain available in the internal report.
- Fully Online session detail heading no longer repeats the overall status badge; the 1–15 selector and per-component cards retain their existing statuses. Result cards use neutral theme surfaces, theme text, status border/badges and theme-aware links including visited links. Contrast measured from configured theme tokens: light main 14.21:1, secondary 5.04:1, link 7.32:1; dark main 13.17:1, secondary 7.68:1, link 8.27:1.
- No Legacy GS/GR criteria, Fully Online criteria, Moodle Quiz exception, Pre/Post presence-only behavior, AI Tutor/Podcast criteria, video tolerance or duration reader, prior audit history, backend, or other track changed.
- Validation: full Node suite 95 passed, 0 failed, 1 skipped because Chromium/test DOM is unavailable for the Moodle DOM fixture; targeted folder/course-batch/Legacy/Fully Online/UI/theme/i18n/PDF-preview tests 50/50; 108 JavaScript/module syntax checks; all 6 manifest references exist. Fixtures cover populated session 10, empty sessions 12/13, access denial, deleted link, source read error, loading/network retry and multiple folders in one course.
- **Live acceptance remains open:** no authenticated live Drive/Moodle page was available to confirm the actual DOM/root cause or re-scan ECI11167 sessions 10/12/13. Tests establish fixture behavior only. No saved report PDF was manually inspected; localization and PDF preview checks are automated. Do not claim live resolution until those checks are completed.
- Roll back by reinstalling full 0.3.37 package (base SHA above); do not rewrite previous audit results automatically.


## 0.3.39 — empty Drive result follow-up (1 December 2026)

OWNER reported that LL 0.3.38 still showed Needs review for teaching materials in session 12, with the message that the folder was still loading. The supplied `dlearning-structure-scan (12).json` contains 304 activities and confirms the Week 12 URL belongs to teaching materials, but it is a pre-destination scan. The supplied `dlearning-audit-diagnostics (4).json` declares version 0.3.38 and contains only the latest 200 tab/media/course events, with no `cloud-folder-evidence` or Drive DOM snapshot. **The exact live Drive DOM cause is not established by these files.**

- Source finding: `readDriveFolderSnapshot` could count unrelated controls with `data-item-id` under the Drive main root as unrecognized file rows. Any such count vetoed a rendered empty-state marker. LL 0.3.39 ignores those controls while retaining genuine unknown rows inside file lists. `pollFolderInspection` requires two consecutive matching empty observations before failing; a PDF appearing on a later poll wins, while visible progress, network fault, source gate, or a genuine unknown file row remains protected. Normal whole-course scan invokes the same reader; no manual per-folder action is needed.
- The diagnostic exporter now includes separately bounded `folderEvents` (last 45 `cloud-folder-evidence` events and full attempt/poll detail) in addition to the rolling general event list. This addresses the observed absence of folder events in the owner's 200-event export. It does not rewrite prior results.
- Full local ZIP `SPU-Learning-Auditor-Local-Legacy-0.3.39.zip`: 161 entries, 9,627,995 bytes, SHA-256 `87F081BFF4F8FB65CD341A1717AE5B79FBB0DF6A77CFFCAF120588C94AFBB115`; CRC, manifest 0.3.39 and six manifest references verified. Full Node suite 97 passed / 0 failed / 1 skipped (Chromium/test DOM unavailable). Focused folder/serial-course suite 14/14; 108 non-vendor JS/MJS syntax checks passed. The simulated whole-course case retains populated session 10 and fails empty sessions 12/13. No authenticated live acceptance or saved-PDF visual check was performed.
- Legacy and Fully Online criteria, Moodle Quiz, Pre/Post, AI Tutor/Podcast, video duration/tolerance, history, backend and other tracks unchanged. Local package only; no release or deployment. Rollback to full 0.3.38 ZIP, SHA-256 `DFB2B09D8DB0C3B30699FF17602538CA0AA0F4153A3DBA6CFDC4C0BEF4940613`.
- Next acceptance: install over a backed-up unpacked folder, run the whole course once, confirm sessions 12/13 teaching materials fail and session 10 remains pass. If unresolved, export diagnostics after the run finishes; inspect `folderEvents` for each attempt rather than assuming a fixed cause from fixtures.

## 0.3.40 — diagnostic-confirmed Drive empty-folder fix (1 December 2026)

The owner installed LL 0.3.39 and exported `dlearning-audit-diagnostics (5).json` after a whole-course scan. It contains 15 `folderEvents`: sessions 1–11 passed from documents (session 10 found 13 PDFs; session 11 found 8 files), while sessions 12–15 ended `needs_review/loading_or_network` after three attempts. Every poll in session 12 has `candidateCount=2`, `structuredRows=0`, `unrecognizedRows=1`, `ignoredControls=0`, `listCount=2`, `readyState=complete`, `networkOnline=true`, `visibleProgress=false`, `renderedPair=true`, `strongEmpty=true`, `visibleRows=0`. The same one unreadable candidate persists alongside actual file evidence in populated sessions. Thus 0.3.39's unknown-row veto suppressed empty confirmation and mislabeled the outcome as loading. The owner-visible Week 12 folder was independently opened in authenticated Chrome: its Drive page showed `Drop files here or use the "New" button.` with no file rows.

In the whole-course Drive reader, 0.3.40 discounts exactly one structural candidate from the empty veto for the two-candidate, one-unknown, zero-recognized-file shape **only when** the rendered two-part empty prompt and visible listing are present. The matched destination URL, no network fault, no visible progress, no row errors and two matching observations remain required. A later PDF wins; an additional unidentified row remains retry. The internal diagnostics now include `ignoredStructuralRows`. This is generic folder logic, with no course ID exception or per-folder user task.

Artifact: full `SPU-Learning-Auditor-Local-Legacy-0.3.40.zip`, SHA-256 `c0d5757eb680645680eb43bb816c7f7764cc777a391040e967622991f0424394`, 162 entries, 9,630,947 bytes; ZIP CRC and manifest references passed. Full Node suite 98 passed / 0 failed / 1 skipped (Chromium/test DOM Moodle fixture); focused Drive DOM 13/13; syntax 108/108. The instructor image/name detector, Legacy/Fully Online rules, Moodle Quiz, pre/post, AI Tutor/Podcast, video tolerance/duration, history, backend and other detectors were not changed. Existing report layout and 0.3.38 contrast/status UI stay as delivered.

Acceptance limit: 0.3.39's actual authenticated Drive view and traces establish the prior failure and visible emptiness, but 0.3.40 has not yet been run by the owner in Chrome. Reinstall the complete extension and run the whole course; verify sessions 12/13 teaching-material cards become fail and session 10 remains pass, then inspect TH/EN and saved PDF. Export diagnostics if any folder is still pending. This is a local artifact only; no production deploy or historical result rewrite. Rollback: reinstall full 0.3.39.

## 0.3.41 — same Google Forms destination, inconsistent Pre/Post (1 December 2026)

The owner supplied a report showing a Pre-test failed and a Post-test Needs review while both evidence links opened the same Google Forms page: `Sorry, the file you have requested does not exist.` Both screenshots support a missing destination. LL 0.3.40's Fully Online scan separately opened each quiz target and sampled `probeAccessGate` only once after tab creation. A provider error that appears after that sample, or an individual probe exception, can yield a different status for two otherwise identical URLs. This explanation is supported by source and screenshots; no per-quiz runtime trace was supplied.

LL 0.3.41 shares one in-flight/completed inspection per exact resolved URL during a whole-course run, so concurrent Pre/Post items on that destination use the same result. The page is polled after Chrome reports completion: two consecutive explicit missing-file/access-denied observations give fail; three stable gate-free observations allow pass; login, loading, missing permission or DOM probe errors stay Needs review. The compact `quizAccessDiagnostics` on each activity records reason and per-poll observations. A future course scan creates a fresh cache. The Fully Online Pre/Post presence-only criterion, Moodle Quiz allowance and all Legacy rules remain unchanged.

Full extension `SPU-Learning-Auditor-Local-Legacy-0.3.41.zip`: SHA-256 `7f70b27c98ecee03be3fe9cb3b61200a643613d4938ae6199f7bf299dec44130`, 165 entries, 9,635,487 bytes. ZIP CRC, manifest refs, module presence and 110 JS/MJS syntax checks passed. Full Node regression 105 passed / 0 failed / 1 skipped (Chromium/test DOM Moodle fixture), including delayed missing Google Form, concurrent same-URL sharing and normal/slow/blocked destinations. The 0.3.41 course run in the owner's authenticated Chrome is still pending; do not claim the two cards have changed on the owner's report yet. No production deployment, backend change or old-result migration. Rollback: full 0.3.40 ZIP.

## 0.3.42 — Fully Online PDF pagination and evidence links (1 December 2026)

The owner supplied a Chrome Print/Save PDF preview where the Session 12 heading and first grid row were stranded at the bottom of a page, with the rest of its cards on the next page. The LL print rule had `.fo-session{break-inside:auto}` inside a two-column grid. LL 0.3.42 applies print-only A4 document styling: a session stays together when it fits, individual cards and evidence table rows avoid splitting, typography grows to 12px, outer framing is lighter and links are visibly underlined. A `beforeprint` handler temporarily opens collapsed Fully Online evidence details; `afterprint` restores the user's on-screen disclosure state. The approved DB screen layout and all audit criteria remain unchanged.

Actual Chrome headless A4 PDF rendering of representative 15-session English and Thai fixtures produced 15-page PDFs. The rendered Session 12 is complete on a single page in both languages, and `pdfinfo -url` confirms clickable evidence links. This verifies the print CSS and browser event behavior with representative data, not the owner's full saved report. Very long individual evidence cards may still exceed an A4 page and need a natural split. Chrome's blue margin rulers/inch labels are preview controls; its printed URL/date/page count are native browser Headers and footers. Disable that checkbox in the Chrome print dialog to remove them; extension CSS cannot change the browser option.

Full local `SPU-Learning-Auditor-Local-Legacy-0.3.42.zip`, SHA-256 `3da5374cfd0b7d79514b5904fc91fd7731490e1b2175447308aa850420375746`, 166 entries, 9,637,703 bytes. CRC, manifest references, full Node regression 105 passed / 0 failed / 1 skipped and syntax 110/110 passed. The owner's authentic TH/EN saved-PDF visual acceptance remains open. No backend, policy, history, other inspector or production deployment. Rollback: full 0.3.41 ZIP.

## 0.3.43 — Fully Online paper table and 0.3.42 print regression (1 December 2026)

The owner installed 0.3.42 and supplied a Chrome PDF preview with blank pages and a huge empty Session 1 border. **0.3.42 has a confirmed print regression.** Its beforeprint handler expanded all evidence disclosures, including long video lists, while CSS kept entire grids/sections together. The owner then supplied the older nine-page `สรุปผลการตรวจสอบรายวิชา_ประเภท_GR_PHY222.pdf` (LL 0.3.20) as a layout reference and asked for its four-column table format only when saving the current Fully Online result.

LL 0.3.43 builds a separate print-only report directly from the **current** `buildFullyOnline(data)` model and activities: cover summary counts, component coverage and five manual course-wide requirements; then 15 session tables with #, component, current result/evidence and current status. The old PDF supplies visual structure only, not Legacy scoring, rubric or cached values. Single evidence URLs remain clickable; large multi-link lists are summarized in the current detail text so an expanded video disclosure cannot generate blank pages. The existing DB screen remains unchanged. The 0.3.42 beforeprint expansion was removed. The Chrome Headers and footers option remains browser-controlled.

Visual verification: headless Chrome printed representative current-model data for TH and EN to A4. Both were six pages, with populated tables, no blank pages and link annotations; the fixture included 15 video links per session and failed empty teaching-material folders in sessions 12/13. This tests the actual print renderer and CSS with synthetic course data, **not** the owner's current saved report, which is still pending acceptance. A focused renderer test verifies 15 sessions, current fail result, manual status and link source. Full Node suite 106 passed / 0 failed / 1 skipped; syntax 112/112; ZIP CRC and manifest refs passed.

Full local `SPU-Learning-Auditor-Local-Legacy-0.3.43.zip`: SHA-256 `871cb3bcb706e3100feebaab434fa35e91117c2e8947f51512a532f464d0d970`, 169 entries, 9,642,790 bytes. No production deployment, backend, history, video or policy edit. If rollback is needed, use full 0.3.41; avoid 0.3.42 PDF print.


## 2026-12-16 — LL 0.3.44 local candidate: DL detection backport

- Owner requested current DL detection approach in LL. Backported explicit Week mapping (BUS111/GEC121 patterns), explicit pre-recorded title versus live banner and plan/material title priority, contextual instructor scan with offline face/QR libraries, and the session-1 interaction recognizer (self-introduction, instructor/peer discussion and questions). Scope GR/GS; preserve Legacy and Fully Online criteria, PDF, local history and folder reader, no GN policy change. Not full cross-track parity: DL nested video/audio folder adapter and other newer quiz/inspection differences not ported. External links require resolved recognized destination; no participation/access guarantee or PDF/OCR-only activity acceptance.
- Full local package SPU-Learning-Auditor-Local-Legacy-0.3.44.zip, 9,929,009 bytes, SHA-256 `c60e77d63f1bb2ba915b2cba64d840f6b485bab89c77bf715124cd227cbced56`, 182 entries, built from verified 0.3.43 archive. 98 targeted assertions passed, remaining full Node suite 106/106 after excluding Chromium fixture that timed out, syntax 118/118, 26 manifest refs, CRC valid. Instructor regression fixture passed. Source and logs inside full ZIP; no authenticated live acceptance, actual PDF visual recheck, deployment or history mutation. Rollback full 0.3.43 archive.
