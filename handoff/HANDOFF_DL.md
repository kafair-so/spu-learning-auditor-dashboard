# Handoff — DL / Dashboard Legacy

> สถานะเอกสาร: **Migration baseline 24 พ.ย. 2569** จาก Handoff เดิมถึง §130 และ Source ใน `main` ณ Commit `b1813af93b45`  
> **ไม่ใช่การรับรองเวอร์ชันที่ติดตั้งบนเครื่อง หรือสถานะ production ปัจจุบัน**: ทุกครั้งที่ทำงานต้องตรวจ Source/Release/CI/Runtime ล่าสุดก่อน

> **DL = Dashboard Legacy** — Dashboard-side Legacy checker, queue, evidence/result export และเกณฑ์ `legacy_12569` ที่ใช้งานตาม scope. **ไม่ใช่ DB current**.

## DL 0.13.40 Trial — Instructor fix 1

ผู้ใช้รายงาน IAI239 Course ID 21519 มีรูป ชื่อ และช่องทางติดต่อครบ แต่รายงานยัง needs_review ตรวจอ่านฐานข้อมูลพบ run b4b557e4-6762-4f85-b403-8fb399c7d0be เวลา 3 ธันวาคม 2569 16:48:43 (Asia/Bangkok) ใช้ 0.13.40 มี LINE แต่ชื่อและรูปยังไม่ยืนยัน ส่วน run 0.13.39 ก่อนหน้ายังอ่านชื่อและอีเมลได้

แก้ตัวอ่าน DL ส่วนแนะนำให้คงหลักฐานผู้สอนเมื่อข้อความทั่วไปในกล่องกล่าวถึงนักศึกษา โดยยังตัดบริบทที่ระบุว่าเป็นรายชื่อนักศึกษาหรือภาพ student/logo/avatar เพิ่มการนำตัวอ่านชื่อเดิมมาใช้กับชื่อ อ. และคำขึ้นต้นซ้อน พร้อมรองรับ โทร. เพิ่มตัวตรวจการมีใบหน้าที่ทำงานในเครื่องและโมเดล MIT ของ pico สำหรับกรณี Browser FaceDetector ไม่มีหรือใช้ไม่ได้ ต้องมีบริบทผู้สอนประกอบการยืนยันรูป ภาพที่เข้าถึงพิกเซลไม่ได้ยังต้องตรวจทาน

ส่งออก diagnostics, ชื่อ, ช่องทาง และ image-region provenance พร้อมลิงก์ภาพจากส่วนแนะนำเป็นหลักฐานครั้ง 1 เพิ่มเติมจากกิจกรรมในรายวิชา แก้ปัญหาแผงหลักฐานที่มีเฉพาะ Forum โดยเก็บกิจกรรมเดิมไว้

ทดสอบโมเดลที่แนบใน ZIP กับภาพ IAI239 ที่ผู้ใช้ส่ง ตรวจพบหนึ่งใบหน้า ทดสอบรูปแบบชื่อและการติดต่อที่จำลองจากภาพ รวมถึง blank image, student/logo exclusion, ข้อความกล่าวถึงนักศึกษา, uncertainty และ exported image link ผ่าน ชุด DL 77 assertions และชุดส่วนขยาย 44 ไฟล์ ผ่าน Dashboard bridge integration ผ่าน

ZIP ล่าสุดชื่อ SPU-Learning-Auditor-Dashboard-0.13.40.zip ขนาด 9,558,296 ไบต์ 134 ไฟล์ SHA-256 `BCBC6FE91AB4C36E18F205DBE7040FDD568A4DD77364A657111EC3FD0EC247F8` ผ่าน syntax, manifest resources, CRC และเปรียบเทียบไฟล์ทุกตัวหลังบีบอัด

