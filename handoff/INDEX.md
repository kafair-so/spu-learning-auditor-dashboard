# SPU Learning Auditor — Handoff Index

> สถานะเอกสาร: **Migration baseline 24 พ.ย. 2569** จาก Handoff เดิมถึง §130 และ Source ใน `main` ณ Commit `b1813af93b45`  
> **ไม่ใช่การรับรองเวอร์ชันที่ติดตั้งบนเครื่อง หรือสถานะ production ปัจจุบัน**: ทุกครั้งที่ทำงานต้องตรวจ Source/Release/CI/Runtime ล่าสุดก่อน

## Quick start — ต้องอ่านอะไรไม่ให้ข้อมูลคลาดเคลื่อน

**Handoff แต่ละฉบับมีรายละเอียดปฏิบัติที่คัดออกมาจาก Archive เพิ่มแล้ว**: Policy snapshots, historical release/test evidence, regression fixtures, safety/rollback gates และงานเปิดค้าง. แต่ต้องอ่าน `source` รุ่นที่ใช้จริงก่อนทุกครั้ง โดยเฉพาะ DB/LC ที่เคยเก็บ ZIP ในเครื่อง Local ไม่ใช่ใน GitHub ทั้งหมด.

`DB/LC/DL/LL/QA` **ห้ามแชร์ตัวเลขเกณฑ์หรือภาคเรียนโดยอัตโนมัติ**: DB/LC current ในเอกสารรุ่น 0.13.34/0.13.27 = 80/110 + mandatory; DL 1/2569 theory 70/100 practical 40/50; LL legacy ระบุ 70/100/40/50 ในประวัติช่วงหลัง. รายละเอียดอาจเปลี่ยนใน runtime; ให้ถือ source+policy+scope เป็นตัวตัดสิน ไม่ใช้ข้อความสรุปนี้แทน code.

## เริ่มงานจากตรงนี้

โครงการนี้แยก Handoff ตาม **สายพัฒนา (track)** ไม่ใช่แยกเลข release ทุกตัว และแยกมาตรฐานการตรวจออกจากเกณฑ์ให้คะแนนของแต่ละสาย

| เอกสาร | เจ้าของเรื่อง / ขอบเขต |
|---|---|
| [Shared Core](HANDOFF_SHARED_CORE.md) | พฤติกรรมที่ควรนำไปใช้ร่วมกัน: course parsing, classifier, media reader, instructor evidence, error semantics, parity และ acceptance |
| [Web Platform](HANDOFF_WEB_PLATFORM.md) | GitHub Pages, Admin/User evidence, Dashboard, APIs, Auth, Supabase, Sheets, Sync, i18n และธีม |
| [DB — Dashboard](HANDOFF_DB.md) | Extension Dashboard สายเกณฑ์ปัจจุบัน; เกณฑ์/รุ่น/issue/ทดสอบเฉพาะ DB |
| [LC — Local Current](HANDOFF_LC.md) | Local Current; ความสามารถออฟไลน์/การออกผล/เกณฑ์เฉพาะ LC |
| [LL — Local Legacy](HANDOFF_LL.md) | Local Legacy; legacy criteria, GN, PDF, local releases และ issue เฉพาะ LL |
| [DL — Dashboard Legacy](HANDOFF_DL.md) | Dashboard Legacy; คิวกลาง/GR 1/2569/legacy_12569 และ integration ในสาย DL |
| [QA — Course QA Auditor](HANDOFF_QA.md) | **สายที่ 5 (Design only)**: Extension สำหรับ d-/i-Learning บน Course QA Neon; raw→eligibility→queue, GN/GR/GS design, isolation จากเดิม |
| [Master Archive — สำเนาต้นฉบับ](HANDOFF_MASTER_ARCHIVE.md) | สำเนา **ตรง Git Blob ทุกไบต์** จากไฟล์ก่อนย้าย; อ่านประวัติย้อนหลัง |
| [Legacy entrypoint เดิม](../SPU_AUDITOR_HANDOFF_KNOWLEDGE_BASE.md) | คงไฟล์เดิมและลิงก์เก่าทั้งหมดไว้โดยไม่แก้ไข; **หยุดใช้เป็นจุดบันทึกงานใหม่** |

## สถานะเวอร์ชันที่มีหลักฐาน ณ วัน Migration

