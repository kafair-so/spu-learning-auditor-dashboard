# Handoff — Web Platform / Dashboard & Services

> สถานะเอกสาร: **Migration baseline 24 พ.ย. 2569** จาก Handoff เดิมถึง §130 และ Source ใน `main` ณ Commit `b1813af93b45`  
> **ไม่ใช่การรับรองเวอร์ชันที่ติดตั้งบนเครื่อง หรือสถานะ production ปัจจุบัน**: ทุกครั้งที่ทำงานต้องตรวจ Source/Release/CI/Runtime ล่าสุดก่อน

> เจ้าของเรื่อง: หน้าเว็บและระบบบริการร่วม **ไม่ใช่ policy ของ Extension ตัวใดตัวหนึ่ง**. ผลต่อ Extension ต้องแจ้งกลับ track เจ้าของเรื่องและ Shared Core

## Architecture และ Source inventory (GitHub main)

| Layer | Path / จุดที่เกี่ยวข้อง | ข้อควรตรวจ |
|---|---|---|
| Dashboard / Home | `index.html`, `README.md` | ตัวกรอง active, กราฟ/KPI, GR/GS และการอ่านชีต |
| Admin / Worker UI | `audit-review.html`, `audit-review.js`, `audit-worker.js`, `audit-api.js`, `audit-bridge.js` | รายชื่อวิชา, queue, role, reviewer action, ack/result, worker heartbeat |
| User/Admin evidence | `audit-evidence.html`, `audit-evidence.js`, `audit-evidence-v2.css`, `audit-report-layout.css` | เปิดผลจาก run ที่เผยแพร่ตรงกับ DB, privacy, overview/session details, source links |
| Shared presentation | `ui-i18n.js`, `audit-dark-complete.css`, `ui-refresh.css`, `audit-system.css` | TH/EN, theme, dynamic text, dark contrast; translated boilerplate vs Moodle source text |
| Server & criteria | `supabase/functions/api/index.ts`, `criteria-12569.mjs`, `review-reuse.js`, `audit-quality.mjs` | authorization, evidence persistence, calculation policy selected by track |
| Database migrations | `supabase/migrations/` | Audit runs, jobs, catalog, sync outbox, RLS and deployment records |
| Release portal | `download-extension.html`, `downloads/dashboard/<version>/release.json`, `parts/`, `.github/workflows/build-dashboard-*.yml` | version/size/hash, link and published artifact match |
| UI regression | `tests/dashboard-appearance.test.mjs`, `tests/audit-evidence-issues.test.mjs`, `.github/workflows/verify-dashboard-appearance.yml` | translated details, status copy, dark mode, misleading media warnings |

**Deployment architecture:** GitHub Pages เป็น Frontend; Supabase API/DB เป็นฐานหลังบ้าน; Google Sheets Main Data และ GRGS_Public เป็นชั้นการเผยแพร่/รายงานบางส่วน. Workflow/Apps Script ที่รันจริงต้องตรวจ runtime ต่างหาก; อย่าใช้ Source commit แทนหลักฐาน deployed version

## Data-flow / Sync contract

`Extension → audit job/result + evidenceSnapshot → Supabase audit_runs/public_course_results → gr_sheet_sync_outbox → Main Data (GR 69/1 V/W/X) → GRGS_Public → Dashboard`

- `course_id` เป็น Course ID จาก Moodle URL; แยก Group/Term/track เพื่อไม่ส่งผิดชีต
- คะแนนภายในและเหตุผลการตรวจไม่ควรออกไปใน Public ที่ไม่ได้อนุญาต; User view แสดง published overview + weekly components
- **Main Data verified ≠ Supabase saved**: ต้องยืนยัน outbox state/row V/W/X และการคำนวณ GRGS_Public; ไม่อ้างซิงก์เสร็จจากการเปลี่ยน Public projection
- การตรวจ/ส่งซ้ำต้อง idempotent ไม่เปลี่ยน run โดยไม่มี guards และไม่ทำลายประวัติ/การยืนยันผู้ตรวจ
- รายงานผลที่ส่งผู้บริหารต้องตรวจกำหนดช่วงเวลาและ publication snapshot ใหม่; จำนวนรายวิชาเปลี่ยนตาม active semester

## ประวัติสำคัญที่แยกจากตัวตรวจ

- Catalog/active 160 vs 163 (§§1–14); main data / sheet routing (§§77–82)
- หน้าคิว/หลักฐาน/แผงคำแนะนำ (§§83–88, 96, 108–109)
- Worker retry, HTTP 546, ack และ Apps Script performance (§§93–99)
- การตรวจสอบคะแนนของ GR (§§100–110) เป็น **ผลในข้อมูล production ตามเวลานั้น** ไม่ใช่ policy ถาวร
- อัปเดตหน้า Download version drift (§112)
- TH/EN/Dark/Light (§113), video warning evidence (§116), localized lesson plan/materials/status (§§118–119)
- การแก้ข้อมูลเฉพาะวิชา (§§103, 109, 114–115) ให้รักษาเหตุผล, reviewer trace และไม่ทำเป็น global rule โดยพลการ

