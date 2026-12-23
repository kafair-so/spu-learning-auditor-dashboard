# Handoff — DL / Dashboard Legacy

> สถานะเอกสาร: **Migration baseline 24 พ.ย. 2569** จาก Handoff เดิมถึง §130 และ Source ใน `main` ณ Commit `b1813af93b45`  
> **ไม่ใช่การรับรองเวอร์ชันที่ติดตั้งบนเครื่อง หรือสถานะ production ปัจจุบัน**: ทุกครั้งที่ทำงานต้องตรวจ Source/Release/CI/Runtime ล่าสุดก่อน

> **DL = Dashboard Legacy** — Dashboard-side Legacy checker, queue, evidence/result export และเกณฑ์ `legacy_12569` ที่ใช้งานตาม scope. **ไม่ใช่ DB current**.

## Code & Release inventory

- GitHub Source: `release-src/dashboard-0.13.35/`, `release-src/dashboard-0.13.37/`, `release-src/dashboard-0.13.38/`, `release-src/dashboard-0.13.39/`
- Build scripts: `release-tools/patch-dashboard-0.13.38.py`, `release-tools/patch-dashboard-0.13.39.py`, `.github/workflows/build-dashboard-0.13.39.yml`
- Release manifest: [`downloads/dashboard/0.13.39/release.json`](../downloads/dashboard/0.13.39/release.json) → **0.13.39**, ZIP 9,330,641 bytes, 24 parts, SHA-256 `046E50F1CA0D2C03991DC8D09F617691CB8F0B8D3DF88EDA5E2C53D814B0533B`
- Release/Source verified **ใน GitHub**, ไม่ได้ยืนยัน Chrome ที่ผู้ใช้ติดตั้งอยู่จริง ณ 24 พ.ย.

## Policy / Criteria (scope-locked)

- `criteria_mode=legacy_12569`, `semester_code=1/2569`, course group=GR เป็นขอบเขตที่ระบุสำหรับงาน DL ชุดล่าสุด
- Theory 100 คะแนน, ผ่าน **70**; practical 50 คะแนน, ผ่าน **40** โดยต้องรักษา mandatory gates ตาม track; รายละเอียด policy ต้องอ่าน `supabase/functions/api/criteria-12569.mjs` กับ matcher/source ของรุ่นจริงก่อนแก้
- Video tolerance ผ่อนปรนตามหน่วยกิตและครั้งเรียน (§§101–104), และ Moodle Quiz ผ่อนปรน Pre/Post **เฉพาะครั้ง 2–10** (§114), อย่าขยายขอบเขตเอง
- Instructor missing-name waiver **ไม่ใช่รูปทั่วไป**: ต้องมี contextual instructor photo/contact และ reviewer provenance ตาม scope (§§111, 114)
- หากคะแนนหรือสถานะใน DB ถูก manual-correct แล้ว ต้องไม่ให้รันเก่าทับผลโดยไม่มี guard

## Critical chronology / lessons

- §§77–82 — ข้อมูล GR/GS Sheets, scope และกรอบการ Sync
- §§83–92 — evidence review UX, video duration, false-positive instructor, structure problems
- §§93–100 — retry/ack/queue, result reconciliation and 1/2569 scoring
- §§101–107 — credit-aware tolerance, case-based fixes, topology repair Extension 0.13.37
- §§108–109 — User evidence overview/weekly details + ALB311 manual correction
- §110 — full GR regression investigation (read-only) and 13-course first shortlist at the time
- §111 — 0.13.38 contextual instructor + provider retry; §112 — admin version drift (Web Platform)
- §114 — 0.13.39 Moodle Pre/Post and scoped instructor-name waiver; 43 production corrections, outcome changes (historical snapshot)
- §115 — ICT306 reviewer-confirmed activity classification (course-specific; not global new Quiz rule)
- §116 — BUS431 warning misleading (Web Platform), **not** grounds to change 53/100
- §117 — 2 older-pass/current-nonpass cross-criteria cases BUS431/MKT453; cannot compare old 80 vs new 70 as same policy

## Unresolved technical/operational risks