| สาย | เวอร์ชันที่มีบันทึกอ้างอิง | ระดับการยืนยัน |
|---|---|---|
| DB | **0.13.34** ใน §70–75 | เป็นรุ่นสุดท้ายที่ระบุ **โดยชื่อ DB โดยตรง** ใน Archive; ไม่รับรองว่าคือรุ่นติดตั้ง/รุ่นปัจจุบัน |
| LC | **0.13.27** ใน §70 | เป็นรุ่นสุดท้ายที่ระบุโดยชื่อ LC โดยตรง; Source/ZIP อยู่ในเครื่องเดิมตาม Archive; ไม่ได้ตรวจเครื่องจริง |
| LL | **0.3.30** ใน §130 (23 พ.ย. 2569) | บันทึก Build/ZIP และ test ใน Archive; ยังมี live acceptance EBC314 ค้าง |
| DL | **0.13.39** ใน §114 / `downloads/dashboard/0.13.39/release.json` | ยืนยันไฟล์ Release ใน GitHub และ Source ที่เก็บไว้; **ไม่เท่ากับ** ยืนยัน Chrome ปัจจุบัน |
| QA | **QA-0.1.0-dev (proposed only)** | แยก Handoff สายใหม่แล้ว; QA repo มี integrated baseline **0.13.34** แต่ **ยังไม่มี QA vNext build, deploy หรือ Chrome verification** |

การเรียก DB/DL มีแหล่งโค้ด Dashboard ร่วมและช่วงประวัติที่เรียก “Dashboard” ไม่ชัดว่า track ใด: **ให้ตรวจเกณฑ์และ `criteria_mode` ก่อนจัดเรื่องเข้า DB หรือ DL** และห้ามนำ `0.13.39` ไปอ้างเป็น latest DB โดยอัตโนมัติ

## ขั้นตอนบังคับก่อนและหลังทำงาน

1. อ่าน **Index + Handoff สายที่ทำงาน + Shared Core**; ถ้าแตะ API/เว็บ/DB/Sheet ต้องอ่าน Web Platform เพิ่ม
2. ยืนยัน Branch SHA ล่าสุด, รุ่น/manifest/ไฟล์ที่ใช้งานจริง, เงื่อนไขรายวิชา, scope (`DB/LC/LL/DL/QA`, `GR/GS/GN`, ภาคเรียน และ `criteria_mode`) ก่อนแก้
3. แยกสถานะ **ยืนยันใน Source**, **ผ่าน automated test**, **Deploy สำเร็จ**, **ทดสอบใน Chrome/Moodle จริง**, **ผู้ใช้รายงาน**, **ยังไม่ยืนยัน** ออกจากกัน
4. แก้เฉพาะสายที่ร้องขอ; เมื่อเป็นความสามารถร่วม เพิ่มรายการ/การประเมินผลกระทบใน [Shared Core](HANDOFF_SHARED_CORE.md) และตัดสินการรับไปใช้ของแต่ละสายทีละราย
5. หากแก้ Web/Backend ให้บันทึก [Web Platform](HANDOFF_WEB_PLATFORM.md) และลงหมายเหตุความเข้ากันได้ของทั้ง 5 สายเมื่อเกี่ยวข้อง; กรณี QA Backend/Neon ให้บันทึกใน QA repo โดยเฉพาะ ไม่ใช้ Web Platform ฝั่ง Supabase เป็นเจ้าของ
6. **ทุกครั้งที่มีการแก้ไขหรือข้อค้นพบ** ให้เพิ่มบันทึกใน Handoff เจ้าของเรื่อง: เวลา, ปัญหา, สาเหตุ, Source/Commit, test, Deploy/runtime, ผลต่อคะแนน/ข้อมูล, rollback, ปัญหาคงค้างและ next task
7. อัปเดต Matrix/รายการค้างใน Shared Core **เมื่อความสามารถร่วมเปลี่ยนจริง**; อัปเดต Index **เฉพาะเมื่อมีการเปลี่ยนเวอร์ชัน/โครงสร้าง/สถานะสำคัญ**
8. ห้ามอ้างว่าซิงก์ Main Data สำเร็จจากการบันทึกลง Supabase อย่างเดียว ต้องอ่านค่าการ Sync ที่ยืนยันแล้ว

## ขอบเขตเรื่องและที่บันทึก (Ownership)