ฐานสาขาก่อนแก้ 9b0065d4e42d39eded251576953c449c8e342071 คงเกณฑ์ DL 70/100 และ 40/50 พร้อมการเชื่อมต่อ Dashboard ที่ผู้ใช้อนุมัติ ไม่มีการแก้คะแนนย้อนหลังในฐานข้อมูลและไม่มีการ deploy เว็บ/API การตรวจหน้า Moodle จริงติดหน้าลงชื่อเข้าใช้ จึงยังต้องติดตั้งชุดแก้และตรวจรายวิชาใหม่เพื่อยืนยันผล

## DL 0.13.40 Trial — Dashboard connection correction

ผู้ใช้แจ้งว่า Dashboard ตรวจไม่พบ Extension หลังติดตั้ง ZIP ทดลอง สาเหตุคือชุดก่อนปิด bridge ใน manifest และปฏิเสธคำสั่ง CENTRAL_WORKER ทั้งหมดตามขอบเขต local-only เมื่อผู้ใช้อนุมัติเปิดการเชื่อมต่อครบ รวมส่งผลเข้า Production แล้ว จึงเปิด content script ของ Dashboard และ PING, ENABLE, START, STATUS, ACK อีกครั้ง

การแก้ไขเพิ่มการตอบรุ่น 0.13.40 ให้หน้า Dashboard รับงานและส่งผลด้วย flow เดิม ตรวจป้องกันการรับงานใหม่ทับผลที่ยังรอรับ และตรวจรหัสงานเมื่อ ACK ปรับ payload กรณีรายวิชาว่างหรือเกิดข้อผิดพลาดให้ใช้ threshold DL GR 1/2569 ทฤษฎี 70 ปฏิบัติ 40

ทดสอบ page → bridge → packaged service worker ด้วย Chrome API จำลอง ผ่าน version handshake, permission request, running-job handshake, result delivery, ACK, pending-result protection และ origin guard ชุด DL ผ่าน 77 ข้อตรวจ ชุดส่วนขยายผ่าน 44 ไฟล์ พร้อม syntax และ ZIP CRC/byte comparison

ZIP ที่ส่งใหม่แทนชุด local-only มี 9,311,499 ไบต์ 129 ไฟล์ SHA-256 `0D1CAB4043B47E8BAAB8895AD4A556FF721373C05D5D07791F30EB054F9704F6`

คำแนะนำติดตั้งคือแทนที่ไฟล์ของส่วนขยายทดลองแล้วกด Reload ที่ chrome://extensions หรือโหลดโฟลเดอร์ชุดใหม่และปิดชุดทดลองเก่า จากนั้นรีเฟรชหน้า Dashboard แล้วกดตรวจสอบ Extension ค่ารุ่นล่าสุด 0.13.39 ในแผงดาวน์โหลดมาจาก release portal แยกจาก installed-version handshake

สถานะที่ยังรอยืนยันคือการโหลดในเบราว์เซอร์ของผู้ใช้ การตรวจ Moodle/Drive ที่ลงชื่อเข้าใช้ และการรับส่งผลผ่าน API/ยืนยัน Main Data จริง งานนี้แก้และทดสอบ source/ZIP พร้อมส่งขึ้นสาขาทดลอง โดยยังไม่มีการสั่งตรวจรายวิชาจริงหรือเปลี่ยนข้อมูล Production และไม่มีการ deploy เว็บ/API

## DL 0.13.40 Trial — 3 ธันวาคม 2569