1. **Server fallback not deployed in §114**: Source committed `applyLegacyMoodlePrePost`, deploy failed on npm dependency; verify live Supabase API before claiming active (may have changed since).
2. **Main Data Sync**: durable outbox & worker must confirm row V/W/X, GRGS_Public. Do not claim success from Supabase projection or score alone.
3. **Live provider playback**: OneDrive/Drive/Vidyard click-to-play, duplicate URLs, duration confidence; old/new same asset comparisons need verified matching not broad reuse
4. **Instructor false negative/positive**: ALB311, IAI239, EBC340, FDM313 fixtures; don't blanket restore all old instructor passes
5. **Old current vs new legacy score**: BUS431/MKT453 history is cross-criteria, not proof of score loss on identical rubric
6. **Version pinning**: Do not overwrite DB current by treating latest `downloads/dashboard` as universal DB release

## Acceptance and release

- [ ] Manifest/release.json/ZIP hashes match downloaded artifact and admin version text
- [ ] GR 1/2569 course-group/course ID/credits/track guards verified
- [ ] Relevant Moodle Quiz and recording/VOD fixtures pass at scanner and scorecard
- [ ] Reviewer decisions, audit history and public score remain consistent
- [ ] Worker publish & outbox sync verified if outcome changes
- [ ] Handoff update + Shared Core compatibility note before port to DB/LC/LL


## Operational baseline — DL 0.13.39 และ production-safe guard

| หัวข้อ | แนวปฏิบัติจากหลักฐานใน Archive |
|---|---|
| Source | ใช้ release 0.13.39 ที่มี `release.json` hash ยืนยัน; `supabase/functions/api/criteria-12569.mjs` เป็น Source policy แต่ **runtime อาจ deploy คนละรุ่น** |
| Scope | GR, `semester_code=1/2569`, `criteria_mode=legacy_12569`; ห้ามให้ GS, DB current หรือ LL หลุดเงื่อนไข |
| คะแนน | Theory 100/70, practical 50/40 และ mandatory gates; อย่ายกคะแนนเดิมจาก current 110/80 มาเทียบตรง ๆ |
| Quiz | §114 พบ regression Pre/Post eligible Moodle Quiz ช่วง Session 2–10; 0.13.39 ปรับ `presentQuiz`; ห้ามนับย้อนหลังช่วง 11–15 โดยไร้ policy ใหม่ |
| Instructor | รูป/ชื่อ/ช่องทางติดต่อต้องอ่าน context ให้ถูก; การอนุโลมขาดชื่อที่ §114 ใช้กับ ICT218 มี trace ไม่ใช่การให้อภัยทุกรายวิชา |
| Video | §116 BUS431: 34 VOD ที่ `duration_read`, 30 LiveRecord ที่ skipped — ข้อความคำเตือนผิด ≠ URL เสีย; เวลาไม่ครบยังไม่ผ่าน |
| การยืนยัน | ห้ามละเมิด reviewer decision หรือ override manual score โดยไม่มี evidence mapping/trace |
| Publishing | Supabase score+public projection ต้องสอดคล้องกัน และ outbox verified/Google Sheets V/W/X จริงก่อนบอก Sync สำเร็จ |

### Regressions ที่ต้องป้องกัน

- **ALB311**: instructor/photo+QR และ Session 9 video time old/new mismatch. ระวัง replay/regression (§109)
- **ICT218**: 58→73 เพราะ Moodle Quiz tolerance และ reviewer-confirmed instructor name waiver (§114)
- **ICT306**: Course ID 21261, activity under end-of-session heading though named Post-test, reviewer explicitly reclassified one activity; นับครั้งที่ 1 เท่านั้นและห้ามให้ Pre/Post ซ้ำ (§115)
- **BUS431**: Course ID 21302, คำว่า “เปิดปลายทางไม่ได้” ผิดจากการสร้างข้อความ; video score ไม่ได้เปลี่ยนจาก UI fix (§116)
- **MKT453**: old passes/current nonpass เป็นการเทียบ **ข้ามเกณฑ์**; readback พบ video durations/duplication/access issues ไม่ใช่ข้อสรุปว่า defect เดียว (§117)

### Production correction rules