- **ตัวตรวจจับหลักฐาน/Media/Quiz/ผู้สอน**: track ที่แก้เป็นเจ้าของ + Shared Core สำหรับผลกระทบข้าม track
- **คะแนน/เกณฑ์/ผ่อนปรน/โครงสร้าง pass gates**: Handoff ของ track เท่านั้น; Shared Core เก็บเพียง interface และ guardrails
- **Admin/User evidence, PDF delivery endpoint, REST/DB/Sheets/Auth/Sync, TH/EN, Dark/Light**: Web Platform ของโปรเจกต์เดิม; ข้อกำหนด export ของ Extension บันทึกที่ track ด้วย
- **QA Course Profiles/Neon/Eligibility/Queue/Flask/Vercel**: บันทึก Source/Architecture ใน `donut204/spu-course-qa/SPU_COURSE_QA_HANDOFF.md`; ฝั่ง Extension QA ใน [QA Handoff](HANDOFF_QA.md) และ Shared Core ที่เกี่ยวข้อง
- **ทดสอบย้อนหลังว่าคะแนนหาย/ผลผ่าน→ไม่ผ่าน**: track เจ้าของเกณฑ์ พร้อม Web Platform ถ้าเกี่ยวกับการเผยแพร่หรือ sync
- เรื่องที่ยังไม่แน่ชัดว่า track ใด ให้ติดป้าย **UNCLASSIFIED — NEEDS SOURCE CHECK** ไม่คัดลอกตามคำว่า Dashboard/Local อย่างเดียว

## Migration manifest — บันทึกอ้างอิงต้นทาง

- Archive exact Git Blob: `d8b63cd96eec9434aeb8100504f569f0e294ac5e` จาก `SPU_AUDITOR_HANDOFF_KNOWLEDGE_BASE.md` ที่ `b1813af93b45ae0cddad29499d9778371085fa57`; **ไม่ได้คัดลอกผ่านข้อความที่อาจถูกตัดทอน**
- เก็บ `SPU_AUDITOR_HANDOFF_KNOWLEDGE_BASE.md` เดิมไว้ byte-identical เพื่อไม่ทำลิงก์เดิมที่อ้างหัวข้อเก่าเสีย
- แบ่งภาพรวมประวัติเดิม: §1–14 ระบบกลาง/เว็บ; §15–27 LL และ Apps Script; §47–75 ความสามารถร่วม + DB/LC/LL; §76–119 ส่วน Web/DL และผลตรวจ; §120–130 LL (มีการข้ามลำดับหัวข้อ §47/§48 ในไฟล์จริง)
- **ข้อจำกัดที่พบในต้นฉบับ:** ระหว่างปลาย §27 ถึงต้น §49 มีข้อความ `…22531 tokens truncated…` ฝังในไฟล์เดิม จึงไม่สามารถถือว่าประวัติ §28–46 สมบูรณ์ได้จาก Archive ฉบับนี้; ให้กู้จาก Git history ถ้าจำเป็น **ห้ามเติมขึ้นเอง**. §57 ไม่ปรากฏเป็นหัวข้อระดับ `##` ในเนื้อหาที่อ่านได้
- Migration นี้สร้างเอกสารจัดหมวดและข้อกำหนดการทำงานเท่านั้น **ไม่เปลี่ยน Extension, score, API, database, queue หรือข้อมูล Google Sheets**

## Latest LL local candidate (30 November 2026)

LL **0.3.31** built from verified 0.3.30 full archive. Google Drive folder evidence and source-vs-local retry/failure semantics, without rubric changes. Full suite 62/63 (Chromium timeout); actual authenticated browser acceptance pending. Full ZIP delivered locally; not a GitHub Release. See [HANDOFF_LL.md](HANDOFF_LL.md) for SHA-256, scope and rollback; other tracks unchanged.

## Latest LL local candidate — 0.3.32 (30 November 2026)

Supersedes 0.3.31 as the latest locally packaged LL trial. Expanded Drive folder DOM recognition and specific diagnostic reasons after user reported unresolved sessions 2/3. Targeted 19/19, full 67/68 (Chromium temporary profile cleanup failure). Authenticated live acceptance pending; no GitHub Release or deployment. See [HANDOFF_LL.md](HANDOFF_LL.md).

## Latest LL local candidate — 0.3.33 (30 November 2026)

Owner confirmed 0.3.32 reads populated folders, but sessions 12/13 empty incorrectly remained pending. 0.3.33 targets definitive empty-state recognition, no scoring/video changes. Folder tests 23/23; combined 72/73 across runs, Chromium timeout. Live rescan pending, no deployment. See [HANDOFF_LL.md](HANDOFF_LL.md).

## Latest LL local candidate — 0.3.34 (30 November 2026)

Full-course folder empty-state follow-up to 0.3.33; normal course scan supported, optional direct probe only. Targeted 30/30, full 75/76, syntax 103/103; live acceptance pending. See [HANDOFF_LL.md](HANDOFF_LL.md). No deployment.

## Latest LL local candidate — 0.3.36 (30 November 2026)