## Known risks / สิ่งต้องตรวจเมื่อเปิดงาน

1. **Supabase API safeguard**: §114 บันทึกว่า `applyLegacyMoodlePrePost` ถูก commit แต่ deploy API ล้มเหลวเพราะ npm package dependency; **ยังไม่ได้พิสูจน์ runtime รุ่นล่าสุด ณ 24 พ.ย.** ให้ตรวจ function version/code deployment ก่อนเชื่อว่า active
2. **Shared presentation**: Automated i18n/dark mode ผ่าน แต่หลายจุดยังต้อง live browser acceptance ทั้ง User/Admin โดยเฉพาะข้อความสร้างภายหลัง, รูปแบบวัน และ PDF
3. **Outbox**: §99 มี queue delivery แบบ durable; ต้องยืนยันการ drain และ lease จริงเมื่อมีรายการค้าง
4. **Security**: Owner/Super Admin/ผู้สอน/Anon แสดงข้อมูลไม่เท่ากัน; ทดสอบสิทธิ์เมื่อแก้ public evidence หรือ RLS
5. **Release portal**: สาย DB/DL อาจมีหน้าโหลด/ไฟล์ร่วม; ห้าม hardcode latest DB เป็น DL เวอร์ชันปัจจุบันโดยไม่แยก track

## Web change acceptance

- [ ] GitHub SHA/Pages run status **completed/success**
- [ ] Browser login จริง: Admin queue, User evidence, review modal, mobile width, both languages & both themes
- [ ] API authorized/unauthorized contract และ data privacy ไม่เปลี่ยนโดยไม่ตั้งใจ
- [ ] Single-course test ว่า saved result, public evidence, GRGS_Public และ Main Data แสดงตรงกัน
- [ ] Regression fixture ของ media warning ไม่กล่าวหาลิงก์เสียจาก `skipped_recording` / ไม่มีเวลา
- [ ] Handoff ของ affected Extension ระบุ compatibility decision; Shared Core parity อัปเดตหากพฤติกรรม reader เปลี่ยน


## Operational troubleshooting — Evidence / Queue / Sync

| อาการ | จุดที่ควรเริ่มตรวจ | ห้ามสรุปเร็วเกินไป |
|---|---|---|
| User/Admin ผลต่างกัน | `audit_runs` ล่าสุดที่ published, `public_course_results`, `evidenceSnapshot` และ cache | ไม่ใช่ทุกครั้งที่ต้องรัน Extension ใหม่ |
| คะแนนใน Supabase ถูกแต่ Sheet ยังเก่า | `gr_sheet_sync_outbox` state/lease/run, Worker polling, Google Sheet V/W/X, GRGS_Public formula | `saved` ไม่เท่ากับ `verified` |
| วิดีโอเปิดได้แต่ banner บอกเปิดไม่ได้ | `mediaStatus` ของ video จริง เทียบ recording skipped และข้อความจาก UI | อย่านับทุก LiveRecord เป็นลิงก์เสีย (§116) |
| สลับ EN แล้วไทยค้าง | `ui-i18n.js`, dynamic nodes, raw/last source and templates, language storage, PDF output | ไม่แปลชื่อไฟล์/ข้อความที่ผู้สอนสร้าง (§§113,118–119,130) |
| คิวซ้ำ/ผลหาย | job id/run id, ack/retry, prior review decisions, outbox; ตรวจ `audit-review.js` และ API | retry ไม่ควรทำ score/review ย้อนหรือสร้าง run ซ้ำ |
| หน้าโหลดแสดงรุ่นไม่ตรง ZIP | manifest, Release JSON, checksum parts, admin hardcoded version, Pages cache | เปลี่ยน label หน้าเว็บไม่ได้แปลว่า ZIP ที่ติดตั้งเปลี่ยน (§112) |

### คำสั่งตรวจรับก่อนส่งรายงาน

1. อ่าน source version และ GitHub Pages workflow ของ Web แยกจาก Extension ZIP workflow
2. ถ้ามีการเปลี่ยน publication ให้ตรวจจำนวน active Course IDs, latest/published run, public status, review evidence และ sync state ณ เวลาเดียวกัน
3. ไม่ส่งผลคะแนนกลับ Sheet หรือยืนยันการเปลี่ยน status ด้วย SQL ที่ไม่ guard latest run + reviewer decision + no-job/no-lease
4. หน้า Evidence ของ User ต้องไม่เผย internal scoring/reviewer-only action และต้องแสดง overview + sessions ตามผล published จริง
5. Test ไฟล์ `tests/dashboard-appearance.test.mjs` และ `tests/audit-evidence-issues.test.mjs` ก่อน release UI; automated test ไม่ใช่การรับรอง authenticated Chrome