1. ตรวจ latest published run ID, audit mode/group/semester, review confirmation และหลักฐาน `evidenceSnapshot` จริงก่อนคำนวณ
2. ทำ independent score replay และ guard MD5/source payload, no queued/running job, no active outbox lease
3. เก็บ original criteria, scorecard, reviewer decision และเหตุผลก่อนเขียน; แก้เฉพาะ applicable criterion ไม่ sweep ทั้งวิชา
4. เปลี่ยนคะแนนโดยไม่มี outcome change ต้องตรวจ public projection เท่ากับ source; หาก outcome change ต้องสร้าง/ติดตาม outbox sync ไม่อ้างว่า verified ทันที
5. ดูไฟล์ `HANDOFF_WEB_PLATFORM.md` เมื่อต้องเปลี่ยน API/Schema/Cloud Worker; ห้าม Deploy server จาก commit ที่ยังไม่ยืนยันความตรงกับ production
6. ไม่ให้ตัวยืนยัน / manual correction เก่าถูกตรวจซ้ำด้วย Extension รุ่นก่อนหน้าแล้วทับผลโดยไม่ตรวจ

## Change log

- 2026-11-24 — เพิ่มข้อมูลปฏิบัติจาก Archive: policy/เวอร์ชันที่มีหลักฐาน, test/ZIP/checksum, regression guard และข้อห้ามข้าม track; Source-grounded enrichment commit `2200787f6e2d`. สถานะดังกล่าวเป็น historical baseline ไม่ได้ยืนยัน runtime วันนี้

- 2026-11-24 — แยก DL จาก current DB; จุดอ้างอิง Source เป็นรุ่น GitHub 0.13.39; ไม่มีการตรวจใหม่/เปลี่ยนคะแนน


## 2026-12-09 — DL 0.13.43 production release and current GR scope

- User confirmed courses removed from GRGS_Public are faculty-approved exclusions because there are no learners; retain all historical results, exclude from current queue/report. Live read: 140 unique current GR IDs, 149 active GR DB IDs, nine retired (21378,21442,21443,21454,21455,21457,21469,21476,978). Do not infer additional exclusions solely from the students column (some retained rows report zero). 
- API: sync uses validated current catalog, confirms removals against second consistent fetch, retains 20% shrink/replacement guard, deactivates only retired GR entries and cancels their queued jobs; no score or history deletions. Claim uses exact current course ID/profile/credits and skips stale jobs with retired job key, stops safely on catalog outage. Single enqueue checks membership. 148 assertions executed against read-only current catalog + mocked database, including all 140 current exact profile/credit matches, no write on fetch failure, stale job followed by valid claim. No live bulk enqueue initiated by assistant.
- API deployed as version 65 with existing live criteria and other dependencies unchanged (index.ts only). Web queue status includes current scope count and retired count. Extension production build from pinned DL 0.13.42 trial source commit 24d5b22a606860ebca38a022c95367a056ac90a5 and SHA-verified 0.13.39 archive; regression tests before version/manifest promotion, 0.13.43 production identity and enabled Dashboard publishing. Workflow packages and publishes ZIP parts with SHA-256 to existing Download page. Actual authenticated full-course runs remain user acceptance. Do not merge entire trial branch or change unrelated criteria. 


## 2026-12-09 — DL 0.13.44 stop current and resume queue

- User reported IAI239 stuck after central cancellation, with 124 queued jobs unaffected. User explicitly needs stop current for fixing errors or ending the workday, then return to the same course without saving partial findings. The old web-only action could not release a running legacy Extension. New coordinated stop/resume command (0.13.44) persists a stop marker on the exact cancelled job, closes only audit-owned tabs for that run, discards uncommitted staging, and prevents late callbacks from restoring result_ready. If the old executing central task remains blocked after owned-tab cleanup, the Extension reloads itself and the page reconnects; never reload during an unregistered tab creation or when central job is merely waiting behind unrelated local work. Chrome tab cleanup and automatic reload need real-browser acceptance.
- Explicit Start (including after Chrome/browser/Extension reinstall) resumes the authenticated worker's persisted stopped job as a distinct new job ID, retains criteria/semester and prioritizes it, then continues remaining queue. Resume is idempotent; removed course not requeued; no automatic resume from a stop action. Completed jobs remain unchanged, stop-after-current remains separate. Cancellation is not an audit result. Local reports are committed only after confirmed central delivery; staged report is hidden from status response. Existing score formulas and evidence detectors unchanged, server quiz revision allowlist includes 0.13.44. Central result publication lock remains authoritative; no old published data is deleted.
- Release builds from verified 0.13.43 archive with narrowly scoped overlay; test workflow runs stop/resume, prior instructor/folder and worker bridge regressions. The new worker contract requires upgrading the Extension and refreshing the Dashboard. No full audit initiated by assistant.