LL 0.3.36 includes intermediate 0.3.35 reliability changes and two selectable local criteria modes (Legacy and Fully Online GR/GS), overview + DB-style session details. Fully Online local-only; legacy scoring unchanged. Targeted 45/45, full 89/90 (Chromium timeout), syntax 109/109. Live acceptance pending, no deployment. See [HANDOFF_LL.md](HANDOFF_LL.md).

## Latest LL local candidate — 0.3.37 (30 November 2026)

Fully Online Pre/Post presence-only exception; no count inspection or manual count confirmation. Legacy policy unchanged. Targeted 16/16, full 90/91 (Chromium timeout), syntax 107/107. Local package, live acceptance pending. See [HANDOFF_LL.md](HANDOFF_LL.md).

## Change log

- **2026-11-25 — Independent QA Auditor track (design only):** เพิ่ม [HANDOFF_QA.md](HANDOFF_QA.md) เป็นสายพัฒนาที่ 5 ของ Extension. อ้าง Course QA integration `0.13.34`, current target GR/GS 2569/1, separation of Raw/Eligibility/Readiness, GN future work, schema2/Neon/lease and production rollback gates. ยังไม่สร้างเวอร์ชันใหม่หรือแก้ระบบใช้งานจริง.

- 2026-11-24 — เพิ่มข้อมูลปฏิบัติจาก Archive: policy/เวอร์ชันที่มีหลักฐาน, test/ZIP/checksum, regression guard และข้อห้ามข้าม track; Source-grounded enrichment commit `2200787f6e2d`. สถานะดังกล่าวเป็น historical baseline ไม่ได้ยืนยัน runtime วันนี้

- **2026-11-24 — Handoff separation:** ตั้ง Shared Core + Web Platform + DB/LC/LL/DL + Index; สำรอง Archive เป็น Blob เดิม; เก็บ entrypoint เดิม; ระบุ parity ที่ยังต้องตรวจแทนการอ้างว่ารองรับเท่ากันแล้ว

- **2026-11-24 — Handoff folder organization:** ย้าย INDEX, Shared Core, Web Platform, DB/LC/LL/DL และ Master Archive เข้า `handoff/` (รวม 8 ไฟล์); รักษา Archive Blob SHA `d8b63cd96eec9434aeb8100504f569f0e294ac5e`, รักษาเอกสารประวัติเดิมที่ root และเพิ่ม root INDEX redirect เพื่อรองรับลิงก์เก่า. แก้ README และ relative links ครบ; เป็น documentation-only ไม่เปลี่ยนตัวตรวจหรือคะแนน.


## Latest LL local candidate — 0.3.38 (1 December 2026)

Full package built from the 0.3.37 archive; SHA-256 `DFB2B09D8DB0C3B30699FF17602538CA0AA0F4153A3DBA6CFDC4C0BEF4940613`, 160 entries, 9,625,657 bytes, ZIP CRC and manifest verified. Full automated suite 95 passed / 0 failed / 1 skipped; 50/50 targeted; 108 syntax checks; manifest 6/6. No authenticated live Drive/Moodle scan or saved-PDF visual acceptance was available, so ECI11167 sessions 10/12/13 remain open live acceptance; fixture coverage is not a live-success claim. Local package only, no release/deploy. See HANDOFF_LL.md and HANDOFF_SHARED_CORE.md.


## Latest LL local candidate — 0.3.39 (1 December 2026)

Follow-up to owner-reported 0.3.38 session 12 teaching materials remaining Needs review. Source and supplied diagnostics show a possible control-ID veto in the empty-state reader, while the live Drive DOM observation was absent from the export; actual root cause remains unconfirmed. The 0.3.39 package uses two matching empty observations and separate retained folder diagnostics. ZIP SHA-256 `87F081BFF4F8FB65CD341A1717AE5B79FBB0DF6A77CFFCAF120588C94AFBB115`, 161 entries, 9,627,995 bytes; full suite 97 passed / 0 failed / 1 skipped, focused 14/14, syntax 108, manifest references 6/6. Authenticated whole-course sessions 10/12/13 and saved-PDF visual acceptance remain open. Local package only; no release/deploy. See HANDOFF_LL.md and HANDOFF_SHARED_CORE.md.

## Latest LL local candidate — 0.3.40 (1 December 2026)