- ฐานสาขา `dl-0.13.40-folder-trial` ณ commit `ff6e6fd5a8c54519ac1ef539fa8207b66c00b3c1` ใช้ประกอบชุดทดลองบนเครื่อง ต้นฉบับ 0.13.39 ประกอบจากทั้ง 24 ส่วนในสาขา ได้ 9,330,641 ไบต์ SHA-256 `046E50F1CA0D2C03991DC8D09F617691CB8F0B8D3DF88EDA5E2C53D814B0533B`
- จำกัดการเปลี่ยนแปลงในตัวตรวจ GR 1/2569 ที่มี Course Profile `691GR-…` หรือขอบเขต Legacy ที่ระบุไว้ชัดเจน คิวที่ใช้ลิงก์โดยตรงอ่าน Profile จากแค็ตตาล็อกในเครื่องเมื่อพบ URL ตรงกัน รายวิชาที่หาไม่พบใช้การนำเข้าแค็ตตาล็อกพร้อม Course Profile
- Drive อ่านรายวิชาและจัดไฟล์ลงครั้งเรียนแยกกัน ขยายหลักฐานรายวิชาจากไฟล์หนึ่งไปยังไฟล์อื่นในโฟลเดอร์ผู้สอนเดียวกันเมื่ออ่านรายการครบและไม่มีหลักฐานขัดแย้ง กรณีรายวิชาอื่นถูกตัดออก ส่วนกรณีไม่ชัดหรือขัดแย้งรอตรวจ โฟลเดอร์หลายครั้งใช้ชื่อครั้งเรียนหรือเลขลำดับที่สอดคล้องกัน ไฟล์เดิมนับเวลาได้ครั้งเดียว โฟลเดอร์เฉพาะสัปดาห์อิงครั้งเรียนใน LMS เมื่อมีเพียงเลขนำหน้าทั่วไป
- รายงานแสดงเส้นทางไฟล์และเหตุผลภาษาไทย/อังกฤษ พร้อมคำเตือนการจัดโฟลเดอร์แยกจากคะแนน เพิ่มคำเรียก Pre/Post และรองรับ Moodle Quiz ครั้ง 2–15 โดยตรวจความขัดแย้งจาก Quiz ID เดียวกัน กิจกรรมท้ายบทมีบทบาทเฉพาะของตน
- การอ่านผู้สอนใช้บริบทส่วนแนะนำและ Banner ที่เข้าถึงได้ แก้จุดเรียก OCR ให้ตรงกับตัวอ่านภาษาไทย/อังกฤษในเครื่อง แสดงผลรูป ชื่อ ช่องทางติดต่อและสาเหตุที่ต้องทบทวนแยกกัน ตรวจการมีใบหน้าตามความสามารถของเบราว์เซอร์และตรวจชนิดปลายทางของ QR โดยใช้บริบทผู้สอน สำหรับภาพหรือ API ที่อ่านไม่ได้ ผลเป็นรอตรวจ
- เกณฑ์ทฤษฎี 70/100 และปฏิบัติ 40/50 ใช้โมเดล DL ในรายงานและการยืนยันผล คงระดับผ่อนปรนวิดีโอและเงื่อนไขให้ผู้ตรวจยืนยันเวลา Podcast
- ผลทดสอบ Node ผ่าน 77 ข้อตรวจ DL ด้วยข้อมูลจำลองและ 44 ไฟล์ทดสอบส่วนขยาย พร้อมตรวจซ้ำ 12 ความล้มเหลวในชุดทดสอบเว็บกับ commit ต้นฉบับ ซึ่งล้มเหลวชุดเดียวกัน ทดสอบการลงทะเบียนตัวประมวลผลและปิดคำสั่งระบบกลาง 5 คำสั่งผ่าน API จำลอง
- ไฟล์ `SPU-Learning-Auditor-Dashboard-0.13.40.zip` ขนาด 9,310,548 ไบต์ จำนวน 128 ไฟล์ ผ่านการทดสอบ CRC และเปรียบเทียบกับไฟล์ก่อนบีบอัด SHA-256 `BE474EE10AD284A00F1AFC45AB430855A19724A9FCC2FD82BB6B9E1AD048C77B`
- ข้อที่รอยืนยันคือการโหลดใน Chrome และตรวจ Moodle/Drive ด้วยบัญชีจริง รวมถึงความแม่นยำของ OCR/QR/ภาพจากรายวิชาจริง กรณี APM438, ASM11467 และ ASM22367 ทดสอบตามลักษณะหลักฐานที่ระบุด้วยข้อมูลจำลอง
- ใช้งานในเครื่องผ่านการแตก ZIP และ Chrome Load unpacked ระบบกลางถูกปิด ไม่มีการ Deploy, Merge หรือเขียน Production หากจำเป็นต้องย้อนกลับ ให้ปิดส่วนขยายทดลองและเปิดส่วนขยายเดิม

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