## Change log

- 2026-11-24 — เพิ่มข้อมูลปฏิบัติจาก Archive: policy/เวอร์ชันที่มีหลักฐาน, test/ZIP/checksum, regression guard และข้อห้ามข้าม track; Source-grounded enrichment commit `2200787f6e2d`. สถานะดังกล่าวเป็น historical baseline ไม่ได้ยืนยัน runtime วันนี้

- 2026-11-24 — แยก Web Platform ownership ออกจาก 4 Extension; ไม่แก้ runtime, DB, API หรือคะแนน


## 2026-11-24 — Dark Mode layered surface / visual separation (Web Platform)
- User screenshot `audit-review.html` showed insufficient visual separation: page, command center, scope cards, GR course picker, queue ring, status counters and running queue shared nearly identical navy surfaces. Main cause: `audit-dark-complete.css` had a large selector list applying the same `--dark-card`/border to many nested widgets and a second group applying a single `--dark-soft`.
- Updated only **dark stylesheet**: neutral near-black canvas `#0c131d`, raised slate panel `#1b2a3a`, secondary controls `#24384c`, raised widgets `#2c4460`; muted text `#bfd0e1` with calculated contrast ≥4.5:1 against all 3 surfaces, main text `#f2f6fd` ≥7:1 against panel. Command center has subtle blue-toned hero; scope selection blue, criteria warm amber stripe, course search teal-tinted dashed zone; queued blue, running green, completed teal and failed red are distinct without relying on color alone; card border+left stripe preserved. Focus-visible outlines, labels/placeholder contrast and compact mobile layout maintained.
- Files: `audit-dark-complete.css`, `audit-review.html`, `audit-evidence.html`, `tests/dashboard-appearance.test.mjs`. Cache-buster `20261124layered1` in both HTML pages. No change to Light mode, criteria, scoring, queue operations, data, API, authentication, or extension ZIP.
- Automated check verifies token presence, focused UI selectors, static AA muted contrast, AAA primary contrast, cache keys, and existing i18n/theme regression. **Browser-authenticated visual acceptance still required** (Admin command center, queue empty/running/error, User evidence, Light mode, mobile widths); automated CSS tests cannot certify actual computed style in live Chrome. Source commit `11c3fc8a2462327e4baaac357409cd4f39724f12`. Verify dashboard appearance run [45319974926](https://github.com/kafair-so/spu-learning-auditor-dashboard/actions/runs/45319974926) **completed/success**. GitHub Pages run [45319974462](https://github.com/kafair-so/spu-learning-auditor-dashboard/actions/runs/45319974462) **completed/success**. Both Admin/User HTML use `audit-dark-complete.css?v=20261124layered1`. Live authenticated visual screenshot acceptance is still open; no user outcome inferred from automated checks.


## 2026-12-04 — Cancel current central audit (web/API only)

- User requested a way to abandon an active run without persisting results during network failure. IAI239 (course 21519) job f821c1ef-8579-49a9-86e8-3aff047d3732 was conditionally cancelled in the live queue at 09:39 ICT; verified 0 running jobs for that course, previous published_run_id unchanged. No audit result/history/Sheet record was changed by that operation.
- Branch adds a separate authenticated `POST /v1/admin/jobs/:jobId/cancel-running` and read-only `GET /v1/admin/jobs/:jobId/state`; running-only atomic row update, terminal cancellation, retire job_key, preserve completed results. Existing live `record_audit_result_v2` row lock and running guard verified. `submitResult` rejects cancelled jobs before evidence upload, rechecks status before upload; the RPC remains the commit authority. A cross-client race can leave an unreferenced storage upload, but cannot publish a cancelled run if cancellation wins the row lock. No automatic removal of evidence.
- UI stops claiming/submitting, checks exact job state, drops result-ready state of cancelled jobs via existing ACK only after completion. A running legacy Extension cannot be interrupted by website alone; it may continue until completion, and a local report may exist. The user explicitly asked not to modify Extension; do not promise immediate local termination or ACK while running. Resume manually after cancellation and clear any cancelled result first. Existing local and central controls otherwise unchanged.
- `tests/worker-cancel-current.test.mjs`: 12 backend + 8 UI mock assertions verified by executing extracted branch functions; syntax of web JS verified. Real authenticated browser and cross-client acceptance not yet run. Live criteria-12569.mjs differed from repository main: preserve currently deployed dependency exactly if deploying this narrowly scoped API change, do not include unrelated scoring changes. No changes to DL trial branch/ZIP.