The owner's 0.3.39 diagnostic export exposed the exact blocker: empty Drive sessions 12–15 displayed an explicit rendered empty prompt on a complete online page with zero files, but one persistent unrecognized structural DOM candidate prevented empty confirmation. The same candidate appears in populated sessions; session 10 still found 13 PDFs. Week 12 was independently opened in authenticated Chrome and visibly showed Drive's empty prompt and no file rows. LL 0.3.40 adjusts the whole-course folder reader to discount that single candidate only for the observed two-candidate shape with a positive empty prompt, then requires two stable observations and all existing URL/network/progress/error safeguards. ZIP SHA-256 `c0d5757eb680645680eb43bb816c7f7764cc777a391040e967622991f0424394`, 162 entries, 9,630,947 bytes; full Node suite 98 passed / 0 failed / 1 skipped; focused 13/13; syntax 108/108; ZIP CRC and manifest references valid. The newly packaged extension still requires an owner's authenticated whole-course rerun and TH/EN/PDF visual acceptance. Local artifact only, no production deploy. See HANDOFF_LL.md and HANDOFF_SHARED_CORE.md.

## Latest LL local candidate — 0.3.41 (1 December 2026)

Owner screenshots show one missing Google Forms page behind both Pre-test and Post-test, yet the report gave Fail versus Needs review. LL 0.3.41 shares a single inspection of an identical resolved destination within a whole-course run and repeats the page observation so delayed errors are not missed. Two explicit missing/access errors fail; three complete gate-free reads pass; unresolved loading/probe/permission states remain review. The presence-only rubric, Moodle Quiz and other detectors are unchanged. Full ZIP SHA-256 `7f70b27c98ecee03be3fe9cb3b61200a643613d4938ae6199f7bf299dec44130`, 165 entries, 9,635,487 bytes; full regression 105 passed / 0 failed / 1 skipped, syntax 110/110, CRC and manifest references valid. The owner's authenticated 0.3.41 rescan remains to be done; do not claim live acceptance from fixtures. Local only, no production deploy. See HANDOFF_LL.md and HANDOFF_SHARED_CORE.md.

## Latest LL local candidate — 0.3.42 (1 December 2026)

The owner's Fully Online Chrome PDF preview split Session 12 between pages and showed native Chrome footer text. LL 0.3.42 adjusts only print pagination and evidence disclosure: a session stays together when it fits A4, card text is more readable, and printed evidence links are visible and clickable; the DB screen layout is preserved. Actual headless Chrome English and Thai 15-session PDF fixtures kept Session 12 on one page, with clickable link annotations. ZIP SHA-256 `3da5374cfd0b7d79514b5904fc91fd7731490e1b2175447308aa850420375746`, 166 entries, 9,637,703 bytes; Node suite 105 passed / 0 failed / 1 skipped, syntax 110/110, CRC and manifest references valid. Owner's real saved-PDF visual acceptance is pending. Chrome Print's Headers and footers checkbox must be off to remove browser-generated URL/date/page text; the blue margin lines are preview controls. Local only, no production deploy. See HANDOFF_LL.md and HANDOFF_SHARED_CORE.md.

## Latest LL local candidate — 0.3.43 (1 December 2026)

Owner-confirmed 0.3.42 PDF regression: blank pages and stretched session borders after print expanded all evidence. The owner requested the older GR PHY222 PDF's four-column table appearance for printing, using the latest Fully Online results. LL 0.3.43 adds a print-only summary and 15 session tables generated from current model data and preserves the approved on-screen DB report. Representative actual Chrome A4 TH/EN PDF fixtures rendered six populated pages each, with 15 videos per session, current empty-folder failures and clickable single evidence links. ZIP SHA-256 `871cb3bcb706e3100feebaab434fa35e91117c2e8947f51512a532f464d0d970`, 169 entries, 9,642,790 bytes; Node suite 106 passed / 0 failed / 1 skipped, syntax 112/112, ZIP CRC and manifest references valid. Owner's real report PDF acceptance pending. Local only, no production deploy. See HANDOFF_LL.md and HANDOFF_SHARED_CORE.md. Rollback to 0.3.41; 0.3.42 has a confirmed print regression.


## Local candidates — 16 December 2026

- DL **0.13.47 candidate**: first-session interaction recognition; 98 targeted assertions passed; full suite 43/45 with two baseline static assertion failures. Local ZIP only, no website/API change. See HANDOFF_DL.md.
- LL **0.3.44 candidate**: selective DL inspection backport plus session-1 interaction, LL policies/PDF preserved; 98 targeted assertions passed, full remaining suite 106/106 with timed-out Chromium fixture excluded. Local ZIP only. See HANDOFF_LL.md and HANDOFF_SHARED_CORE.md. Both require authenticated browser acceptance; no full parity claim.

## 17 December 2026
DL 0.13.47 released with API v69. See HANDOFF_DL.md. LL unchanged.