## 2026-12-11 — DL 0.13.45 explicit Week mapping

- User confirmed BUS111 (21235): follow Week labels even when physical Thai ordinal is offset; welcome/introduction/Week 0/Week 1 all map to session 1, Week 2..15 map to their actual numbers. GEC121 (962): use explicit Week headings only; exclude General, ADDITIONAL RESOURCES, ADDITIONAL INFO, UNIT 1 ACTIVITY, UNIT 2 ACTIVITY from weekly scoring. Two Week 15 sections share session 15. Course-level instructor scan remains independent under existing policy.
- `legacy-week-mapping.js` is a narrowly scoped GR 1/2569 topology repair, only for a complete monotonic Week 1..15 series with either corroborated Week 0 / ordinal offset and recognized opening headings, or recognized supplemental boxes and no conflicting numbered headings. Unknown, incomplete, reversed or conflicting layouts retain existing review rules; saved reviewer mapping takes precedence. Excluded rows are retained as evidence but cannot expand into other weeks' folder children or contribute to weekly quiz scoring. Existing duplicate-media rules, scoring, instructor detection, and stop/resume unchanged.
- Regression fixture uses actual stored topology rows from BUS111 run dedea33b-369d-4a8f-a5c5-0d139fb23643 and GEC121 run 005acad3-b9ff-4a4a-99d0-69f32125a8c8. 93 exact mapping/exclusion/negative-case assertions pass. No historical results or live scores changed. Build starts from SHA-verified 0.13.44 ZIP and reruns previous regression suites. Server only extends the existing revision allowlist to 0.13.45. Authenticated full-course rerun remains required; separate catalog-unavailable incident not changed.


## 2026-12-16 — DL 0.13.46 classification candidate (not production)

- DES112 (21366), legacy GR 1/2569: old run 4913f6b2-6626-4b50-9a7c-b940cc3fce6c (0.13.44) and new run 9e248411-82a9-4a0d-a369-36b062d5f413 (0.13.45) read-only comparison. Five identical Moodle activity IDs 3069556–3069560 and Vidyard destinations changed from video/duration_read (1467 s) to recording/unprobed (0 s) after title/section/group context changed. Session 10 both versions classify all three verified PDFs as plan because of shared plan banner; explicit titles show one plan and two materials. Separate issue from Week mapping overlay. No historical score or database changes.
- Candidate overlay on SHA-verified 0.13.45 ZIP: GR legacy-only wrapper repairs explicit pre-recorded URL title vs explicit live group; reviewer overrides, explicit live titles, generic/supplementary/assessment titles retained. Resolve destination before timing; explicit Live Record filename remains excluded for repaired items. Separate plan/material helper uses explicit title, then resolved filename for generic names, then existing banner fallback; used in checklist and mandatory evidence recompute. No rubric, Week mapping, stop/resume or unrelated track change. No historical duration reuse. Opaque provider URL is not proof of actual lesson content: DES112 item 3069569 was previously labelled Live Record and later renamed as pre-recorded; verify its actual content with reviewer before final score confirmation. Historical comparison safeguard not implemented in this candidate.
- Commit 7bb1edf7a09a99052a49f47f87198ee072292bfa, validation run 49738040570: CI success, 34 targeted assertions, 93 Week mapping, 26 stop/resume, 33 instructor, 77 DL trial assertions plus prior instructor and worker bridge tests. Candidate ZIP artifact 16971430838 (not published to download page). Authenticated browser rerun and server revision allowlist verification required before production release. Do not install on live publishing worker as-is. No production deployment or score write.


## 2026-12-16 — deferred single-course queue incident

- CBC216 (21463): API POST /v1/admin/jobs/course logs 07:25–07:45 UTC show four HTTP 503 `legacy_course_profile_catalog_unavailable` and two HTTP 202. Each request re-fetches GRGS_Public with 15-second timeout. CBC216 retry job 9927c492-7c35-4ac0-96d5-695c029a8706 queued successfully at 07:35:38 UTC. User deferred queue/API fix. Preserve catalog scope validation; no DB or API changes for this incident.
- User requested latest candidate on website download page. Candidate remains test-only until authenticated rerun and production API compatibility are confirmed (deployed API v68 revision allowlist ends at 0.13.45). Preserve 0.13.45 fallback and label 0.13.46 test-only; no backend deployment.