## 2026-12-04 — DL 0.13.41 instructor-evidence trial

- User requested layout-independent recognition, prompted by CBC332 SEC D400: communication heading, name and portrait in separate column, LINE group QR in another column. Previous 0.13.40 pure evaluator reproduced failure despite face/QR detections.
- Branch `dl-0.13.41-instructor-trial` derived from `dl-0.13.40-folder-trial`; build overlays `release-src/dashboard-0.13.40/` on CRC/SHA verified 0.13.39 baseline. Only instructor context, OCR canvas support, bounded response deadline, manifest/version, local QR vendor and test/build files changed relative to branch base. No live backend, website or scoring changes. The existing Dashboard bridge remains enabled as in 0.13.40; a normal central-worker run may publish results under existing rules.
- Instructor scan now accepts communication headings with corroborated name/face/contact, role-prefixed name and contact contexts, neighboring authored evidence, and narrowly scoped same-name cross-region evidence. Search visible authored sections beyond intro, 40px candidate minimum, up to 24 prioritized images and 55-second scan/60-second response. OCR supports locally preprocessed canvas; local jsQR pinned to cozmo/jsQR commit 8e6a036beafa7053dd44b1b76ac578d22b1b3311, Apache-2.0 license bundled. Recognizes LINE invite paths /ti/g/, /ti/g2/ etc; no QR navigation or raw QR logging. Multiple conflicting names remain review rather than cross-person evidence fusion. No face identification. Existing limited name waiver retained.
- GitHub Actions run 47265307788 succeeded: 23 new assertions, previous instructor regression checks, 77 DL trial assertions and mock Dashboard bridge/service-worker suite. ZIP 136 entries, 9,660,407 bytes, SHA256 635ff8ce71a00e0ced97c32c2fd7de0ae3c86c307ccd79ab9135220b73dcfd80, artifact 15807419823; downloaded and verified ZIP integrity and manifest 0.13.41. Local tests with user's screenshot crops using packaged jsQR and pico face model returned verified LINE contact and one face presence detection; combining these with synthetic matching instructor name in the CBC332 layout fixture returned evidence_found. Real authenticated browser/course end-to-end and 95% labeled-corpus acceptance not yet verified. Limits include unreadable images, canvas pixel access, image/time budgets, and ambiguous multiple-person evidence. Do not promote to main/production release before acceptance.


## 2026-12-04 — DL 0.13.42 evidence fusion regression

- Actual CBC332 course 21466 run a00e6192-ca77-42a5-9039-51330352999f, 0.13.41 at 11:46 ICT: diagnostics contain a name candidate in Week 1 authored region (3 images), facePresent:true on IMG_7963.JPG using local pico, contactQr:true using local jsQR, and an image-only communication heading whose filename is การติดต่อสื่อสาร.png; final instructor summary still has no names/photos/contact, uncertain_evidence. OCR unavailable. Root problem is evidence association/anchor, not face detector. No result modified.
- Branch `dl-0.13.42-instructor-fusion` based on 0.13.41 trial; add decoded visual-heading filename as context hint only, inline instructor role in flattened table text, independently corroborated single-name/single-portrait/verified-contact QR same authored label scoped before neighboring block merge. No name or contact credit solely from heading. Negative fixtures reject missing name, portrait, QR, student/logo and conflicting names. Prior scoring, detectors, other tracks and backend unchanged; central worker publishing remains enabled. No merge or production deployment.
- Actions run 47269906349 passed syntax, 33 new instructor assertions (includes 10 reconstructed CBC332 layout cases), previous instructor checks, 77 prior trial mock assertions and bridge mock suite. Downloaded inner installable ZIP: 136 entries, 9,661,083 bytes, SHA256 edfdc5042e95765a4b4e56fe25209466797fafa6adf320a20ab8ced369c9bb17, manifest 0.13.42, CRC all valid. Artifact 15810107558. Real authenticated retest and 95% corpus target remain unverified. Screenshot and live DB diagnostic evidence guided the synthetic test; not a live course scan.