## 2026-12-16 — DL 0.13.47 local candidate: first-session interaction

- Owner clarified that first-session end activity includes student self-introduction and asking/discussing with the instructor or peers. Added session-1 recognition of explicit interaction titles in native Forum/Chat/Assignment/Choice/Feedback, resolved known interaction links, and explicit learner-directed activity text. Protect assessment/media/AI Tutor/bio/announcement exclusions and existing manual decisions; do not count bare banners. No new scoring weights. External URL resolution is not proof of participation or destination access; file contents and OCR-only instructions not verified.
- Full local package SPU-Learning-Auditor-Dashboard-0.13.47-candidate.zip, 9,682,061 bytes, SHA-256 `94b1ea1d6c3910a9bcec97db1ca11fea624725ebb670af0e11d7a478d83fcf82`, 141 entries, built from exact 0.13.46 candidate. Targeted assertions 98 passed; full Node suite 43/45 (two static assertion failures reproduced on unchanged 0.13.46 baseline); syntax 96/96, 26 manifest refs and ZIP CRC valid. Source and test logs inside local ZIP. No authenticated Chrome acceptance, API deployment, website update or historical score change. API v68 allowlist remains through 0.13.45. Rollback to 0.13.46 candidate or supported 0.13.45. Deferred single-course queue issue unchanged.

## 2026-12-17 — DL 0.13.47 release
Owner requested full web release. SHA-256 6460050A98183A5A9E35F942163BBA343521CDADB90721C0BABC6C004EE37D83, 9674005 bytes, 25 parts. Updated stale test assertions for cancellation wrapper and capacity checks on both paths. Node 45/45, 98 interaction assertions, ZIP CRC, manifest paths, download script reconstruction with simulated DOM and 168 quiz cases passed. API v69 active, adds only 0.13.47 to rev2 quiz handling. No score migration. Authenticated Chrome/Moodle and real submission still unverified. Check one GR session with intro forum and later quizzes before bulk use. Fallback download-extension-0.13.45.html. LL unchanged.

## 2026-12-18 — API v70 GR catalog resilience
Five 503s around 09:25–09:27 ICT at ~15 s. Use service-only gr_catalog_cache for positive queue lookups (<300 s from read start). No instructors or scores stored. Live read 30 s plus one 8 s transient retry. No cache for sync, confirmation, or resume. Never cancel on a cached miss or transport failure. Run node tests/gr-queue-cache.test.mjs. Existing worker retries in 15 s. No queue reset, score migration or DL release. To roll back redeploy v69 sources and previous web client. Cache can remain unused.

## 2026-12-21 — API v71 GR roster sync
Standalone reviewer action compares live GRGS_Public against active GR by Moodle id. No new queue. Removals require independent reread plus 69/1-GR comparison (reviewer attestation if private). Refuse conflicts, stale plans, >20% removals and running affected jobs. Transaction preserves audit history and supersedes pending/blocked outbox. Existing queue-all flow unchanged. Run node tests/gr-catalog-preview.test.mjs. Current 136 active after 21471 and 21473 retired. Rollback to API v70 and preceding UI together.

## 2026-12-22 — Dashboard 0.13.48 and API v72
GR legacy 1/2569 handles trailing Week 16 after complete weeks 1–15 and excludes unrelated sections for GEC121. API accepts the new quiz revision. Local tests passed 46/46. Sheet sync retries are independent of section mapping.

## 2026-12-22 — API v73 GR sync
Allow 35 seconds for the authenticated V/W/X reply within the worker's 45s request. Stop after five unsuccessful attempts and surface the cause, count and next eligible retry in Bangkok time. Preserve the six-minute guard against overlapping Apps Script executions. Public W/X alone cannot verify a private row. For blocked rows check private V/W/X and course identity against the current published run before reconciliation. Run node tests/gr-sheet-retry.test.mjs.

## 2026-12-23 — API v74 GR roster
Reconcile before worker startup and bulk queue creation. Check removals against a second public snapshot and 69/1-GR before applying through apply_gr_catalog_preview. If the private tab cannot be read automatically, use the existing manual preview and reviewer confirmation. A conflict blocks removal. The roster update preserves historical results and creates no jobs. Test with node tests/gr-catalog-preview.test.mjs and node tests/gr-worker-start.test.mjs.
