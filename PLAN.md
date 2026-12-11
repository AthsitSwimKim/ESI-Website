# แผนพัฒนาเว็บไซต์ ESI — Corporate Website Redesign

### SEO ระบบสื่อสารอุตสาหกรรมและแบรนด์พาร์ทเนอร์ (2026-12-08)

- [x] ปรับ SEO title และ description ของ Home, Solutions และหน้ารายละเอียดทั้ง 7 บริการให้ใช้ “ไทย” และ “Thailand” ตามภาษาของหน้า
- [x] เพิ่ม URL `?lang=th` สำหรับหน้า SEO ทั้ง 9 หน้า พร้อม canonical, `hreflang` และ sitemap ให้เข้าฉบับภาษาไทยได้โดยตรง
- [x] อ้างอิงแบรนด์พาร์ทเนอร์ทั้ง 51 แบรนด์ในข้อมูล `WebPage` ของ Home และ Solutions ส่วนหน้ารายละเอียดดึงแบรนด์ตามบริการจากชุดเดียวกับที่แสดงบนหน้า
- [x] Typecheck, lint, build และ unit tests 72 รายการผ่าน ตรวจ Chrome จากไฟล์ build ทั้ง 18 หน้าภาษา ตรวจ sitemap 9 URL ภาษาไทย และทดสอบสลับภาษาโดยคง query และ anchor
- [x] `npm run audit` ผ่าน 30 routes × 4 ขนาดจอ รวม axe WCAG 2 A/AA
- [x] สร้าง `ESI-SEO-Update.zip` สำหรับ Chaiyo 55 ไฟล์ เทียบ index assets และ sitemap เดิมกับเว็บจริงแล้วตรง ตรวจ overlay ตรงกับ full build, seed เปลี่ยนเฉพาะ `sitemapBase` และ `test:production` ผ่าน 1,444 checks ในฐานทดสอบแยก

### เปลี่ยนกล่องอีเมล Service Ticket เป็นบัญชีบริษัท (2026-12-08)

- [x] เปลี่ยนผู้ส่งและผู้รับเป็น `esi-support@esi-th.com` บน Chaiyo ผ่าน Sendmail ของโฮสต์ หลังตรวจพบใบรับรอง SMTP ของ Plesk หมดอายุ
- [x] ยืนยันอีเมลจากค่าจริงในกล่องเข้า Roundcube และตรวจ API รับแจ้งปัญหาบน Chaiyo โดยไม่สร้าง Ticket ทดสอบ

### อีเมลแจ้งเตือน Ticket ใหม่สำหรับทีม ESI (2026-12-03)

- [x] เพิ่ม CLI worker สำหรับแจ้ง Ticket ใหม่ไปยังอีเมลทีมที่ตั้งไว้ พร้อม retry และเวลาเริ่มส่ง
- [x] เตรียมค่า Gmail ผู้ส่งและผู้รับในไฟล์ส่วนตัวของเครื่อง
- [x] Gmail SMTP รับอีเมลทดสอบหนึ่งฉบับหลังกรอก App Password แล้ว
- [x] ตรวจ Plesk แล้วแพ็กเกจไม่มีสิทธิ์ Scheduler management เจ้าของให้ส่งจาก PHP หลังบันทึก Ticket
- [x] ยืนยันว่า Chaiyo ใช้รุ่นส่งอีเมลแบบไม่ใช้ Cron ตรวจฟอร์มใน Chrome ถึงหน้าตรวจทาน และ Gmail SMTP รับอีเมลทดสอบจาก PHP บนโฮสต์แล้ว โดยไม่สร้าง Ticket ทดสอบในฐานจริง
- [x] แก้กรณีเวลา PHP นำเวลาฐานข้อมูล การส่งครั้งแรกหลังบันทึก Ticket เริ่มได้ทันที และการลองซ้ำใช้เวลาฐานข้อมูล ทดสอบด้วยคิวจำลองที่เวลาส่งอยู่ในอนาคต ก่อนอัปเดต `TicketTeamMail.php` บน Chaiyo และยืนยันว่า Gmail SMTP รับแจ้งเตือนรายการเดิมในการส่ง 1 ครั้ง

### ถอดปุ่มตัวอย่าง Ticket ออกจากหน้าจอใช้งาน (2026-11-17, D75)

เจ้าของให้เอาปุ่ม “ดู Ticket ตัวอย่าง” ใน Admin และ “ดูตัวอย่างหน้าติดตาม Ticket”
ในฟอร์มลูกค้าออก เพื่อให้หน้าจอ Dev เป็นหน้าจอใช้งานจริงสำหรับเตรียมขึ้น Hosting
คงลิงก์ฟอร์มแจ้งปัญหาจริงและคำแนะนำกรอกข้อมูล; route ตัวอย่างยังเป็น Dev-only สำหรับ QA
เรื่องอีเมลพักไว้ตามคำสั่งเดิม ไม่เพิ่ม/เปิดระบบส่งเมลในงานนี้

- [x] typecheck/lint/72 tests/build ผ่าน; audit สะอาด 30 routes × 4 widths; หน้าฟอร์ม TH/EN 375/1440px ไม่เหลือลิงก์ตัวอย่างและไม่ล้นจอ ตรวจภาพใน screenshots/ticket-entry-actions; diff/Prettier ผ่าน ไม่เปลี่ยน backend/Database/ระบบอีเมล
- [x] สร้าง Hosting ZIP และ ESI-Service-Ticket-Update.zip ใหม่จาก D75; update 70 ไฟล์ ขนาด 1,843,679 bytes ตรวจ baseline overlay ตรง full release ทุกไฟล์; extracted production 1,414 checks ผ่าน ไม่รวม config/data/uploads จริง

### Service Ticket Backend และ Database จริง (2026-11-16, D74)

เจ้าของอนุมัติ Backend แบบ Product และสร้างตารางใน `esithcom_website` ตามแบบ D71
ใช้ PHP/PDO/MySQL 5.5, 7 ตารางแยกจาก Admin/project เดิม พร้อม intake, ข้อความ public/
บันทึกภายใน, รูปส่วนตัว, event receipts, grants/session เฉพาะ Ticket และ notification outbox
SMTP ให้เตรียมไฟล์ตั้งค่าไว้ก่อนเท่านั้น ยังไม่ทำการส่งอีเมล ใช้ Admin สร้างลิงก์ลูกค้าเองได้
ลิงก์ใช้ครั้งเดียว 24 ชม., session สูงสุด 7 วัน/idle 24 ชม., editor เฉพาะเรื่องที่มอบหมาย
ปิดเรื่องอ่านได้/เปิดกลับต้องมีเหตุผล, เลข ST-YYYY-globalID ไม่รีเซ็ตรายปี; ค่าร่าง/ข้อมูล
ไม่สูญหายจาก retry หรือ conflict และไม่มีการลดสิทธิ์เพื่อให้ทดสอบผ่าน

- [x] Schema 7 ตารางสร้างจริงใน Hosting แล้ว ตรวจ all zero หลัง migration/โครงสร้างเดิมไม่เปลี่ยน; journal `20261116-090845-f224682b363db3bb`; local schema/FK/partial/resume/drift 26 checks ผ่าน ไม่มี seed/account/grant เปลี่ยน
- [x] Domain/concurrency/commit-outcome tests และ HTTP จริงในฐานแยกผ่าน; ตรวจ CSRF/Origin/scopes/private-image/internal-note/duplicate/stale-version/closed/revoke; ไม่มี QA data ลง Chaiyo
- [x] Dev Chaiyo PHP เริ่มใหม่พร้อม GD/fileinfo, multipart limit และ storage ส่วนตัว; LAN handshake 200/unauthorized protected APIs 401 แบบ read-only; เตรียม private mail config disabled ไม่อยู่ Git/ZIP
- [x] ตรวจรับ 17 พ.ย. 2026: Product browser 45 checks ลูกค้า→Admin→ลิงก์→แชท/รูป/สถานะ, unknown-response retry ทั้ง polling/คำสั่งขนาน/กลับ Login พร้อม File, expiry/ค่าร่าง, conflict recovery, discard ข้าม Ticket และ Logout ล้าง RAM; TH/EN 375/768/1440px axe/overflow และภาพจริงผ่าน ไม่มี QA data ลง Hosting
- [x] typecheck/lint สะอาด, 72 unit tests/build:chaiyo ผ่าน; schema 26/domain 70/HTTP 104, auth 190+232/Chaiyo 9 ผ่าน; full audit สะอาด 30 routes × 4 widths; ZIP production ที่แตกแล้วผ่าน 1,414 checks
- [x] เอกสาร/ภาพ/Prettier/diff check ครบ; สร้าง ESI-Service-Ticket-Update.zip เฉพาะ 70 ไฟล์ใหม่/เปลี่ยน ขนาด 1,843,614 bytes เทียบ verified D60 baseline แล้ว overlay ตรง full release ทุกไฟล์ ไม่มี config/data/uploads จริง; ไม่ commit/push/deploy application files
- [x] ตรวจ schema Hosting ซ้ำแบบ read-only installed ครบ 7 ตารางตรง SHA256 เดิม; เปิด Dev background ต่อเนื่องที่ 192.168.1.166:5173 และเตรียม private mail config disabled ตามคำสั่ง

### บทสนทนาแบบ Messenger ในหน้าลูกค้า (2026-11-16, D73)

เจ้าของให้ปรับบทสนทนาให้น่าใช้แบบแชท: ทีมงานฟองสีขาวซ้าย ลูกค้าฟองสีน้ำเงิน ESI ขวา
ชื่อ/เวลาอยู่นอกฟอง รูปแนบขยายได้; viewport ประวัติ 360/420px เลื่อนภายใน พร้อมปุ่ม
ข้อความล่าสุดและคงตำแหน่งเมื่อย้อนอ่าน ช่องพิมพ์ด้านล่างยืดตามข้อความสูงสุด 144px
มีปุ่มแนบรูป/ส่งทรงกลม ภาพย่อและลบก่อนส่ง; keyboard Enter ส่ง, Shift+Enter ขึ้นบรรทัด
ส่วน touch ใช้ Enter ขึ้นบรรทัดและปุ่มส่ง; IME ไม่ส่งระหว่างประกอบคำ
คง validation/ค่าร่าง/สถานะปิด/double-submit guard และคืน focus ช่องพิมพ์หลังส่ง
ใช้ข้อมูลตัวอย่างเดิมแสดง original report เป็นข้อความลูกค้า ไม่เพิ่ม Database/API/realtime
หรือ online/typing/read receipts สมมติ และไม่เปลี่ยนหน้าตาส่วนอื่นของเว็บไซต์

- [x] typecheck/lint/59 tests/build ผ่าน; audit สะอาด 30 routes × 4 widths ด้วย auth database ทดสอบเดิม ไม่มี schema Service Ticket
- [x] Chrome TH/EN 375/768/1024/1280/1440px: รูป/ค่าร่าง/closed+reopen/error+retry/axe/overflow ผ่าน; chat alignment/scroll/รับข้อความขณะอ่านย้อนหลัง/ข้อความล่าสุด/Enter/Shift+Enter/IME/touch/autosize/focus ผ่าน และตรวจภาพมือถือ/iPad/Desktop
- [x] reset/draft guard และ production ไม่มีตัวอย่างผ่าน; เอกสาร/Prettier/diff check ผ่าน เปิดหน้าตัวอย่างให้เจ้าของดู ยังไม่ commit/push/deploy

### หน้าลูกค้าติดตาม Ticket และตอบกลับใน Dev (2026-11-16, D72)

เจ้าของให้ทำหน้าติดตาม/ดูสถานะ/ตอบทีมงานก่อน เพิ่ม customer workspace แยกจาก Admin
ที่ `/service-ticket/track` และ `/:ticketRef`; เมื่อยังไม่มี authorized provider จะแสดง
access-required โดยไม่เปิดข้อมูลจากหมายเลข Ticket อย่างเดียว ไม่เพิ่ม session/API ฝั่งลูกค้า
Dev มี `/service-ticket/track/example` และปุ่มเปิดจากฟอร์มแจ้งปัญหา ให้ตรวจหน้าจอและทดลอง
ข้อความ/รูปได้ใน memory พร้อมระบุข้อมูลตัวอย่างชัดเจน; ตัวอย่างไม่รวมใน production build

หน้าใหม่มีสถานะ/คำอธิบาย, public conversation, reply composer, ข้อมูล Ticket และเรื่องเดิม
ใช้ customer DTO/data แยก ไม่ส่ง/แสดง internal notes, staff IDs, audit หรือ credential metadata
รองรับรูป 5 รูป×5 MB, ส่งเฉพาะรูป, ขยายรูป, error เก็บค่าร่าง, double-submit guard,
language/navigation/reset protection และ closed แบบอ่านอย่างเดียวพร้อมคงค่าร่างที่มีอยู่
แก้ preview image IDs เป็น counter เพื่อใช้ HTTP LAN ได้ และแยกเจ้าของ blob URLs ของข้อความ
ออกจาก composer เพื่อให้รูปหลังส่งยังเปิดได้และถูกคืนเมื่อออกจากหน้า

- [x] Chrome ผ่าน LAN ทั้ง TH/EN ที่ 375/768/1024/1280/1440px: status/thread/reply/image-only, URL ownership/modal/focus/cleanup, invalid-file handling, draft/language/closed+reopen, error+retry, access/data states, axe/overflow; ไม่มี API calls ของหน้าตัวอย่าง และ public form เดิมแนบรูปผ่าน LAN ได้
- [x] typecheck/lint/59 tests/build ผ่าน; audit สะอาด 30 routes × 4 widths ด้วย auth database ทดสอบเดิม ไม่มี schema Service Ticket; production ไม่มี example module/data
- [x] reset เตือนก่อนทิ้ง draft/รูป, ยกเลิกแล้วยังอยู่, โหลดใหม่ล้างคำตอบ/รูปและคืนสถานะตัวอย่าง; เอกสาร/Prettier/diff ผ่านและไม่แก้ server/database; เปิดตัวอย่างให้เจ้าของตรวจ ยังไม่ commit/push/deploy/สร้าง Database Service Ticket/ส่งอีเมลจริง

### ยกเลิกข้อเสนอปุ่ม Chatbot และ Ollama Cloud (2026-11-13)

**สถานะ: ยกเลิกตามคำสั่งเจ้าของ** เนื่องจากกังวลพื้นที่ Chaiyo Hosting
ภาพที่แนบระบุใช้ 506.4 MB จาก 1 GB หยุดงาน Chatbot ทั้ง UI/API/การติดตั้งโมเดล
ยังไม่มี widget หรือ chat endpoint ใน source ของเว็บไซต์ ไม่ได้ดาวน์โหลดโมเดลหรือ deploy
เก็บ mockup ในเครื่องไว้เป็นประวัติเท่านั้น รายละเอียดด้านล่างเป็นผลการสำรวจเดิม ไม่ใช่งานรอทำ
การเรียก Cloud API ไม่ต้องเก็บไฟล์โมเดลบน Chaiyo; ไม่เปลี่ยนคำสั่งยกเลิกของเจ้าของ

เจ้าของต้องการปุ่ม Chatbot มุมขวาล่าง ใช้ภาพหุ่นยนต์ที่แนบมา และเลือก Ollama Cloud
แบบ API key จัดทำตัวอย่างแยกที่ `screenshots/chatbot-preview/preview.html` พร้อมภาพ
Desktop/mobile เพื่อพิจารณาหน้าตาก่อน ยังไม่เพิ่ม widget ลง source ของเว็บไซต์หรือเรียก AI

เจ้าของระบุโมเดลที่ต้องการต่อมาเป็น `scb10x/typhoon2.1-gemma3-4b` ตรวจหน้าโมเดลและ
`https://ollama.com/api/tags` แล้วไม่พบรุ่นนี้ในรายการ Cloud จึงต้องเลือกเส้นทางใหม่:
รัน 4B บนเครื่อง/Server แยก หรือเปลี่ยนเป็นรุ่นที่ hosted API รองรับตามเจ้าของตัดสินใจ
รายการ Typhoon API ทางการมี 12B/30B แต่ยังไม่ยืนยัน exact 4B; ไม่แทนรุ่นโดยอัตโนมัติ
ยังไม่ติดตั้ง/ดาวน์โหลดโมเดลหรือเปลี่ยน config/API จนกว่าจะสรุปเส้นทาง

ตรวจข้อจำกัด hosted API เพิ่มเติม: Free text API ระบุ 5 requests/s และ 200 requests/min
สำหรับ 12B/30B และตอบ 429 เมื่อเกิน; เอกสารที่ตรวจไม่ระบุยอดรายวัน/รายเดือน จึงไม่ถือว่า unlimited
`https://opentyphoon.ai/tac` §2 มีเงื่อนไขอนุญาตเป็นหนังสือก่อนให้บุคคลที่สามใช้บริการผ่านบัญชี
จึงต้องยืนยันเงื่อนไข public chatbot กับผู้ให้บริการก่อนเปิดให้ลูกค้าเว็บใช้ ส่วน API Pro ผ่าน Together
เดิมยุติ 31 ธ.ค. 2025 ตามประกาศอัปเดตในเว็บไซต์ Typhoon แม้ docs บางหน้ายังแนะนำอยู่

- [x] ตรวจโครงสร้าง React/PHP เดิมและเอกสาร Ollama ทางการ: เสนอ browser → PHP endpoint → Ollama Cloud โดยเก็บ key/model ใน private config นอก web root
- [x] render ตัวอย่างปุ่มและหน้าต่างแชตที่ 1440×900 และ 375×812px; เปิด/ปิด/Escape/คืน focus และขอบหน้าต่างผ่าน ไม่มี page errors; ปุ่มส่ง disabled และระบุว่าเป็นตัวอย่าง
- [x] ตรวจรุ่น Typhoon ที่เจ้าของระบุเทียบกับ Ollama Cloud และ `https://docs.opentyphoon.ai/en/models/`; แจ้งข้อแตกต่างระหว่างโมเดลดาวน์โหลดกับ hosted inference ก่อนเชื่อมจริง
- ยกเลิกงานถัดไป: การเพิ่ม widget/public chat endpoint และการเชื่อม Ollama/Typhoon; ไม่ดำเนินการต่อโดยอัตโนมัติ

### ออกแบบ Database Service Ticket เพื่อพิจารณา (2026-11-13, D71)

เจ้าของระบุให้ออกแบบก่อนและยังไม่สร้าง จัดทำ `database/service-ticket-design.md`
พร้อมหน้าเอกสารภาพรวม/แผนผัง/Field ที่ `docs/service-ticket-database-design.html`
เสนอ 7 ตารางใหม่และใช้ admin_users เดิม: tickets, messages (แยก public/internal ด้วยชนิด),
attachments ส่วนตัว, events, access tokens แบบใช้ครั้งเดียว, customer sessions เฉพาะ Ticket,
notification outbox พร้อม retry/lease และคุมการส่งซ้ำ โดยอิง baseline MySQL 5.5.44 ที่บันทึกไว้

กำหนดความสัมพันธ์/ownership FK, field/index, state transitions, optimistic lock/idempotency,
ลิงก์ตอบกลับลูกค้า, privacy projection และแนวทางไฟล์/คิวที่ transaction SQL ไม่ครอบคลุม
แยกข้อเสนอที่รอยืนยัน: อายุสิทธิ์, editor scope, เรื่องปิดแล้ว, เลขรายปี, SMTP/cron และ retention
มีการ review schema/compatibility แยกก่อนส่งแบบ และอ้างอิงเอกสาร MySQL/PHP ทางการ

- [x] ออกแบบ/ตรวจข้อขัดแย้ง และจัดทำเอกสารแบบเท่านั้น; ไม่สร้างหรือแก้ตาราง ไม่เชื่อม DB ไม่รัน SQL/migration/test ที่สร้างฐาน และไม่แก้ source ของระบบ Ticket
- [x] ตรวจหน้าเอกสาร Chrome ที่ 375/768/1280/1440px: แผนผัง/เลือก 7 ตาราง/ขยาย field/axe/overflow ผ่านและไม่มี API calls; Prettier/diff ผ่าน และไม่มี SQL file เปลี่ยน
- [x] จัดทำลิงก์เอกสารสำหรับมือถือและเปิดหน้าแบบให้เจ้าของพิจารณา; ยังไม่อนุมัติ implementation/commit/push/deploy

### หน้ารายละเอียด Ticket และตัวอย่างใน Dev (2026-11-13, D70)

เจ้าของให้ทำหน้ารายละเอียดต่อ ปรับหน้า `service-tickets/:ticketId` ให้เห็นหัวข้อ/สถานะ/
ระดับผลกระทบสีเดียวกับหน้ารายการ พร้อมวันที่แจ้งและผู้รับผิดชอบ มีทางลัดไปปัญหา/รูป/
การจัดการ/ประวัติสำหรับมือถือ แสดงรายละเอียดปัญหาก่อนข้อมูลผู้ติดต่อ, จำนวนรูปและ modal
ดูภาพเดิม, บันทึกภายในและประวัติ แถวรายการส่ง search/page มาด้วยเพื่อกลับตำแหน่งตัวกรองเดิม

เนื่องจาก collection จริงยังว่าง จึงเพิ่ม `/admin-portal-update/service-tickets/example`
เฉพาะ Dev ใต้ Login เดิม พร้อมปุ่ม “ดู Ticket ตัวอย่าง” ใน Dev ตัวอย่างระบุชัดทุกส่วน
ใช้ภาพ CCTV จาก Company Profile เดิม ทดลองสถานะ/มอบหมาย/บันทึกและประวัติใน memory ได้
รีเซ็ต/โหลดใหม่แล้วเริ่มใหม่ โดยไม่เพิ่มลงรายการจริง ไม่ส่ง API/อีเมล และไม่เพิ่ม Database
route/module/data ของตัวอย่างถูกตัดออกจาก production build; หน้าข้อมูลจริงยังใช้ provider เดิม

- [x] Chrome ผ่าน LAN ทั้ง TH/EN ที่ 375/768/1024/1280/1440px: เปิดจากรายการ, summary/ทางลัด, รูป 2 รูป/modal/Escape/focus, บันทึก/ประวัติ/สลับภาษาไม่เสียค่าร่าง, ยืนยันก่อนออก/รีเซ็ต, reload ล้างตัวอย่าง, กลับตัวกรองและหน้ารายการเดิม; axe/overflow ผ่าน และไม่มี API write
- [x] anonymous ต้อง Login, ตัวอย่างไม่เปลี่ยนยอด 0 ของ collection จริง, production ไม่มี chunk/data EXAMPLE-001, unit tests 59 ผ่าน พร้อม typecheck/lint/build; audit สะอาด 27 routes × 4 widths
- [x] อัปเดตเอกสาร/Prettier/lint/diff check ผ่าน; ภาพจริงใน `screenshots/ticket-detail/`; ยังไม่ commit/push/deploy

### จำนวน Ticket ในบล็อกระดับผลกระทบ (2026-11-13, D69)

เจ้าของให้แสดงจำนวนในบล็อกเขียว/เหลือง/แดง เพิ่มตัวเลขพร้อมหน่วย “รายการ” จาก collection
เดียวกับหน้ารายการ โดยนับทั้งหมดรวมเรื่องปิดแล้ว และไม่เปลี่ยนตามตัวกรอง/การแบ่งหน้า
เหมือนการ์ดสถานะ ใช้ 0 เมื่อข้อมูลพร้อมและว่าง, ใช้ — ระหว่าง loading/error
ไม่เพิ่ม Database/API หรือ Ticket สมมติใน product

- [x] Chrome ผ่าน LAN ทั้ง TH/EN ที่ 375/768/1024/1280/1440px: 0 เมื่อว่าง, provider QA หลายระดับ 6/9/12, ยอดคงเดิมเมื่อกรอง/ค้นหา/แบ่งหน้า, loading/error ใช้ — และ retry กลับยอดจริง; axe/overflow ผ่าน และตรวจภาพจริง
- [x] typecheck/lint/58 tests/build ผ่าน, audit สะอาด 26 routes × 4 widths, เอกสาร/Prettier/diff check ผ่าน; ไม่ commit/push/deploy

### บล็อกสีระดับผลกระทบใน Admin Ticket (2026-11-13, D68)

เจ้าของให้เพิ่มบล็อกสีเขียว/เหลือง/แดงใต้การ์ดสถานะตามภาพ จึงเพิ่มแถบ “ระดับผลกระทบ”
เหนือฟอร์มตัวกรอง: เขียว = สอบถามวิธีใช้งานระบบ, เหลือง = ใช้งานได้บางส่วน,
แดง = ระบบไม่สามารถใช้งานได้ ใช้ตัวเลือก/คำแปลเดิมและกำหนด semantic tokens ใน `@theme`
เฉพาะแถบนี้ มีข้อความกำกับทุกสีและรองรับจอแคบ ไม่เพิ่ม Database หรือข้อมูล Ticket

- [x] ตรวจ Chrome ผ่าน LAN ทั้ง TH/EN ที่ 375/768/1024/1280/1440px: ลำดับสี/ข้อความ/ตำแหน่ง, axe contrast และ overflow ผ่าน; ภาพใน `screenshots/ticket-impact/`
- [x] typecheck/lint/57 tests/build ผ่าน
- [x] audit สะอาด 26 routes × 4 widths, Prettier และ diff check ผ่าน; อัปเดต design/content/Product UI docs; ไม่มี commit/push/deploy

### เปิด Dev ให้ดูจากมือถือผ่าน LAN (2026-11-13, runtime only)

เจ้าของขอใช้ IP สำหรับดู Dev ในมือถือ ตรวจ Wi-Fi ของเครื่องรันเว็บพบ `192.168.1.119`
จึงเปิด `http://192.168.1.119:5173` พร้อมคง `localhost:5173` เดิม ใช้ helper ที่ Git ignore
ใน `.esi-admin/dev/lan-proxy.mjs` รับเฉพาะ IP เครื่องและ subnet Wi-Fi นี้ ตรวจ Host/Origin
ก่อนส่ง HTTP/WebSocket เข้า localhost; คง session/CSRF และ PHP/Database profile เดิม
ไม่ได้แก้ source ของ auth หรือเพิ่มกฎ Firewall (ตรวจพบกฎ Node เดิมอนุญาตอยู่แล้ว)

- [x] HTTP หน้าเว็บ/ฟอร์ม/session 200, anonymous protected API 401, private files 404 และ Origin อื่น 403
- [x] Chrome ขนาดมือถือ 375px ผ่าน LAN: หน้าเว็บ/ฟอร์มไม่ล้น, Admin กลับ Login ตามเดิม, Vite HMR WebSocket เชื่อมต่อ และไม่มี page errors
- [x] รัน localhost Vite + Chaiyo PHP profile เดิม + LAN helper ค้างไว้; helper ต้องเริ่มใหม่เมื่อปิด process และต้องตรวจ IP ใหม่หาก DHCP เปลี่ยน

### ปรับ Admin Ticket เป็น Product UI (2026-11-12, D67)

เจ้าของให้ทำหน้าจอแบบ Product เพื่อไม่ต้องแก้โครง/ข้อความซ้ำ จึงถอดคำอธิบายโครงหน้า/รอเชื่อมข้อมูล
และปุ่มเปิด preview ออกจากหน้าจอ ใช้ยอดนับจาก collection เดียวกับรายการ, ตัวกรองจริง/แบ่งหน้า,
empty/no-results/loading/error/not-found states และรายละเอียดตามรหัส Ticket พร้อมขยายรูปใน modal
สัญญา data provider แยกจาก UI; ค่าเริ่มต้นยังเป็น collection ว่างแบบอ่านอย่างเดียว ไม่มี Ticket สมมติ
และยังไม่เพิ่ม Database/API ตามข้อกำหนดเดิมของเจ้าของ ส่วนแก้ไข/บันทึกจะแสดงเมื่อ provider มีสิทธิ์เขียนจริงเท่านั้น

- [x] Chrome ตรวจ TH/EN ที่ 375/768/1024/1440px: empty/populated list, filter/status cards/แบ่งหน้า, รายละเอียด/ขยายรูป/Escape/คืน focus, บันทึกสำเร็จ/ผิดพลาดเก็บค่าร่าง/ยืนยันก่อนออก, loading/error/retry/read-only, axe และ overflow ผ่าน โดยใช้ provider QA แยกจาก product; anonymous ต้อง Login และไม่มี Ticket API/write
- [x] typecheck/lint/Prettier/57 tests/build ผ่าน; audit รอบสุดท้ายสะอาด 26 routes × 4 widths; ปรับเอกสารเป็น Product UI, ตรวจภาพจริงใน `screenshots/admin-ticket-product/`, ไม่มีข้อมูล QA ใน dist และไม่แก้ server/database; ยังไม่ commit/push/deploy

### โครงหน้า Admin Service Ticket (2026-11-12, D66)

เจ้าของให้ทำหน้า Service Ticket โดยเฉพาะใน Admin และระบุ “ทำโครงก่อน ยังไม่ต้องทำ Database”
จึงเพิ่มหน้ารายการ `/admin-portal-update/service-tickets` และโครงหน้ารายละเอียด `/preview`
พร้อมเมนูใน Admin เดิม ใช้ Login เดิม ไม่เพิ่ม schema/API/repository สำหรับ Ticket หรือเชื่อมฟอร์มลูกค้าเข้าระบบรับเรื่อง
รายการว่างและจำนวนเป็นขีดรอข้อมูล ไม่มี Ticket/ประวัติ/ผู้รับผิดชอบสมมติ; controls สำหรับบันทึกยัง disabled
ตัวกรองเป็นโครง UI ที่เปลี่ยน URL เท่านั้น ปุ่มเปิดฟอร์มลูกค้า/ดูโครงรายละเอียด/กลับรายการใช้งานได้ TH/EN

- [x] เพิ่มเมนู/หน้ารายการ/โครงรายละเอียดใต้ AdminAuthLayout และคงการป้องกันเดิม
- [x] Chrome ตรวจ TH/EN ที่ 375/768/1024/1440px: list/detail, Apply/Clear รวมค่าร่างก่อน Apply, refresh, การสลับภาษา, disabled controls และไม่มี Ticket API/write; anonymous เข้าหน้า Login เดิม, editor ไม่ได้เมนู Audit เพิ่ม; axe/overflow ผ่าน
- [x] typecheck/lint/Prettier/52 tests/build ผ่าน และ audit สะอาด 26 routes × 4 widths รวมสองหน้าใหม่ขณะ Login ด้วยฐาน auth ทดสอบเดิม; ไม่มีการแก้ server/database หรือ schema Ticket
- [x] ภาพจริง `screenshots/admin-tickets/`; ขอบเขตและงานถัดไปใน `docs/admin-service-ticket-structure.md`; ยังไม่ commit/push/deploy

### แนบรูปภาพใน Service Ticket preview (2026-11-12, D65)

เจ้าของให้เพิ่มช่องแนบรูปในหน้าแจ้งปัญหา ต่อจาก D64 ที่ยังเป็น UI ใน Dev เท่านั้น
เลือก JPG/PNG/WebP รวมสูงสุด 5 รูป รูปละไม่เกิน 5 MB พร้อม thumbnail/ชื่อไฟล์/ลบรูป
แสดงภาพชุดเดิมในหน้าตรวจทานและคงไว้เมื่อกลับไปแก้ไข ตรวจชนิด/ขนาด/จำนวนและเปิดภาพได้จริง
เก็บ File/blob URL ใน browser memory เท่านั้น ไม่มี upload/API/อีเมลหรือการบันทึก; คืน blob URLs เมื่อลบ/ออกจากหน้า

- [x] เพิ่ม picker/preview/review TH/EN และกำหนด limits ใน data แยกจาก Admin
- [x] Chrome ตรวจ TH/EN ที่ 375/768/1024/1440px: เลือกหลายรูป/ลบ/เลือกซ้ำ, ปฏิเสธไฟล์ผิดชนิด/เกินขนาด/เปิดไม่ได้/เกินจำนวนโดยรักษารูปเดิม, review-edit แสดงรูปเดิม, keyboard picker/axe/overflow ผ่าน; คืน blob URLs เมื่อออกจากหน้า ไม่มี upload/storage และกลับเข้าฟอร์มแล้วว่าง
- [x] typecheck/lint/Prettier/52 tests/build ผ่าน และ audit สะอาด 24 routes × 4 widths; รอบแรกอ่าน contrast หน้า Solutions ระหว่าง animation จึงตรวจซ้ำผ่านโดยไม่แก้หน้าเดิมหรือปิดกฎ; ภาพจริงใน `screenshots/ticket-attachments/`; ยังไม่ commit/push/deploy

### หน้า Service Ticket สำหรับตรวจฟอร์มใน Dev (2026-11-12, D64)

**D64:** เจ้าของให้ปุ่มแจ้งปัญหาไปหน้าใหม่และเริ่ม Service Ticket; เมื่อถามขอบเขต เจ้าของเลือก
“ทำหน้าฟอร์มใน Dev ให้ตรวจดูก่อน” จึงเพิ่ม `/service-ticket` และเชื่อมปุ่มเดิมด้วย React Router
รอบนี้เป็น UI preview: ข้อมูลผู้ติดต่อ/หน้างาน, ระบบจาก service data, ผลกระทบ, หัวข้อและรายละเอียด
มี required/email validation และหน้าตรวจทาน/กลับไปแก้ไข โดยไม่ส่ง API/อีเมล ไม่บันทึกลงเครื่องหรือฐานข้อมูล
ปุ่มส่งจริงยัง disabled และมีคำอธิบายสถานะ preview; ไม่เพิ่ม endpoint/backend หรือแก้ schema/Hosting
UI copy/fields ใหม่เป็น draft ให้เจ้าของตรวจ ปิดการ index และยังไม่เพิ่มใน sitemap จนกว่าจะพร้อมใช้งาน

- [x] เชื่อมปุ่มแคปซูลเดิมไปหน้าใหม่ พร้อม form/review TH/EN และข้อมูลติดต่อ ESI เดิม
- [x] Chrome ตรวจ TH/EN ที่ 375/768/1024/1440px: ปุ่มแบนเนอร์เข้า route ใหม่, required/email validation, review/edit รักษาข้อมูล, สลับภาษาโดยข้อมูลไม่หาย, focus และ axe หน้า review ผ่าน; ไม่มี overflow/page error และไม่มีการส่งข้อมูลจากฟอร์ม; reload แล้วค่ากลับว่าง
- [x] typecheck/lint/Prettier/52 tests/build ผ่าน และ audit สะอาด 24 routes × 4 widths รวมหน้าใหม่; noindex ไม่ค้างเมื่อกลับ Contact
- [x] ภาพ form/review desktop/mobile ใน `screenshots/service-ticket/`; ขอบเขตและงานถัดไปใน `docs/service-ticket-preview.md`; ยังไม่ commit/push/deploy

### ปุ่มแจ้งปัญหาในแบนเนอร์ (2026-11-12, D63)

เจ้าของให้เปลี่ยนสีเมื่อแตะ/กด: เปิดสถานะ hover (`esi-secondary`) และ active (`esi-navy`)
โดยใช้ native button ที่ยังไม่ผูก URL แทน disabled เพื่อให้ตอบสนองต่อ mouse/touch/keyboard ได้
คงทรงแคปซูลในกรอบเดิม; กดยังไม่เปลี่ยนหน้า ไม่ submit และไม่เรียก API ระหว่างรอ URL

- [x] Chrome ตรวจ TH/EN ที่ 375/768/1024/1440px: cursor เป็น pointer, hover เป็น esi-secondary, mouse/touch/Space press เป็น esi-navy และคืนสีปกติเมื่อปล่อย, ทรงแคปซูลพอดีกรอบ; ไม่มี navigation/overflow/page error ระหว่างรอ URL
- [x] typecheck/lint/52 tests/build ผ่าน และ audit สะอาด 23 routes × 4 widths; ภาพขยาย idle/hover/pressed ใน `screenshots/ticket-button/`; ยังไม่ commit/push/deploy

เจ้าของชี้ว่าปุ่มเหลี่ยมทับกรอบวงรี จึงแก้เฉพาะปุ่มที่ซ้อนในภาพให้เป็นทรงแคปซูล
และลดขนาดให้เว้นขอบภายในกรอบเดิม; Primary Button ใต้ภาพบนมือถือใช้รูปแบบปกติของเว็บ

- [x] ตรวจภาพขยายระยะขอบและทรงแคปซูลบน desktop/tablet พร้อม mobile และมาตรฐานโปรเจกต์ผ่านตามผลล่าสุดด้านบน

เจ้าของเปลี่ยนจาก Text Button เป็น Primary Button ล่าสุด: ใช้พื้น `esi-blue` ข้อความสีขาว
และ chevron ตาม shared Button ทั้ง desktop/mobile โดยยัง disabled ระหว่างรอ URL

- [x] Chrome ตรวจ Primary Button ทั้ง TH/EN ที่ 375/767/768/1024/1440px: พื้น esi-blue พร้อม chevron, ตำแหน่งถูกต้อง label ไม่ล้น และ disabled ระหว่างรอ URL; typecheck/lint/Prettier/52 tests/build ผ่าน และ audit สะอาด 23 routes × 4 widths; อัปเดต screenshot แล้ว

เจ้าของปรับเป็น Text Button: เหลือข้อความอย่างเดียว ไม่มีไอคอนลูกศร พื้นหลังหรือกรอบของปุ่ม HTML
ทั้ง desktop/mobile; ช่องวงรีเดิมเป็นส่วนหนึ่งของ PNG จึงคงภาพต้นฉบับ และยัง disabled ระหว่างรอ URL

- [x] Chrome ตรวจ TH/EN ที่ 375/767/768/1024/1440px: Text Button ไม่มี icon/background/border ของ HTML, ตำแหน่งถูกต้องและ disabled ระหว่างรอ URL; typecheck/lint/Prettier/52 tests/build ผ่าน และ audit สะอาด 23 routes × 4 widths; อัปเดต screenshot แล้ว

**D63:** เจ้าของให้ใส่ปุ่มในช่องวงรีว่างของแบนเนอร์ Service Ticket และระบุให้ใส่ปุ่มก่อนเพราะยังไม่มี URL
จึงวางปุ่ม “แจ้งปัญหา” / “Report an issue” ทับช่องเดิมตั้งแต่ `md`; จอเล็กใช้ปุ่มเต็มความกว้างใต้ภาพ
เพื่อให้อ่านและแตะได้สะดวก ใช้ disabled button ขณะ URL ใน `src/data/contact.ts` ว่าง โดยไม่สร้างปลายทางสมมติ
เมื่อได้ URL ให้ใส่ใน data เพื่อเปลี่ยนเป็นลิงก์ได้; คง PNG ต้นฉบับเดิม เป็นส่วนต่อเนื่องจาก D62

- [x] เพิ่ม shared banner component, ปุ่ม TH/EN และ URL placeholder ที่ยังไม่เปิดให้กด
- [x] Chrome ตรวจ TH/EN ที่ 375/767/768/1024/1440px: มีปุ่มที่มองเห็นเพียงหนึ่งปุ่ม, อยู่กลางช่องวงรีตั้งแต่ md/อยู่ใต้ภาพบนจอเล็ก, ปุ่ม disabled ไม่มี href เมื่อ URL ว่าง, label ไม่ล้นและไม่มี page error; ภาพจริงใน `screenshots/ticket-button/`
- [x] typecheck/lint/Prettier/52 tests/build ผ่าน และ audit สะอาด 23 routes × 4 widths; ยังไม่ commit/push/deploy

### แบนเนอร์ ESI Service Ticket หน้า Contact (2026-11-12, D62)

**D62:** เจ้าของให้วางแบนเนอร์ที่แนบใต้ Hero หน้า Contact ก่อนข้อมูลติดต่อและแผนที่ตามลูกศร
ใช้ PNG ต้นฉบับ 2172×724 ที่ `/images/contact/esi-service-ticket.png` แสดงเต็มความกว้าง Container
และสัดส่วนเดิมโดยไม่ตัดภาพ ไม่เพิ่มข้อความ/ปุ่ม/ลิงก์ในภาพ; metadata และ alt TH/EN อยู่ใน `src/data/contact.ts`

- [x] วางภาพก่อน contact/map พร้อม Reveal และ responsive sizing
- [x] Chrome ตรวจ TH/EN ที่ 375/768/1024/1440px: ภาพต้นฉบับ 2172×724 อยู่ระหว่าง Hero กับ contact/map, สัดส่วน 3:1 ไม่ถูกตัด ไม่มี overflow/page error; SHA-256 ตรงกับไฟล์แนบ
- [x] typecheck/lint/52 tests/build ผ่าน และ audit สะอาด 23 routes × 4 widths (axe WCAG 2 A/AA); ภาพจริง `screenshots/contact-banner/contact-th-1440.png` และ `contact-th-375.png`; ยังไม่ commit/push/deploy

### โลโก้พาร์ทเนอร์เลื่อนไปทางขวา (2026-11-12, D61)

**D61:** เจ้าของขอให้ส่วน Brand Partners ในหน้าแรกเลื่อนไปทางขวาช้า ๆ อย่างต่อเนื่องเพื่อโชว์ครบทุกแบรนด์
จึงขยายจาก 12 แบรนด์ตัวแทนเป็นทั้ง 51 แบรนด์จาก Company Profile ในสองแถว วนแบบไร้รอยต่อ
คงสี/สัดส่วนเดิม และแสดงรายการนิ่งครบทุกแบรนด์เมื่อเปิด reduced motion
เจ้าของให้เอาปุ่มหยุด/เล่นออกตามภาพเพิ่มเติมในวันเดียวกัน จึงเหลือเฉพาะลิงก์ “ดูแบรนด์ทั้งหมด”
เป็นข้อยกเว้นของข้อกำหนดเดิมที่ไม่ใช้ marquee; หน้า Solutions/detail และองค์กรที่ร่วมงานยังใช้รูปแบบเดิม

- [x] ปรับ Home/shared component, ดึงแบรนด์จาก data และซ่อนสำเนาวนซ้ำจาก screen reader
- [x] typecheck/lint/Prettier/build และ 52 unit tests ผ่าน; audit สะอาด 23 routes × 4 widths (axe WCAG 2 A/AA)
- [x] Chrome ตรวจ TH/EN ที่ 375/768/1024/1440px: ทั้งสองแถวเลื่อนขวา, ครบ 51 แบรนด์ในแต่ละรอบ, รอยต่อไร้การกระโดด และเปลี่ยน reduced motion ขณะเปิดหน้าได้; ไม่มี overflow/ภาพเสีย/page error; Solutions ยังคงแสดงรายการนิ่งครบ 51 แบรนด์
- [x] ตรวจซ้ำหลังถอดปุ่มหยุด/เล่น: TH/EN ที่ 375/768/1024/1440px ไม่มีปุ่มใน section, โลโก้ยังเลื่อนขวาครบ 51 แบรนด์และคงลิงก์เดิม; typecheck/lint/52 tests/build ผ่าน และ audit สะอาด 23 routes × 4 widths; อัปเดตภาพจริงแล้ว
- [x] ภาพจริง `screenshots/brand-marquee/partners-th-1440.png` และ `partners-th-375.png`; unit tests ใช้ temporary directory ใน workspace เพื่อเลี่ยงความต่างตัวพิมพ์ชื่อ sandbox path บน Windows; ยังไม่ commit/push/deploy

### เปลี่ยน URL Admin (2026-11-11, D60)

เจ้าของขอเปลี่ยนทางเข้าจาก `/admin` เป็น `/admin-portal-update/` ตามลูกค้า
เปลี่ยน frontend routes, Login return URL, ลิงก์จัดการผลงาน/Preview/Audit และการแยก public visitor count ให้ครบ
เส้นทางหน้าเดิมตอบ 404 โดยไม่ redirect ไป URL ใหม่; API `/api/admin/*` และการตรวจ session/role/CSRF ยังคงเดิม
การเปลี่ยน URL ช่วยลดการสแกนเส้นทางทั่วไป ไม่ใช้แทนการยืนยันตัวตนและการตรวจสิทธิ์

- [x] typecheck/lint/build, 52 tests, PHP security 190 + HTTP 232 checks และ extracted production ZIP 1,224 checks ผ่าน รวม Login ทางใหม่/old URL 404
- [x] audit สะอาด 23 routes × 4 widths รวมเส้นทางใหม่/ตัวกรอง/Preview/Publish/Audit และจัดทำ `ESI-Admin-Portal-Update.zip` 35 ไฟล์ 237,552 bytes สำหรับแตกทับ httpdocs; ตรวจหลังแตกทับรุ่นเดิมว่าตรง build ใหม่ครบทุกไฟล์
- [ ] เจ้าของอัปโหลด patch และตรวจ URL ใหม่บน Hosting จริง

- [x] ปรับไอคอนรหัสผ่านหน้า Login ตามเจ้าของ: ซ่อนรหัสใช้ EyeOff และแสดงรหัสใช้ Eye; คงปุ่มสลับและ accessible labels เดิม; Chrome ตรวจ type/icon/value/mobile ผ่าน, typecheck/lint/52 tests/Chaiyo build ผ่าน และอัปเดต ZIP แล้ว (2026-11-11)
- [x] เจ้าของต้องการชุดอัปเดตเฉพาะไฟล์ที่เปลี่ยนแทน ZIP ทั้งเว็บ: เตรียม `ESI-Password-Icon-Update.zip` 236,680 bytes สำหรับแตกทับใน httpdocs โดยตรง; เทียบกับชุด production ก่อนแก้ไอคอนและตรวจหลังแตกทับว่าตรงกับ build ใหม่ทุกไฟล์; งานอัปเดตต่อไปให้ส่ง patch ตามรุ่นที่ติดตั้งเมื่อทำได้

### Chaiyo production Admin (2026-11-11, D59)

**D59:** เจ้าของต้องการ ZIP ที่อัปโหลดแล้วใช้ Admin บน Chaiyo ได้ จึงขยายขอบเขตจาก Dev ไป production
สำหรับ Login/Logout, project CRUD, Draft/Publish/Unpublish, ภาพอัปโหลด และ Audit Log
ชุด static เดิมที่ส่งให้ไม่มี PHP API และใช้งาน Admin ไม่ได้ ต้องแทนที่ด้วยชุดติดตั้งเต็ม
บัญชี/session/audit ใช้ MySQL Chaiyo เดิม; ผลงานเก็บ JSON ส่วนตัวบน Hosting ตามสถาปัตยกรรมไฟล์เดิม
ไม่ migrate ตาราง SQL ผลงานในรอบนี้ และไม่ส่งข้อมูลทดสอบไปฐานจริง

- [x] เพิ่ม production PHP repository/API, actual-webroot config validation, ปิด Dev bridge endpoints
- [x] เพิ่ม public project feed และ sitemap ที่เปลี่ยนตาม Publish โดยไม่ rebuild
- [x] สร้าง ZIP แยก `httpdocs` และ private sibling พร้อม config ส่วนตัวแยกนอก ZIP
- [x] ทดสอบ ZIP ที่แตกจริง, production HTTPS cookie, project CRUD/upload/publish และ SQL audit รวม SQL outage/replay; 52 unit tests, 190 PHP security + 232 HTTP checks, 9 transport tests, typecheck/lint/build และ audit 23 routes × 4 widths ผ่าน
- [ ] เจ้าของอัปโหลดชุดเต็ม/config และตรวจการทำงานบน Hosting จริง
- [x] แก้ ZIP หลัง Plesk แจ้ง backslash path warning: สร้าง entry ด้วย `/` ชัดเจนแทน Windows CreateFromDirectory; ตรวจ raw central/local headers และแตกด้วย Info-ZIP exit 0 ไม่มี warning ก่อนทดสอบ production รวม 1,218 checks ผ่าน; log จากเจ้าของยังแสดงการแตกผิดชั้น `httpdocs/httpdocs` จึงต้องแตกใหม่ที่โฟลเดอร์หลักของโดเมน

- [x] เอาปุ่ม “กรอกผลงานตัวอย่าง” พร้อม sample URL/autofill และคำแปลออกจาก Admin ตามเจ้าของ (2026-11-11); ข้อมูล fixture สำหรับทดสอบย้ายไป `src/test/fixtures/` และ audit ใช้เฉพาะ workspace แยก; typecheck/lint/52 tests/build และ audit 23 routes × 4 widths ผ่าน รวมฟอร์มใหม่/URL ตัวอย่างเก่าต้องว่าง; ภาพจริง `screenshots/admin-actions-removed.png`

### Admin Audit Log (2026-11-11, D58)

- [x] เจ้าของสั่งสร้างหน้า Audit Log ภายใน Admin; แสดง rendered mockup desktop/mobile ก่อนทำหน้าจริง
- [x] หน้า `/admin/audit-logs` TH/EN เฉพาะ admin พร้อมตัวกรองกิจกรรม/ผลลัพธ์/ผู้ใช้/วันที่ และ SQL pagination 25 รายการ แสดงเวลาไทย
- [x] บันทึก Login/Logout และคำสั่งผลงานจริงลง `admin_events` ของ profile ที่ใช้งาน โดยไม่สร้างประวัติย้อนหลังหรือ fake logs บน Hosting
- [x] เพิ่ม durable outbox กับ journal ของผลงานในเครื่องและ idempotent ingestion เพื่อ retry โดยไม่เกิด log ซ้ำ
- [x] typecheck/lint/53 Vitest tests/build ผ่าน; PHP security 189 + HTTP/MySQL 232 checks ผ่าน; audit สะอาด 23 routes × 4 widths รวม private ingest/admin-only/event filters และประวัติการทำผลงานจริงในฐานทดสอบแยก
- [x] ทดสอบ Login/Logout และอ่าน log จริงจาก Chaiyo ผ่าน 200 โดยไม่แก้ผลงาน; ตรวจ empty table/axe, วันที่กลับลำดับ, Clear ที่ล้างค่าร่างผิดและ Apply/Clear ค่าเดิม refresh ได้ ภาพ TH desktop/mobile อยู่ใน `screenshots/admin-audit/`

**D58 (2026-11-11):** เจ้าของขอสร้าง Audit Log เองใน Admin จึงเพิ่มหน้า/API และเก็บเหตุการณ์ใน Database เดิมจาก Dev ตาม D57. ใช้ server-side actor, จำกัด admin อ่าน, ไม่เก็บ secrets/IP/เนื้อหาผลงานเต็ม และไม่เปิดการแก้/ล้าง log ผ่าน UI. Project storage ยังเป็นไฟล์ ไม่ใส่ FK ปลอมไป MySQL และไม่ deploy production; รายละเอียด `database/audit-log.md`.

### เชื่อม Dev กับ Database Chaiyo (2026-11-10, D57)

- [x] เจ้าของสั่งให้เชื่อม Database Chaiyo โดยยังยึด Dev ก่อนตาม D56; ใช้ auth/session ของฐานเดิมและไม่ย้าย project storage หรือ deploy Admin สาธารณะ
- [x] ตรวจ Plesk ยืนยัน host `mysql-5.5.chaiyohosting.com:3306`, ฐาน `esithcom_website`, user `esi_webapp`; SSH access เป็น `Forbidden`
- [x] ตรวจ DNS/TCP/MySQL greeting แบบไม่ส่ง credentials: server `5.5.44-cll-lve` ติดต่อได้ แต่ `CLIENT_SSL` เป็น 0
- [x] เตรียม opt-in profile และ read-only connection check พร้อม private config แยกจาก Local; เลือก legacy ตาม endpoint เดิมอย่างชัดเจนและรองรับ verified TLS โดยไม่ fallback อัตโนมัติ
- [x] ตรวจ typecheck/lint/43 Vitest tests/build, 9 connector tests, PHP security 148 checks + HTTP/PDO 118 checks ผ่าน; audit สะอาด 22 routes × 4 widths โดยใช้ฐาน Local แยก
- [x] เจ้าของกรอกและแก้ password เองใน private config; ตรวจเชื่อมต่อฐาน `esithcom_website` สำเร็จ พบบัญชี admin ที่ active 1 บัญชี และสลับ Vite bridge ไป PHP profile Chaiyo ที่ `127.0.0.1:8788`
- [x] Login ด้วย `esi_admin` ผ่าน 200, protected projects API ผ่าน 200, Logout ผ่าน 200 และ API หลัง Logout ตอบ 401; query ฐาน Chaiyo ยืนยัน session ของการทดสอบถูก revoke 1 รายการ โดยไม่แสดง password/token/hash และไม่เปลี่ยน schema หรือ project data
- [x] ตรวจ connection/config/bridge อยู่ใน Git ignore, private routes ของ Chaiyo ตอบ 404 ผ่าน Vite และไม่พบรหัส Database/internal key ใน client build

**D57 (2026-11-10):** เจ้าของอนุมัติเชื่อม Database Chaiyo และยืนยันใช้ข้อมูล Connection info ของ Plesk ตาม endpoint เดิม. เตรียม connector สำหรับ Dev แยกจาก initializer/audit ในเครื่อง ใช้ legacy transport อย่างชัดเจนตาม MySQL 5.5 ของผู้ให้บริการ (ไม่มี TLS); verified TLS เป็นอีกโหมดหนึ่งที่ไม่ fallback อัตโนมัติ. เจ้าของกรอก password เองใน `.esi-admin/chaiyo/connection.json` ที่ Git ignore. ดู `database/chaiyo-connection.md` สำหรับการตั้งค่า/ตรวจ connection. Project storage และเว็บไซต์ production ยังอยู่ในขอบเขตเดิมตาม D56.

ผลตรวจจริง: ช่วงแรก MySQL ตอบ 1045; Plesk role เป็น Read and Write และ query `CURRENT_USER()` ส่วน host คืน `%`. หลังเจ้าของแก้รหัสใน private config connection/Login/Logout ผ่านครบ. ทดสอบผ่าน Vite bridge และ query session ที่ revoke แล้วบน Chaiyo เพื่อยืนยันว่าไม่ใช้ฐาน Local แทน. กระบวนการ `dev:chaiyo` เปิดไว้ให้เจ้าของใช้งานต่อ; ไม่ reset password, ไม่เพิ่ม GRANT และไม่ migrate ผลงาน.

### PHP Login และ Database ใน Dev (2026-11-06, D56)

- [x] ปรับสัดส่วนหน้า Login ตามภาพเจ้าของ (2026-11-10): desktop แสดงภาพเต็มด้วย `object-contain` ในพื้นที่ซ้าย แยกฟอร์มขวากว้าง 320–400px และจัดกลางแนวตั้งตามพื้นที่หน้าจอ; คงภาพเหนือฟอร์มบนมือถือ ตรวจภาพจริง 8 ขนาดรวม 1897×867/1518×694/1366×768 พร้อม keyboard ใน `screenshots/auth-fit/`; typecheck/lint/43 tests/build ผ่าน และ audit สะอาด 22 routes × 4 widths
- [x] ใส่ภาพหุ่นยนต์ ESI ที่เจ้าของแนบเป็นพื้นหลังหน้า Login ใน Dev (`src/assets/admin/login-background.png`); desktop วางฟอร์มขวาและมือถือ/แท็บเล็ตวางใต้ภาพ ตรวจ rendered screenshot 375/768/1024/1440px ใน `screenshots/auth-background/`; typecheck/lint/43 tests/build ผ่าน และ audit สะอาด 22 routes × 4 widths
- [x] เอาข้อความ “ระบบทดสอบในเครื่อง” / “Local development” ใต้ฟอร์ม Login ออกตามภาพเจ้าของ (2026-11-06) · typecheck/lint/43 tests/build ผ่าน, audit สะอาด 22 routes × 4 widths; ตรวจภาพ TH ที่ desktop/mobile ใน `screenshots/auth-dev/admin-login-th-*.png`
- [x] เจ้าของอนุมัติให้ทำขั้นต่อไปโดยกำชับ Dev ก่อน; งานนี้ทำ connection และ Login/Logout/ป้องกัน API ก่อน ยังไม่ deploy Chaiyo
- [x] แสดง rendered mockup หน้า Login ก่อนนำไปทำ React จริง; ใช้สี/ฟอนต์ ESI เดิม รองรับ TH/EN และมือถือ
- [x] เตรียม PHP 8.3.36 / MariaDB 11.4.13 แบบ portable ตรวจ publisher SHA-256; config/tools/data/credentials อยู่ใน `.esi-admin/dev/` ไม่แก้ PATH หรือติดตั้ง Windows service
- [x] แยกฐาน `esi_dev` กับบัญชี `esi_dev_admin` จาก Hosting; PDO ใช้ utf8mb4/strict/UTC และ Dev config ปฏิเสธ DSN/origin ที่ไม่ใช่ loopback
- [x] เพิ่ม `/admin/login`, Logout, safe return URL, ตรวจ active/role/session, session rotation/revocation, idle/absolute expiry, rate limiting และ CSRF
- [x] ป้องกัน API เดิมผ่าน PHP authorization จริงทุก request; ปิด route internal authorization และการเข้าถึง private files ผ่าน Vite รวม `@fs`
- [x] เพิ่มคำสั่ง Dev แบบเดียวเปิด PHP/MariaDB/Vite และ `test:auth`; ตรวจ 43 Vitest tests, PHP security checks 91 และ actual HTTP/PDO checks 118 ผ่าน
- [x] audit สะอาด 22 routes × 4 widths: axe WCAG 2 A/AA, SEO/overflow/ภาพ/ลิงก์/console, Login จริงและการป้องกัน API/private files, gallery และ management flows เดิมผ่าน
- [x] ตรวจ typecheck/lint/build ผ่าน, Dev session ตอบ 200, private files ตอบ 404 และไม่พบค่า secrets ของ Dev ใน client build; เปิด PHP/MariaDB ให้ลองที่ localhost พร้อมไฟล์บัญชี Dev แยก
- [ ] ย้าย project CRUD/upload/publish จาก local data files เข้า MySQL และเตรียม production deployment — อยู่นอกงาน authentication รอบนี้

**D56 (2026-11-06):** เจ้าของสั่ง “ทำได้เลยครับ แต่ต้องทำใน Dev ก่อนนะ” หลังแนะนำเริ่ม connection/Login ก่อน จึงทำ PHP authentication และป้องกัน Admin/API บนเครื่อง โดยแยกบัญชี/ฐานข้อมูล/secrets จาก Hosting ทั้งหมด. โปรเจกต์ยังเก็บ draft/published/images ในไฟล์แบบเดิม แต่ต้องมี session และ CSRF จึงเรียก API ได้ ไม่ได้ migrate เนื้อหาหรือ deploy PHP API ขึ้น Chaiyo. `npm run dev` เปิด runtime ในเครื่อง; บัญชีทดสอบอยู่ที่ `.esi-admin/dev/dev-admin-credentials.txt`. Audit ใช้ PHP/MariaDB และข้อมูลชุดแยกแต่ละรอบ ตรวจ login จริงพร้อม gallery/publishing เดิม โดยไม่เปลี่ยนงานในเครื่องของเจ้าของ. ภาพ Login จริงอยู่ใน `screenshots/auth-dev/`.

### เตรียมบัญชี Admin แรก (2026-11-06, D55)

- [x] เจ้าของสั่งให้สร้างบัญชีแอดมิน เตรียมชื่อ `esi_admin`, display name `ESI Administrator`, role `admin`
- [x] สร้างรหัสผ่านสุ่ม 32 bytes ในเครื่องและ bcrypt `$2y$` cost 12; ตรวจ PHP documentation test vector, correct-password และ wrong-password ผ่าน โดยไม่แสดง plaintext ใน output หรือใส่ใน SQL
- [x] เก็บ credentials/private state/SQL ใน `.esi-admin/` ที่ Git ignore; SQL ใช้ INSERT แบบ guarded ไม่เขียนทับบัญชีเดิม
- [x] เจ้าของล็อกอิน Plesk ใหม่และยืนยัน ณ ขั้นเพิ่มสิทธิ์ตาม Browser Use policy แล้ว; เปิด phpMyAdmin ผ่าน Web Admin ของ Plesk เพื่อออก SSO session ใหม่ก่อน INSERT
- [x] สร้าง `esi_admin` id 1, role `admin`, `is_active=1` บน Hosting จริง; ตรวจ matching accounts/active admins/expected hash matches เป็น 1/1/1 และไม่มี session ค้าง
- [x] เก็บไฟล์ credentials `.esi-admin/initial-admin-credentials.txt` สถานะ created-in-database พร้อมส่งลิงก์ส่วนตัวให้เจ้าของ; ภาพหลักฐาน `screenshots/database/admin-account-created.jpg` ไม่แสดงรหัสผ่านหรือ hash

**D55 (2026-11-06):** เจ้าของอนุมัติสร้างบัญชี Admin แรกและตอบ “ล็อกอินแล้ว ยืนยันสร้าง esi_admin” หลัง Plesk session หมดอายุ จึงสร้างบัญชี id 1 สำเร็จด้วย bcrypt `$2y$` cost 12 และรหัสผ่านสุ่มจาก 32 bytes ในเครื่อง เก็บ credentials เฉพาะ `.esi-admin/` ที่ Git ignore. ใช้ bcryptjs 3.0.3 เฉพาะเครื่องมือส่วนตัว ไม่เพิ่ม dependency ให้เว็บไซต์; ตรวจ compatibility ด้วย PHP documentation test vector, correct/wrong password และตรวจ hash ที่บันทึกตรงกับที่เตรียมไว้โดยไม่ดึง hash/รหัสผ่านจริงมาแสดงในผล query. phpMyAdmin แสดง “1 row inserted” และ metadata ยืนยันหนึ่งบัญชี แต่ SELECT ROW_COUNT() แสดง 0 เพราะมีคำสั่งภายในแทรก จึงใช้ query ตรวจ metadata/จำนวนบัญชี/hash equality ยืนยันแทน และไม่ INSERT ซ้ำ. ยังไม่ได้เปิด production login/API; บัญชีพร้อมใน Database แต่ยังล็อกอินเว็บไซต์ไม่ได้จนกว่าจะเชื่อม backend.

### เตรียม Database สำหรับ Admin บน Chaiyo (2026-11-06, D54)

- [x] เจ้าของอนุมัติให้สร้างตารางจริงใน `esithcom_website` ผ่าน phpMyAdmin หลังตรวจและอธิบายแบบแล้ว
- [x] สร้าง 10 ตาราง InnoDB / `utf8mb4_unicode_ci` พร้อม 15 foreign keys รองรับ MySQL `5.5.44-cll-lve`
- [x] แยก identity ผลงานกับ version และ draft/published pointers แบบ composite FK เพื่อกันอ้างฉบับของผลงานอื่น
- [x] เตรียมตารางบัญชี/hashed password/session/event และข้อมูล TH/EN, หมวดหมู่, scope/partners และ metadata รูปภาพ
- [x] ทดสอบ TH/EN รวมอักขระ 4-byte, แยกฉบับร่าง/เผยแพร่, คง published slug และเชื่อมรูปผ่าน transaction; `ROLLBACK` แล้วตรวจทั้ง 10 ตารางเป็น 0 rows
- [x] ตรวจจาก Hosting จริงครบ 10 ตาราง InnoDB/utf8mb4 และ 15 foreign keys; SQL ที่ใช้มี fingerprint ตรงกับ `database/001_admin_schema.sql` เมื่อ normalize comments/whitespace/identifier quotes
- [x] เก็บ schema, คำสั่งตรวจ และ smoke test ใน `database/`; ภาพหลักฐาน `screenshots/database/schema-created.jpg`
- [x] ตรวจ typecheck/lint/40 tests/build ผ่าน และ audit สะอาด 21 routes × 4 widths รวม gallery/management flows; tests ตั้ง TEMP/TMP ใน workspace และ audit รันนอก sandbox เพื่อให้ Chrome เข้าถึง localhost ได้
- [ ] เชื่อม production PHP API/login/upload/publish — การมี schema และบัญชีแรกตาม D55 ยังไม่ทำให้หน้า `/admin` ใช้งาน Database ได้

**D54 (2026-11-06):** เจ้าของขอออกแบบ Database ก่อนและให้รอคำสั่ง จากนั้นมอบหมายให้สร้างตารางจริงใน `esithcom_website` ที่สร้างพร้อม MySQL user `esi_webapp` แล้ว จึงสร้างเฉพาะ schema ตามแบบ ไม่แตะฐาน `esithcom_` เดิม ไม่สร้าง default password/account/session ไม่ย้ายผลงานและไม่ deploy API/UI. MySQL ที่บัญชีให้ใช้คือ 5.5.44; แนะนำให้ย้ายรุ่นที่ยังได้รับการสนับสนุนก่อนเปิด Admin จริง. phpMyAdmin เปลี่ยน context เป็น `information_schema` เมื่อรวม metadata query กับ DML จน insert ถูกปฏิเสธ; แยก metadata แบบ read-only ออกจาก smoke test แล้วตรวจผ่านและ rollback ครบ โดยไม่เพิ่ม GRANT ให้ user. Chrome extension ยังไม่อนุญาต file-URL access จึงวาง SQL ผ่าน editor และตรวจข้อความครบก่อนรันแทน Import; ไม่เปลี่ยนสิทธิ์ส่วนขยาย.

- [x] เพิ่มยอดผู้เข้าชมเว็บไซต์ใต้ Facebook ใน Footer ทั้ง TH/EN
- [x] จัดตัวนับเป็นช่องละหนึ่งหลัก เติมศูนย์ด้านหน้าให้ครบหกหลัก
- [x] แสดงหัวข้อกับตัวนับทันทีเป็น `000000` และแทนด้วยยอดจริงเมื่อ PHP ตอบกลับ
- [x] เจ้าของอนุมัติ PHP เฉพาะตัวนับสำหรับ Chaiyo ให้เก็บยอดสะสมลงไฟล์นอก web root นับคู่ IP และเบราว์เซอร์เดิมหนึ่งครั้งต่อวันตามเวลาไทย และกรองบอตที่รู้จัก
- [x] เจ้าของอัปโหลด Chaiyo build แล้ว ตรวจบน Plesk พบ `.esi-visitor-count/count.json` และ `count.lock` นอก `httpdocs`
- [x] เปลี่ยนการ์ดผู้เข้าชมใน `/admin` ให้อ่านยอดสะสมเดียวกับ Footer จาก Hosting ผ่าน GET ที่ไม่เพิ่มยอด เลิกนับการเปิดหน้าบน localhost และไม่ใช้ยอดเก่าในเครื่องแทนเมื่อเชื่อมต่อไม่ได้
- [ ] อัปโหลด PHP รุ่น GET และ build ล่าสุด แล้วตรวจการ์ดแอดมินกับยอดจาก Hosting จริง
- เจ้าของยืนยันให้แก้และตรวจใน Dev ก่อน (2026-11-05) และจะอัปโหลด Hosting เอง ยังไม่ได้บันทึกการเปลี่ยนแปลงบน Hosting
- [x] ตรวจรอบการ์ดผู้เข้าชม: typecheck/lint/40 tests/Chaiyo build ผ่าน, PHP GET ไม่สร้างหรือแก้ไฟล์และไม่เพิ่มยอด, POST ยังกันนับซ้ำและตรวจ origin/header, audit สะอาด 21 routes × 4 widths; เตรียม `ESI-Chaiyo-Hosting.zip` 240 ไฟล์ตรงกับ `dist` สำหรับเจ้าของอัปโหลดเอง

> **งาน local ล่าสุด (2026-11-04):** หน้า `/admin` บันทึกร่างลงดิสก์ อัปโหลดรูปเป็นไฟล์ และเผยแพร่ไปหน้า `/projects` บน localhost ได้ ข้อมูลที่เผยแพร่รวมใน static build

- [x] เพิ่ม API ใน Vite สำหรับ localhost และนำเข้าร่างเดิมจาก browser เมื่อเปิดหน้าแอดมิน
- [x] เพิ่มปุ่มเผยแพร่และยกเลิกเผยแพร่ เก็บฉบับร่างแยกจากฉบับที่แสดงบนหน้าเว็บ
- [x] เผยแพร่ผลงานที่ติดป้าย `[ตัวอย่าง]` บน localhost เพื่อให้เจ้าของเปิดดูหน้าจริง
- [x] เอาช่องผู้เกี่ยวข้องในโครงการ EN/TH ออกจากฟอร์มแอดมินตามคำขอเจ้าของ โดยเก็บข้อมูลเดิมไว้
- [x] เพิ่มยอดเปิดหน้าสาธารณะสะสมบน localhost ในหน้าแอดมิน เก็บเฉพาะตัวเลขลงดิสก์
- [x] จัดรายการหน้าแอดมินเป็นกริดการ์ดแบบหน้า Projects แสดง 12 การ์ดต่อหน้า พร้อมค้นหาและเลือกเพื่อเปิดฟอร์มแก้ไข
- [x] ใช้แถบแบ่งหน้าแบบเดียวกันในหน้า Projects และหน้าแอดมิน โดยแสดงช่วงผลงานทางซ้ายและปุ่มเปลี่ยนหน้าทางขวา
- [x] แยกหน้ารายการแอดมินออกจากหน้าแก้ไขแต่ละผลงาน และเก็บคำค้นกับเลขหน้าเมื่อกลับไปรายการ

### งานหน้าแอดมิน (2026-11-03)

- [x] หน้า `/admin` แยกจาก layout สาธารณะ ไม่มี Header/Footer/CTA ของหน้า marketing
- [x] อ่าน 22 ผลงานต้นฉบับและแก้ไขร่างแยกใน localStorage โดยไม่เปลี่ยนข้อมูลหน้าเว็บสาธารณะ
- [x] ฟอร์ม TH/EN พร้อมหมวดหมู่ อุตสาหกรรม ปี ภาพปก ขอบเขตงาน ผู้เกี่ยวข้อง gallery และ source
- [x] ตรวจ required fields/slug ซ้ำ/ข้อมูลร่างเสียหาย และแจ้งเมื่อ storage บันทึกไม่สำเร็จ
- [x] เพิ่ม/นำออกจากร่าง พร้อมยืนยันก่อนนำออกและก่อนละทิ้งการแก้ไข; export JSON เฉพาะข้อมูลที่บันทึกแล้ว
- [x] เปลี่ยน dropdown Cover image เป็นปุ่มอัปโหลดรูปภาพจากเครื่องตามเจ้าของ (2026-11-03, D49): JPG/PNG/WebP ไม่เกิน 10 MB, preview ทันที, ย่อไม่เกิน 1600px และเก็บรูปกับร่าง/export JSON; ข้อมูลร่างเดิมอ่านได้ตามปกติ
- [x] ตรวจรอบอัปโหลด: typecheck/lint/build ผ่าน, tests 27 ผ่าน, audit สะอาด 19 routes × 4 widths; เลือกไฟล์ WebP จริงผ่าน file chooser, preview โหลดได้, บันทึก/reload แล้วยังเป็น inline image 1200×800, ลบผลงานทดสอบคืนเหลือ 22 ผลงานเดิม; screenshot `screenshots/admin-image-upload.png`
- [x] สร้างร่างผลงานตัวอย่างตามคำขอเจ้าของ (D50) พร้อม TH/EN, ผู้เกี่ยวข้องและแกลเลอรี 2 รูป; เพิ่มปุ่มกรอกตัวอย่างและบันทึกพร้อมเปิดหน้า `/admin/preview/:id` ที่ใช้ template หน้ารายละเอียดจริง มีป้ายร่าง/noindex และไม่เพิ่มในรายการผลงานสาธารณะ; ปรับ helper ของขอบเขตงาน/ผู้เกี่ยวข้อง/gallery/source ให้ตรงหน้าที่
- [x] ตรวจรอบ preview: typecheck/lint/build ผ่าน, tests 28 ผ่าน, audit สะอาด 20 routes × 4 widths (รวม preview ที่ไม่มีร่าง); ทดสอบสร้างร่างตัวอย่าง id 23 บน browser ของผู้ใช้ เปิด preview เห็นผู้เกี่ยวข้องและ gallery โหลดครบ 2 รูป; screenshots `screenshots/admin-sample-parties.png` และ `screenshots/admin-sample-gallery.png`
- [x] แก้ความสับสน “บันทึกแล้วไม่เห็นใน /projects” (D51): บันทึกแล้วเปิดโหมดรายการร่างใน browser เดียวกันอัตโนมัติ, ปุ่มดูรายการร่าง, banner/noindex, filters/counts/pagination อ่านร่างและการ์ดเปิด draft detail ได้; ฟัง storage event ให้อีกแท็บอัปเดต และสลับกลับข้อมูลเผยแพร่ได้โดยไม่ลบร่าง · typecheck/lint/28 tests/build ผ่าน, audit สะอาด 21 routes × 4 widths; ทดสอบ Chrome จาก 22 → 23 รายการจริงหลังบันทึก, exit preview 22 และกลับเข้า preview 23
- [x] ลดความยุ่งยากของแกลเลอรี (D52): เอาช่อง Path รูปออก ใช้ปุ่ม “เพิ่มรูปเพิ่มเติม” เลือกหลายรูปจากเครื่อง พร้อม thumbnails และลบทีละรูป; ไม่ใส่รูปก็ซ่อน gallery; อ่านรูปเดิมและรูปอัปโหลดในร่างร่วมกันได้ · typecheck/lint/build ผ่าน, tests 30 ผ่าน, audit สะอาด 21 routes × 4 widths พร้อม flow invalid file → multi-upload → save/reload → remove → detail preview → empty gallery; ภาพ `screenshots/admin-gallery-upload.png`
- [x] เอาช่อง URL แหล่งข้อมูลอ้างอิงและคำอธิบายใต้ช่องออกจากฟอร์มแอดมินตามภาพเจ้าของ (D53) · typecheck/lint/30 tests/build ผ่าน, audit สะอาด 21 routes × 4 widths และ gallery flow ผ่าน
- [x] เปลี่ยนชื่อปุ่ม “บันทึกและดูหน้าผลงาน” เป็น “บันทึกและดูตัวอย่าง” / “Save & preview” ตามเจ้าของ เพื่อให้ชัดว่าเป็น preview และอัปเดตชื่อใน audit กับ README ให้ตรงกัน · typecheck/lint/30 tests/build ผ่าน, audit รอบตรวจซ้ำสะอาด 21 routes × 4 widths และ gallery flow ผ่าน (รอบแรกพบ contrast บน Solutions ที่ไม่ได้แก้ในงานนี้)
- [x] เปลี่ยนปุ่ม “บันทึกร่างบนเครื่อง” เป็น “บันทึกร่าง” / “Save draft” ตามภาพเจ้าของ และแสดง popup “บันทึกร่างสำเร็จ” หลังบันทึกสำเร็จ พร้อมปุ่มตกลง/Escape และคืน focus ให้ปุ่มเดิม; ปุ่มบันทึกและดูตัวอย่างยังเปิด preview โดยตรง · typecheck/lint/30 tests/build ผ่าน, audit สะอาด 21 routes × 4 widths รวมทดสอบ popup/axe/OK/Escape/focus และ gallery flow; ภาพ `screenshots/admin-save-popup.png`
- [ ] เชื่อม backend, login/สิทธิ์, MySQL, upload ขึ้น server และการ publish — ยังไม่รวมในหน้า editor รอบนี้
- [x] ตรวจ typecheck/lint/build ผ่าน, tests 25 ผ่าน (ตั้ง TEMP/TMP ใน node_modules/.cache เพื่อหลบ Windows sandbox temp issue), audit สะอาด 19 routes × 4 widths; ดู screenshots ที่ 1440/375px และทดสอบเพิ่ม/แก้ไข/ค้นหา/บันทึก/reload/นำรายการทดสอบออก/export JSON แล้ว (คืนรายการเป็น 22 ผลงานเดิม)

**D48 (2026-11-03):** เจ้าของสั่งให้สร้างหน้าแอดมินและซ่อนลิงก์ แม้ scope เดิมเป็น static-only จึงเพิ่ม route `/admin` เป็น editor ร่างบนเครื่องก่อน ไม่มีการ deploy หรือแก้ Database บน hosting; hidden URL/noindex ไม่ใช่ authentication และแจ้งข้อจำกัดนี้ทั้งในหน้า editor และ README ส่วนเชื่อม backend ต้องทำต่อเพื่อให้บันทึกขึ้นเว็บจริงได้

**D49 (2026-11-03):** เจ้าของไม่ต้องการ dropdown Cover image ให้เป็นอัปโหลดรูปภาพจากเครื่อง จึงแทนด้วยปุ่ม Upload image/อัปโหลดรูปภาพ พร้อม thumbnail, ตรวจชนิด/ขนาดไฟล์, decode และ re-encode เป็น raster ก่อนรับเข้า editor; รูปเก็บเป็น data URL ในร่างบน browser รวมใน export JSON ยังไม่อัปโหลดขึ้น hosting จริง

**D50 (2026-11-03):** เจ้าของให้สร้างผลงานใหม่เพื่อดูการแสดงผลและวิธีกรอกผู้เกี่ยวข้อง/gallery/source จึงเพิ่มตัวอย่างที่ระบุชัดว่าเป็นข้อมูลทดสอบลงในร่าง browser เท่านั้น และเพิ่ม preview หน้ารายละเอียดจริงที่ `/admin/preview/:id` โดยอ่านจาก localStorage; source URL เป็นข้อมูลที่มาภายใน ไม่แสดงสาธารณะ; ผลงานจริงใน `src/data/projects.ts` คงเดิม

**D51 (2026-11-03):** เจ้าของยืนยันว่าขึ้นบันทึกสำเร็จแต่ไม่พบตัวอย่างใน `/projects` สาเหตุคือหน้าเดิมอ่าน static data และตัวอย่างครั้งก่อนอยู่ใน in-app browser คนละพื้นที่ร่างกับ Chrome จึงเพิ่ม local preview list บน `/projects` ที่เปิดอัตโนมัติเมื่อบันทึก หรือเข้า `?preview=drafts` พร้อมป้ายร่าง/noindex และปุ่มกลับข้อมูลเผยแพร่; ทดสอบเพิ่มตัวอย่าง id 23 ใน Chrome ชุดเดียวกับแท็บ Projects ของเจ้าของแล้ว ข้อมูลจริงและ production ยังไม่เปลี่ยน

**D52 (2026-11-03):** เจ้าของไม่เข้าใจช่อง Path รูปใน gallery และเห็นว่ายุ่งยาก จึงซ่อนรายละเอียดไฟล์ทั้งหมดจาก flow นี้ เปลี่ยนเป็นรูปเพิ่มเติมแบบไม่บังคับ เลือกหลายไฟล์ JPG/PNG/WebP จากเครื่องและลบรูปผ่าน thumbnail; สูงสุด 10 รูป ใช้การย่อและเก็บรูปกับร่างแบบเดียวกับภาพหลัก รับไฟล์ทั้งชุดก่อนเปลี่ยนรายการเพื่อไม่ให้รูปเดิมหายเมื่อเลือกไฟล์เสีย; ทดสอบ multi-upload ผ่าน audit context แยก เนื่องจาก Chrome extension ของ browser ผู้ใช้ไม่เปิด file-URL access และไม่มีการเปลี่ยนสิทธิ์ส่วนขยายนั้น

**D53 (2026-11-03):** เจ้าของให้ลบช่อง URL แหล่งข้อมูลอ้างอิงตามภาพ จึงถอด input, label และ helper text ออกจากหน้าแอดมินทั้ง TH/EN โดยเก็บข้อมูล provenance เดิมใน data และร่างไว้สำหรับการตรวจสอบที่มา

> **สถานะปัจจุบัน:** เจ้าของ deploy บน **Chaiyo Hosting** ที่ `https://esi-th.com/` แล้ว 🟡 — ตรวจไฟล์และ deep links บน Hosting จริงผ่าน, production audit สะอาด 18 routes × 4 widths, ทดลอง desktop/mobile navigation, filters, pagination, TH/EN และ Google Maps ผ่าน · เหลือแนะนำให้ตั้ง redirect จาก HTTP/www ไป HTTPS non-www, ESI ตรวจอนุมัติ copy/ภาพประกอบ และส่งรูปถ่ายจริงทดแทนเมื่อมี
> **อัปเดตล่าสุด:** 2026-10-22 — Live QA หลังเจ้าของอัปโหลดไฟล์ครบ: ตรวจ 232 ไฟล์ที่เปิดผ่าน HTTP ได้ตรงกับ production build ทุกไฟล์, 35 URLs ใน sitemap เปิดได้, Refresh deep link ผ่าน · ภาพและรายงานอยู่ใน `screenshots/live-qa/` (gitignored) · ทดสอบ Chromium; ยังไม่ได้ตรวจ Firefox/Safari จริงหรือรัน Lighthouse รอบเว็บจริง
> **ปรับเพิ่มเติม:** ลบบรรทัดหมายเหตุใต้ตัวเลขใน `TrustEvidence` ตามวงของเจ้าของ (2026-10-21)
> **งานปรับ local ล่าสุด:** 2026-10-27 — เปลี่ยนการดูภาพในหน้า Solutions ให้ขยายใน modal บนหน้าเดิม ครบทั้ง Overview/Gallery (D47) · เจ้าของอนุมัติ commit แล้ว โดยยังไม่ push/deploy
> **ส่งมอบไฟล์ deploy (2026-10-22):** เจ้าของเลือก Chaiyo Hosting และจะอัปโหลดเอง — build ล่าสุดและคัดลอกไฟล์ทั้งหมดจาก `dist/` ไปที่ `D:\DeployESI` แล้ว (233 ไฟล์, 8.86 MiB, รวม `.htaccess`, ตรวจ SHA-256 ตรงกันทุกไฟล์) · typecheck/lint/21 tests/build ผ่าน · production audit สะอาด 18 routes × 4 widths · ยังไม่ได้อัปโหลดหรือทดสอบบน Hosting จริง
> **คู่มือ agent:** `AGENTS.md` ที่ root — ทุกเครื่องมืออ่านไฟล์เดียวกัน (`CLAUDE.md` ชี้มาที่ไฟล์นี้) · skill `.claude/skills/esi-website/` โหลดอัตโนมัติใน Claude Code
> **Spec ต้นฉบับ:** `.claude/skills/esi-website/references/spec-source.md` · **Mockup:** `.claude/skills/esi-website/assets/homepage-mockup.png`

---

## 1. สรุปโครงการ

| หัวข้อ  | รายละเอียด                                                                                                          |
| ------- | ------------------------------------------------------------------------------------------------------------------- |
| โครงการ | เว็บไซต์องค์กรใหม่ของ Engineering System Integration Co., Ltd. (ESI) จ.ระยอง                                        |
| ประเภท  | Corporate / Industrial System Integration Website — ใช้เป็น Online Company Profile                                  |
| ขอบเขต  | **Frontend only** — ไม่มี Backend, Database, Login, CMS, Admin, Upload (spec §7)                                    |
| Stack   | React 19 + TypeScript · Vite · Tailwind CSS v4 · React Router DOM v7 · motion (Framer Motion) · Lucide React        |
| ข้อมูล  | Static data ใน `src/data/*.ts` — เพิ่ม Project/Service โดยแก้ไฟล์ data (spec §50–51)                                |
| ภาษา    | EN เป็นหลัก + สวิตช์ TH/EN — copy อังกฤษและไทยครบทั้ง site แล้ว รอ ESI ตรวจอนุมัติถ้อยคำขั้นสุดท้าย                 |
| หน้าตา  | **ยึดตาม mockup หน้า Home** ทุก section แล้วขยาย design language เดียวกันไปหน้าอื่น (รายละเอียดใน `design-spec.md`) |
| หน้า    | Home, About, Solutions (+7 detail ตาม Company Profile), Industries, Projects (+detail), Contact, 404                |
| Deploy  | `npm run build` → `dist/` ขึ้น Vercel / Netlify / Cloudflare Pages / Apache / Nginx ได้ทันที                        |

## 2. หลักการทำงานทุก Phase

1. เริ่มงานทุกครั้ง: อ่านสถานะในไฟล์นี้ → เปิด `design-spec.md` section ที่จะทำ **พร้อมรูป mockup crop** → เปิด `content.md` สำหรับข้อความ
2. ทำตามลำดับ Phase (พื้นฐาน → global components → Home → หน้าอื่น) เพราะทุกหน้าใช้ component ร่วมกัน
3. ข้อความ/ข้อมูลทั้งหมดอยู่ใน `src/data` — ห้าม hardcode ใน JSX
4. ทุก Phase ต้องผ่าน **เกณฑ์ผ่าน** ของตัวเองก่อนไป Phase ถัดไป (typecheck + build ผ่าน, ไม่มี console error, เทียบกับ mockup แล้ว)
5. ทำเสร็จให้ติ๊ก checkbox ในไฟล์นี้ และบันทึกการตัดสินใจใหม่ ๆ ในตารางข้อ 3

## 3. ประเด็นที่ตัดสินใจแล้ว / ต้องยืนยันกับ ESI

ค่าเริ่มต้นด้านล่างจะถูกใช้ทันทีถ้าไม่มีการแก้ — ยืนยันหรือเปลี่ยนได้ทุกเมื่อ

| #   | ประเด็น                                                                                                                                                                                                               | ค่าเริ่มต้นที่ใช้                                                                                                                                                                                                                                                                                                                                                                               | สถานะ                                    |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| D1  | **ข้อมูลติดต่อไม่ตรงกัน** — spec: 69/13 ถ.จันทอุดม ต.เชิงเนิน อ.เมือง ระยอง 21000 / 038-623-000 / info@esi-th.com — mockup footer: 55/9 ม.3 ต.ตาสิทธิ์ อ.ปลวกแดง 21140 / +66 (0) 38 683 615-8 / info@esi.co.th        | ใช้ตาราง Contact ใน spec (§34) — **ยืนยันแล้วจากเว็บเดิม esi-th.com** (ที่อยู่/โทร/แฟกซ์ 038-623-001/อีเมล/ชื่อไทย/เลขผู้เสียภาษี 0215560000858 ตรงกัน)                                                                                                                                                                                                                                         | ✅ ยืนยันแล้ว (2026-09-22)               |
| D2  | Footer ใน mockup มี Certifications (ISO 9001 / ISO 27001) แต่ spec ไม่กล่าวถึง                                                                                                                                        | ไม่ใส่จนกว่าจะได้ไฟล์ใบรับรองจริง (ห้ามใส่ badge ปลอม) — คอลัมน์ 4 ของ footer ใช้ Solutions links ตาม spec                                                                                                                                                                                                                                                                                      | ⏳ รอ ESI                                |
| D3  | Footer ใน mockup มี Blog / Careers                                                                                                                                                                                    | ไม่ทำ — ไม่อยู่ใน sitemap (spec §8)                                                                                                                                                                                                                                                                                                                                                             | ✅ ตัดสินใจแล้ว                          |
| D4  | หน้า Home ใน spec มี section "Why ESI" แต่ mockup ไม่มี                                                                                                                                                               | ทำตาม spec (ใส่ระหว่าง Featured Projects กับ Process) ออกแบบเป็น dark section ให้เข้ากับ mockup                                                                                                                                                                                                                                                                                                 | ✅ ตัดสินใจแล้ว                          |
| D5  | TH/EN switch มีใน header แต่ spec ไม่มี copy ภาษาไทย                                                                                                                                                                  | สร้างระบบ i18n จริง (ไม่ใช้ library) — UI strings และเนื้อหาทุกหน้ามี TH/EN ครบ; Section title คงเป็นภาษาอังกฤษตาม visual identity; ภาษาไทยเรียบเรียงให้เป็นภาษาธุรกิจ ไม่แปลตรงตัว                                                                                                                                                                                                             | ✅ copy ครบ · ⏳ รอ ESI อนุมัติ          |
| D6  | รูปภาพ (hero, about, industries ×5, projects, page heroes) — mockup ใช้ภาพ AI                                                                                                                                         | ใส่ภาพใหม่ครบทุกช่อง: Hero 1, About 1, Industries 5 และภาพประกอบโครงการ 13 รายการที่เดิมหาย/เล็ก/มีความเสี่ยงด้านลิขสิทธิ์; เหลือรูปโครงการเดิมของ ESI 9 รายการ · ภาพโครงการที่สร้างใหม่ติดป้าย “ภาพประกอบ / Illustrative image” ทั้ง card และ detail และไม่อ้างว่าเป็นภาพหน้างานจริง                                                                                                           | ✅ ครบสำหรับเปิดใช้ · ⏳ รอรูป ESI แทน   |
| D7  | โลโก้ต้นฉบับเป็น PNG พื้นขาว                                                                                                                                                                                          | ทำเวอร์ชันพื้นโปร่งใส (น้ำเงิน/ขาว) ไว้ใน skill assets แล้ว — ขอไฟล์ SVG/AI ต้นฉบับถ้ามี                                                                                                                                                                                                                                                                                                        | ⏳ ขอไฟล์ vector                         |
| D8  | Project มีชื่อแค่ 3 โครงการ (spec ตัวอย่างใช้ `id: 15`)                                                                                                                                                               | **ใส่ 22 โครงการจริง** จากหน้า Site Reference ของเว็บเดิม (2017–2024) ใน `src/data/projects.ts` — ชื่อปรับเป็นรูปแบบ "ลูกค้า – ระบบ", scope ตามข้อความเดิม, สถานที่บางส่วนอนุมาน (`// to confirm`); ลูกค้าที่ไม่ใช่อุตสาหกรรม (รีสอร์ต/สำนักงาน/หน่วยงานรัฐ) จัดในหมวด Industrial Infrastructure                                                                                                | ✅ ได้ข้อมูลแล้ว — รอ ESI ตรวจรายละเอียด |
| D9  | Social media (LinkedIn, Facebook, YouTube) ไม่มี URL                                                                                                                                                                  | Facebook: facebook.com/engineeringsystemintegration (จากเว็บเดิม) · LinkedIn/YouTube ยังไม่มี → ไอคอนซ่อนอัตโนมัติ                                                                                                                                                                                                                                                                              | ✅ บางส่วน (2026-09-22)                  |
| D10 | Domain / hosting                                                                                                                                                                                                      | Domain จริงคือ **esi-th.com** (เว็บเดิมเป็น WordPress) → `siteUrl = https://esi-th.com`; เจ้าของ deploy บน Chaiyo Hosting แล้ว และตรวจ live QA/deep links ผ่าน (2026-10-22)                                                                                                                                                                                                                     | ✅ Chaiyo Hosting · deploy แล้ว          |
| D11 | Font ไม่ระบุใน spec                                                                                                                                                                                                   | Display: **Kanit** (bold italic uppercase — รองรับไทย, เอียงตามโลโก้) · Body: **Inter + Noto Sans Thai**                                                                                                                                                                                                                                                                                        | ✅ เสนอใช้ (เปลี่ยนได้)                  |
| D12 | Contact form                                                                                                                                                                                                          | ไม่ทำฟอร์ม — ใช้ปุ่ม `mailto:` + `tel:` ตาม spec §35 แนะนำ (ถ้าต้องการฟอร์มจริงค่อยเพิ่ม EmailJS/Formspree ภายหลัง)                                                                                                                                                                                                                                                                             | ✅ ตัดสินใจแล้ว                          |
| D13 | Google Maps                                                                                                                                                                                                           | ใช้ iframe embed จากที่อยู่ ไม่ต้องใช้ API key                                                                                                                                                                                                                                                                                                                                                  | ✅ ตัดสินใจแล้ว                          |
| D14 | Header บน Hero                                                                                                                                                                                                        | ใช้พื้นขาวตาม mockup (spec อนุญาตโปร่งใสได้ แต่ mockup เป็นสีขาว) เมื่อ scroll เพิ่ม shadow + blur                                                                                                                                                                                                                                                                                              | ✅ ตัดสินใจแล้ว                          |
| D15 | Library ที่ spec ระบุเป็น optional (Swiper, React Helmet Async)                                                                                                                                                       | ไม่ใช้ — ใช้ CSS scroll-snap และ React 19 native `<title>/<meta>` แทน (ลด dependency)                                                                                                                                                                                                                                                                                                           | ✅ ตัดสินใจแล้ว                          |
| D16 | Linter — template create-vite 9 เปลี่ยนมาใช้ oxlint แทน ESLint                                                                                                                                                        | ใช้ oxlint ตาม template (`npm run lint`) + Prettier (+ tailwind plugin) สำหรับ format                                                                                                                                                                                                                                                                                                           | ✅ ตัดสินใจแล้ว (2026-09-22)             |
| D17 | การจัดการ 404 สำหรับ slug/URL ที่ไม่มี                                                                                                                                                                                | ใช้ route `loader` โยน `Response 404` → root `errorElement` แสดง `NotFoundPage` ใน layout ปกติ (มี header/footer, ไม่มี CTA band)                                                                                                                                                                                                                                                               | ✅ ตัดสินใจแล้ว (2026-09-22)             |
| D18 | Favicon / tab icon                                                                                                                                                                                                    | **ใช้ไฟล์ที่ลูกค้าให้** (`esi-logo-tab.png` — สี่เหลี่ยมมุมมนพื้นขาว + wordmark) ทำมุมโปร่งใสแล้วสร้าง `favicon-32.png`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` (ต้นฉบับใน skill assets) — แทน E monogram ที่ทำไว้ก่อน                                                                                                                                                          | ✅ ตัดสินใจแล้ว (2026-09-22)             |
| D19 | ลิงก์ "Contact" ในเมนู header ซ้ำกับปุ่ม "Contact ESI" ที่อยู่ติดกัน                                                                                                                                                  | **เอาออกจาก header/เมนูมือถือ** (ใช้ `headerNav`) — ปุ่ม Contact ESI เป็นทางเข้าหน้า Contact; footer Quick Links ยังมี Contact ตามเดิม (mockup/spec มีทั้งคู่ แต่ลูกค้าตัดสินใจตัด)                                                                                                                                                                                                             | ✅ ตัดสินใจแล้ว (2026-09-22)             |
| D20 | Google Maps embed                                                                                                                                                                                                     | **ใช้ embed URL ทางการที่ลูกค้าส่งมา** (Share → Embed a map) ซึ่งมี place ID ของ Google Business ของ ESI → หมุดขึ้นชื่อบริษัทจริง, มุมมองดาวเทียม (`5e1`) · เก็บพิกัด 12.68721, 101.2745016 ไว้ใน data สำหรับ schema ภายหลัง + ลิงก์ "Open in Google Maps"                                                                                                                                      | ✅ ตัดสินใจแล้ว (2026-09-29)             |
| D21 | Header ตอน scroll — spec ระบุ white + backdrop blur                                                                                                                                                                   | **ขาวทึบทั้งสองสถานะ** (ลูกค้าเห็นว่าแบบโปร่ง 90% + blur ดูเป็นสีเทาบน hero และทำให้ panel โลโก้ดูเป็นกรอบ) คงเงาตอน scroll                                                                                                                                                                                                                                                                     | ✅ ตัดสินใจแล้ว (2026-09-22)             |
| D22 | รูปในเว็บเดิมบางรูปเป็นของบุคคลที่สาม (hotlink จาก henkel.co.th, kaohoon.com, LinkedIn, Google, ggcplc.com ฯลฯ)                                                                                                       | ไม่พึ่ง hotlink ในงาน final — โครงการที่รูปหาย/เล็ก/มีความเสี่ยงใช้ภาพประกอบใหม่และระบุว่าเป็นภาพประกอบอย่างชัดเจน; คงรูปเดิมเฉพาะไฟล์ที่อยู่ในชุดสื่อของ ESI และเหมาะกับการแสดงผล                                                                                                                                                                                                              | ✅ ปรับแล้ว (2026-09-30)                 |
| D23 | **เว็บเดิม esi-th.com มีสคริปต์แปลกปลอมฝังอยู่** — ทุกโพสต์ (22/22) มี obfuscated JavaScript ที่เปิดลิงก์ `ushort.observer` (รูปแบบมัลแวร์ WordPress)                                                                 | ดึงมาเฉพาะข้อความ/รูป โดยตัด `<script>` ทิ้งทั้งหมด — เว็บใหม่ไม่มีโค้ดนี้ · **แจ้ง ESI ให้ตรวจ/ล้างเว็บเดิมและเปลี่ยนรหัสผ่าน WordPress**                                                                                                                                                                                                                                                      | ⚠️ แจ้งลูกค้าแล้ว (2026-09-29)           |
| D24 | **Google Business ของ ESI แสดงที่อยู่ผิด** — การ์ดบนแผนที่ขึ้น "69/13 ถนนสุขุมวิท นครระยอง 45 ตำบลท่าประดู่" แต่ที่อยู่จริงคือ "69/13 ถนนจันทอุดม ตำบลเชิงเนิน อำเภอเมืองระยอง ระยอง 21000" (ลูกค้ายืนยัน 2026-09-29) | **เว็บใหม่ถูกต้องแล้ว** ใช้ถนนจันทอุดมทุกจุด (footer, Contact, SEO) · หมุดบนแผนที่ปักถูกตำแหน่ง — **ESI ต้องแก้ที่อยู่ในหน้า Google Business เอง** (Google Maps → จัดการโปรไฟล์ธุรกิจ → แก้ไขที่อยู่) เพื่อให้การ์ดบนแผนที่ตรงกับเว็บ                                                                                                                                                           | ✅ ยืนยันแล้ว · ⏳ รอ ESI แก้ฝั่ง Google |
| D25 | รูปที่เว็บเดิมฝังลิงก์จากเว็บบริษัทอื่น (Henkel, kaohoon, Google Maps ฯลฯ)                                                                                                                                            | ลูกค้าเคยอนุญาตให้ใช้ (2026-09-29) แต่รอบ Final visual QA เปลี่ยนรูปที่เล็กหรือมีความเสี่ยงส่วนใหญ่เป็นภาพประกอบใหม่แล้ว; รูปจากบุคคลที่สามไม่ควรถูกมองว่าเป็นหลักฐานหน้างาน และควรแทนด้วยภาพที่ ESI เป็นเจ้าของเมื่อได้รับไฟล์                                                                                                                                                                 | ✅ ลดความเสี่ยงแล้ว                      |
| D26 | หน้า Projects แสดง 22 การ์ดรวดเดียว + บรรทัด "22 / 22 projects shown"                                                                                                                                                 | **ลบบรรทัดนับออก ใส่ pagination แทน (ลูกค้าเลือกแบบ B-1 วันที่ 2026-09-30)** — 9 การ์ด/หน้า (3 แถวเต็มพอดี) · แถบล่างกริด: ซ้าย "Showing 1–9 of 22 projects" ขวาเป็นปุ่มหน้า · **ปุ่มเป็นวงกลม** ซึ่งเป็นข้อยกเว้นจาก design-spec §1 ที่ใช้มุม 4px ทั้งเว็บ (ลูกค้าสั่ง — ตั้งใจให้เด่น) · หน้าอยู่ใน URL `?page=2` กด back ได้ · เปลี่ยนตัวกรอง = กลับหน้า 1 · เหลือหน้าเดียวจะซ่อนปุ่มทั้งแถบ | ✅ ลูกค้าเลือกแล้ว (2026-09-30)          |
| D27 | ภาพที่สร้างใหม่สำหรับ Project case study อาจถูกเข้าใจผิดว่าเป็นภาพหน้างานจริง                                                                                                                                         | เพิ่ม field `imageKind: 'illustration'` ใน data และแสดงป้าย “ภาพประกอบ / Illustrative image” บนการ์ดและหน้ารายละเอียด พร้อมข้อความอธิบายว่าเป็นภาพที่สร้างเพื่อสื่อประเภทงาน ไม่ใช่ภาพจากไซต์ลูกค้า                                                                                                                                                                                             | ✅ ตัดสินใจแล้ว (2026-09-30)             |
| D28 | Trust evidence ต้องมีน้ำหนักแต่ห้ามสร้างตัวเลข/ใบรับรองที่ ESI ยังไม่ยืนยัน                                                                                                                                           | แสดงเฉพาะหลักฐานที่คำนวณย้อนกลับได้จากข้อมูลจริงใน repo: 22 project references, 6 solution areas, 5 industry groups และช่วงผลงานที่เผยแพร่ 2017–2024; ไม่ใส่ ISO, จำนวนลูกค้า, uptime หรือจำนวนปีประสบการณ์ที่ไม่มีเอกสารรองรับ                                                                                                                                                                 | ✅ ตัดสินใจแล้ว (2026-09-30)             |

### ข้อมูลที่ต้องขอจาก ESI (content needed)

**D29 (2026-10-09):** เจ้าของให้ยึด `ESi Profile Company_R7 copy.pptx` สไลด์ 5–11 เป็นข้อมูล Solutions: PA/GA, LAN/WAN, PABX/Telephone, CCTV, Access Control, Radio และ Video Wall รวม 7 กลุ่ม; ถอด Cybersecurity/Maintenance จากหน้า Solution แต่เก็บประวัติผลงานเดิมไว้ ใช้รูปต้นฉบับ 35 ภาพและโลโก้ 51 แบรนด์จากสไลด์ ไม่เพิ่ม dealer/certification claims หน้า Video Wall ไม่มี Brand Partners เพราะสไลด์ไม่ระบุ · รายละเอียดที่ `docs/company-profile-solutions.md`

**D30 (2026-10-09):** เจ้าของให้เปลี่ยนภาพ Hero หน้าแรกเป็นแท่นขุดเจาะจากไฟล์ `maros_1680x645.jpg` ที่ส่งมา ใช้ภาพต้นฉบับ 1680×645 เก็บที่ `/images/hero/maros-offshore.jpg` คง navy gradient/ข้อความ/CTA เดิม และไม่เปลี่ยนภาพพื้นหลังหน้าอื่น ภาพนี้ใช้สื่อบริบทอุตสาหกรรม ไม่อ้างว่าเป็นโครงการของ ESI

> ✅ ตรวจ Hero ใหม่ TH/EN ที่ 375/768/1024/1440 แล้ว ภาพโหลดครบและข้อความอ่านชัด · typecheck/lint/20 tests/build ผ่าน · audit สะอาด 18 routes × 4 ความกว้าง (axe WCAG 2 A/AA 0 violations) · ยังไม่ได้ commit/deploy การเปลี่ยนแปลงนี้

> ปรับตำแหน่งตามเจ้าของเพิ่มเติม: Desktop ตั้งแต่ 1024px เลื่อนชั้นภาพไปขวา 12% พร้อม mask ไล่ขอบซ้ายให้กลืนกับพื้น navy; Tablet/Mobile คงตำแหน่งเดิม ตรวจภาพจริง TH/EN เพิ่มที่ 1900px ด้วย

**D31 (2026-10-09):** เจ้าของให้เปลี่ยนภาพอุตสาหกรรม 5 ช่องเป็นภาพถ่ายจริงจากตะวันตกที่ได้รับอนุญาต ใช้ภาพทะเลเหนือ, BASF Ludwigshafen, Rostock power station, BMW Leipzig และ Rotterdam Container Terminal ภายใต้ CC BY/CC BY-SA พร้อมเครดิต/แหล่งที่มา/license ใน Home, About และ Industries; asset WebP เก็บในเว็บ ไม่ hotlink และไม่สื่อว่าเป็นภาพหน้างาน ESI · รายการสิทธิ์ที่ `public/images/industries/LICENSES.md`

> ✅ ตรวจภาพ/เครดิต TH/EN ใน Home และ Industries ที่ 375/768/1024/1440 ผ่าน รวม mobile horizontal scroll และ disclosure เครดิต · typecheck/lint/21 tests/build ผ่าน · audit สะอาด 18 routes × 4 ความกว้าง · ยังไม่ได้ commit/deploy รอบนี้

**D32 (2026-10-09):** เจ้าของให้ลบเครดิตและหมายเหตุการปรับภาพที่แสดงใต้รูปแต่ละใบในหน้า Industries เพราะรบกวน layout; คง disclosure “Photo credits & licenses” แบบพับได้ท้ายหน้าและรายการสิทธิ์ใน `public/images/industries/LICENSES.md` ไว้

> ✅ ตรวจหน้า Industries ที่ 1440px และ 375px แล้ว layout เรียบร้อย · typecheck/lint/21 tests/build ผ่าน · audit สะอาด 18 routes × 4 ความกว้าง

**D33 (2026-10-21):** เจ้าของให้ลดช่องว่างตลอดทั้งหน้ารายละเอียด Solutions ทั้ง 7 หน้า ตามภาพที่ชี้ช่องว่างระหว่าง Overview → สิ่งที่เราส่งมอบ → ระบบและอุปกรณ์ จึงใช้ section padding 24px บนมือถือ / 32px ตั้งแต่ `md` แทนค่าเดิม 56/80px พร้อมหัวข้อแบบ compact และ Overview ห่างย่อหน้า 16px; เป็นข้อยกเว้นจากระยะ section มาตรฐานของเว็บ ตามรายละเอียดใน design-spec §5

> ✅ typecheck/lint/21 tests/build ผ่าน · audit สะอาด 18 routes × 4 widths · วัดทุก section ของทั้ง 7 หน้าใน TH/EN ที่ 1440/375px ไม่มี overflow หรือภาพเสีย · ตรวจ screenshot ทั้งหน้าของ PA/GA, Industrial Network และ Video Wall · ยังไม่ได้ commit/push/deploy รอบนี้

**D34 (2026-10-21):** เจ้าของส่งภาพเพิ่มเติมให้เพิ่มระยะเฉพาะช่วง Hero → Overview, ก่อนหัวข้อ Brand Partners, หลังรายการ Industries Served และรอบปุ่มโซลูชันก่อนหน้า/ถัดไป จึงปรับ top ของ Overview เป็น 40/56px, top ของแบรนด์ 40/48px, bottom ของอุตสาหกรรม 40/48px และ navigation padding 32/40px (mobile/desktop) ทั้ง 7 หน้า; ระยะส่วนเนื้อหาภายในยังยึด D33

> ✅ typecheck/lint/21 tests/build/Prettier ผ่าน · audit สะอาด 18 routes × 4 widths · ตรวจ spacing ทั้ง 7 หน้า TH/EN ที่ 1440/375px และภาพเต็มของ PA/GA, Industrial Network, Video Wall · ไม่มี overflow หรือภาพเสีย · ยังไม่ได้ commit/push/deploy

**D35 (2026-10-21):** เจ้าของให้ใช้ `ESI logo.png` (1254×1254) แทนภาพใน Company Introduction ของ `/about` เท่านั้น เก็บต้นฉบับที่ `/images/about/esi-logo.png` แสดงเต็มภาพด้วย `object-contain` และไม่ใช้ slanted mask กับโลโก้; Home ยังคงใช้ภาพวิศวกรเดิมจาก `aboutImage` ใน `home.ts`

> เจ้าของปรับเพิ่มเติม: ใส่กรอบ `esi-border` 1px มุม 4px พื้นขาวและเงา `shadow-card` รอบโลโก้ใน Company Introduction

> ✅ typecheck/lint/21 tests/build ผ่าน · audit สะอาด 18 routes × 4 widths · ตรวจภาพ About TH/EN ที่ 1440/375px พร้อมยืนยันว่า Home Hero และ About photo ยังใช้ไฟล์เดิม · ยังไม่ได้ commit/push/deploy

**D36 (2026-10-21):** เจ้าของให้ปรับแผงโลโก้ About ให้สวยงามขึ้น: ใช้กรอบ `esi-light` แบบ inset 12/16px, เส้น `esi-border`, มุม 4px, เงามาตรฐาน และแถบสีน้ำเงินมุมบน; พื้นที่โลโก้สัดส่วน 5:2 ใช้ `object-cover` ตัดเฉพาะพื้นที่ว่างบน/ล่างของต้นฉบับโดยเห็นตัวโลโก้ครบ เพิ่มชื่อบริษัทและ tagline TH/EN จาก `company.ts` ในแถบล่าง และใช้หัวข้อ Introduction แบบ compact · คงไฟล์รูปต้นฉบับและภาพหน้าแรก

> ✅ typecheck/lint/21 tests/build/Prettier ผ่าน · audit สะอาด 18 routes × 4 widths · ตรวจ screenshot TH/EN ที่ 375/768/1024/1440px ทั้งโลโก้และข้อความ ไม่ล้นจอ · Home Hero และ About photo ใช้ไฟล์เดิม · ยังไม่ได้ commit/push/deploy

**D37 (2026-10-21):** เจ้าของต้องการให้แผงโชว์เฉพาะโลโก้และให้เด่นขึ้น: ลบแถบชื่อบริษัท/tagline และกรอบ inset ของ D36 เหลือกรอบชั้นเดียว พื้นขาว เงามาตรฐานและขอบบน `esi-blue` 3px; คงหน้าต่าง 5:2 ให้โลโก้ใหญ่เต็มความกว้างโดยไม่ตัดตัวอักษร ไม่มีข้อความในแผงโลโก้

> ✅ typecheck/lint/21 tests/build ผ่าน · audit สะอาด 18 routes × 4 widths · ตรวจภาพ TH/EN ที่ 375/768/1024/1440px โลโก้ครบ ไม่ล้นจอ และภาพหน้าแรกยังใช้ไฟล์เดิม

**D38 (2026-10-21):** เจ้าของให้ใช้ภาพพื้นหลังจริงจากตะวันตกที่อนุญาตใช้ได้ เฉพาะ Hero หน้า Solutions, Industries และ Projects ตามภาพที่ส่งมา: ใช้ภาพที่โฮสต์ใน repo และตรวจ license จาก Wikimedia Commons ซ้ำแล้ว — BMW Leipzig (เยอรมนี, CC BY-SA 2.0 DE), BASF Ludwigshafen (เยอรมนี, CC BY 3.0), Rotterdam Container Terminal (เนเธอร์แลนด์, CC BY-SA 3.0) ตามลำดับ; metadata อ้างจาก `industryPhotos.ts` ผ่าน `pageHeroes`, เพิ่มเครดิตแบบพับเก็บท้าย Solutions/Projects และใช้เครดิตรวมเดิมของ Industries · คง overlay/ตัวอักษร/ภาพ Home และภาพ detail เดิม · ไม่อ้างว่าเป็นภาพหน้างานหรือการรับรอง ESI · รายละเอียดใน `public/images/industries/LICENSES.md`

> ✅ typecheck/lint/21 tests/build/Prettier ผ่าน · audit สะอาด 18 routes × 4 widths · ตรวจ screenshot และเปิดเครดิตทั้ง 3 หน้าใน TH/EN ที่ 375/768/1024/1440px ครบ ภาพโหลดได้ ไม่มี overflow และลิงก์ license ครบ · Home Hero ใช้ภาพเดิม · ยังไม่ได้ commit/push/deploy

**D39 (2026-10-21):** เจ้าของให้ Brand Partners แสดงเฉพาะรูปโลโก้ ไม่เป็นตารางและไม่มีชื่อแบรนด์ใต้ภาพ จึงเปลี่ยน shared component เป็นแถวโลโก้แบบ flex-wrap บนพื้นขาว ไม่มีกรอบ/เส้นแบ่งช่อง; จัด 2/3/6 โลโก้ต่อแถวตามขนาดจอ เว้นระยะโปร่ง คงสีต้นฉบับและจำนวน/ลำดับตาม data; ชื่อแบรนด์เก็บเฉพาะ alt text เพื่อ accessibility · มีผลกับ Home, Solutions และ solution details ที่มีแบรนด์

> ปรับ copy ตามวงของเจ้าของเพิ่มเติม: “แบรนด์อุปกรณ์และซอฟต์แวร์สำหรับงานระบบสื่อสารและความปลอดภัย” / “Equipment and software brands for communication and security systems.” ตรวจข้อความจาก Company Profile สไลด์ 3, 5–10 แล้ว และใช้ข้อความกลางผ่าน i18n ทุกหน้าที่แสดง Brand Partners

> เจ้าของเปลี่ยนหัวข้อภาษาไทยเป็น “แบรนด์พาร์ทเนอร์” (2026-10-21) ผ่าน i18n กลาง; ภาษาอังกฤษคงเป็น “Brand Partners”

> ✅ typecheck/lint/21 tests/build ผ่าน · audit สะอาด 18 routes × 4 widths · ตรวจภาพ Home 12 โลโก้, Solutions 51 โลโก้ และ PA/GA 6 โลโก้ที่ 375/768/1024/1440px ครบ ไม่มีชื่อใต้ภาพ/เส้นตาราง/overflow และ alt text ครบ · ไม่ deploy

**D40 (2026-10-21):** เจ้าของให้ลบส่วน “เครดิตภาพและสิทธิ์การใช้งาน” ออกจากทุกหน้า และยืนยันให้ใช้ภาพเดิมทั้งหมด จึงลบ shared credit components, จุดเรียกใช้ใน Home/About/Industries/Solutions/Projects และข้อความ i18n ที่ไม่ได้ใช้; คงภาพ ไฟล์ metadata และรายการแหล่งที่มา/สิทธิ์ใน `public/images/industries/LICENSES.md` โดยไม่เพิ่มข้อความเครดิตตำแหน่งใหม่บนหน้าเว็บ · แทนที่ข้อกำหนด disclosure ใน D31/D32/D38

> ✅ typecheck/lint/21 tests/build ผ่าน · audit สะอาด 18 routes × 4 widths · ตรวจ browser ทั้ง TH/EN ครบ 5 หน้าที่เคยแสดง disclosure ไม่พบข้อความเครดิต · ไม่มีการเปลี่ยนไฟล์ภาพในงาน D40 · ไม่ deploy

**D41 (2026-10-21):** เจ้าของให้เปลี่ยนพื้นหลัง Hero หน้า `/projects` เป็นภาพโรงงานยามเย็นที่แนบมา เก็บ PNG ต้นฉบับ 687×296 ที่ `/images/hero/projects-refinery.png` โดยไม่แก้ภาพ; เปลี่ยนเฉพาะ `pageHeroes.projects.image` และถอด metadata เครดิต Rotterdam ที่ไม่ตรงกับภาพใหม่ คง overlay/ข้อความ/layout ของ Hero เดิม

> ✅ typecheck/lint/21 tests/build/Prettier ผ่าน · audit สะอาด 18 routes × 4 widths · ตรวจ Hero TH/EN ที่ 375/768/1024/1440px ภาพใหม่โหลดครบ ไม่มี overflow และข้อความอ่านชัด · ไม่ deploy

**D42 (2026-10-21):** ลูกค้าเห็นว่าโลโก้ใน Company Introduction ใหญ่เกินไป จึงลดความกว้างภาพเหลือ 72% ของพื้นที่เดิมและจัดกึ่งกลางในกรอบ 5:2 เพื่อเพิ่มพื้นที่ว่างรอบโลโก้ คงไฟล์ต้นฉบับและสัดส่วนตัวอักษรเดิม โดยแก้เฉพาะส่วนนี้ของหน้า About

> ✅ typecheck/lint/21 tests/build/Prettier ผ่าน · audit สะอาด 18 routes × 4 widths · ตรวจ screenshot TH/EN ที่ 375/768/1024/1440px โลโก้แสดงครบและอยู่กึ่งกลาง ไม่มี overflow · ยังไม่ commit/push/deploy งาน D42

**D43 (2026-10-21):** เจ้าของทักว่าคำอธิบายใต้หัวข้อ “ระบบและอุปกรณ์” อ่านแปลก จึงเรียบเรียงข้อความกลางผ่าน i18n เป็น “ตัวอย่างอุปกรณ์และแผนผังการทำงานของระบบ” / “Equipment examples and system diagrams.” แทนประโยคที่เน้นว่ารูปมาจาก Company Profile โดยมีผลกับทุกหน้า Solutions ที่แสดง gallery

> ✅ typecheck/lint/21 tests/build/Prettier ผ่าน · audit สะอาด 18 routes × 4 widths · ตรวจข้อความใน browser ครบทั้ง 7 หน้า Solutions ทั้ง TH/EN บนมือถือ ไม่พบประโยคเดิมหรือ overflow · ยังไม่ commit/push/deploy งาน D43

**D44 (2026-10-21):** เจ้าของให้ปรับเฉพาะ checklist ในภาพของ LAN/WAN, CCTV และ Radio โดยไม่ต้องแบ่งบล็อกเท่ากัน จึงเลือก `featureLayout: 'flow'` ผ่าน service data เฉพาะ 3 รายการ ให้บล็อกกว้างตามข้อความและไม่ตัดบรรทัดตั้งแต่ `lg`; เมื่อจอแคบให้ข้อความยาวขึ้นบรรทัดได้เพื่อไม่ล้นจอ คงข้อความ/สี/ขนาดตัวอักษร/spacing เดิมและ grid ของอีก 4 หน้า Solutions

> ✅ typecheck/lint/21 tests/build/Prettier ผ่าน · audit สะอาด 18 routes × 4 widths · ตรวจสามหน้า TH/EN ที่ 375/768/1024/1440px: desktop ทุก label บรรทัดเดียว ไม่มี overflow; อีก 4 หน้าใช้ grid เดิม · ตรวจ screenshot desktop และ mobile แล้ว · ยังไม่ commit/push/deploy งาน D44

**D45 (2026-10-22):** เจ้าของให้เพิ่ม “องค์กรที่ร่วมงานกับเรา” เฉพาะ Home เป็น section แยกต่อจาก Brand Partners และก่อน Why ESI ตามภาพวง ใช้โลโก้จาก Company Profile ชุด BACKGROUND PROJECT / EXPERIENCE REFERANCE สไลด์ 12–18: 49 ภาพไม่ซ้ำไฟล์ รวมโลโก้ทางเลือกของบริษัทเดียวกันแล้วเหลือ 43 องค์กร เก็บสีและสัดส่วนเดิม แสดงเฉพาะโลโก้ ไม่มีชื่อซ้ำ/กรอบช่อง และไม่รวมกับ equipment-brand partners; ข้อมูลใน `src/data/organizations.ts`, ภาพใน `/images/organizations/`, หลักฐานที่ `docs/company-profile-organizations.md` · หัวข้อ TH ตามคำขอ / EN “Organizations We Work With” · รายการมีทั้ง project references และประวัติประสบการณ์ตามเอกสาร ไม่เพิ่มคำกล่าวอ้างเรื่อง certification/endorsement

> ✅ typecheck/lint/21 tests/build/Prettier ผ่าน · audit สะอาด 18 routes × 4 widths · ตรวจ TH/EN ที่ 375/768/1024/1440px: โลโก้ 43 องค์กรโหลดครบ ขนาดภาพตรง metadata ชื่อ alt ไม่ซ้ำ ไม่มี overflow; แบรนด์พาร์ทเนอร์เดิมยังมี 12 รายการ และ section ใหม่อยู่หลังแบรนด์ก่อน Why ESI · ตรวจว่า About/Solutions/PA-GA ไม่แสดง section ใหม่นี้ · ยังไม่ commit/push/deploy งาน D45

> เจ้าของทักว่าโลโก้ PTT Global Chemical ที่แนบมาหายไป จึงแยก `image126.png` จากสไลด์ 17 กลับมาแสดงถัดจาก GC โดยไม่ลบ GC เดิม รวมแสดง 44 โลโก้สำหรับ 43 องค์กร ไม่รวมโลโก้สองแบบนี้เป็นรายการเดียวอีก

> ✅ ตรวจรอบเพิ่มโลโก้: typecheck/lint/21 tests/build/Prettier ผ่าน · audit สะอาด 18 routes × 4 widths · ตรวจ TH/EN ที่ 375/768/1024/1440px พบทั้ง GC และ PTT Global Chemical โหลดจาก PNG ต้นฉบับ 428×118 ครบ และไม่มี overflow · ยังไม่ commit/push/deploy

**D46 (2026-10-22):** เจ้าของวงรอยต่อระหว่าง Brand Partners กับ Organizations ให้ปรับความสวยงาม จึงลบเส้น border ที่พาดเต็มจอและลด top padding ของ Organizations จาก 56/80px เป็น 24/32px (mobile/desktop) โดยคงสอง section แยกกันผ่านหัวข้อและพื้นที่ว่าง; ไม่เปลี่ยนโลโก้ ลำดับ ข้อความ หรือ Brand Partners ของหน้าอื่น

> ✅ typecheck/lint/21 tests/build/Prettier ผ่าน · audit สะอาด 18 routes × 4 widths · ตรวจ screenshot TH/EN ที่ 375/768/1024/1440px ไม่มีเส้นเต็มจอ ระยะด้านบนตรง 24/32px ไม่มี overflow และยังคงรายการโลโก้ 12/44 ตามเดิม · ยังไม่ commit/push/deploy งาน D46

**D47 (2026-10-27):** เจ้าของให้กดดูรูปแล้วไม่เปิดหน้าใหม่ จึงเปลี่ยนรูปใน Overview และ Systems & Equipment ของทั้ง 7 หน้า Solutions เป็น `ImageViewer` ที่ใช้ native modal dialog ขยายรูปบนหน้าเดิม มี caption และปุ่มปิด 44px, ปิดได้ด้วย X/Escape/คลิก backdrop, ล็อก scroll พื้นหลัง และคืน focus ให้ปุ่มรูปเดิม; เปลี่ยนคำอธิบาย TH/EN กับไอคอน Gallery เป็นการขยายภาพ · คงรูปต้นฉบับและ layout ของ thumbnails

> ✅ typecheck/lint/21 tests/build/Prettier ผ่าน · audit สะอาด 18 routes × 4 widths · เปิดครบ 35 รูปต่อภาษาในทั้ง 7 หน้า TH/EN: URL/จำนวนแท็บไม่เปลี่ยน, Escape คืน focus และ scroll; ตรวจ modal ที่ 375/768/1024/1440px ผ่าน axe WCAG 2 A/AA พร้อม X/Enter/backdrop/Tab/Shift+Tab · ตรวจ SPA Back ขณะเปิดภาพ Overview/Gallery ที่ mobile/desktop ปิด dialog และคืน scroll แล้ว · กล่องภาพสูงตามรูปและพอดี viewport · ยังไม่ push/deploy ตามคำสั่งเจ้าของ

- [x] ยืนยันที่อยู่ / โทร / อีเมล (D1) — ตรงกับเว็บเดิม · Facebook ได้แล้ว (D9) — [ ] LinkedIn/YouTube ถ้ามี
- [ ] **ESI แก้ที่อยู่ในโปรไฟล์ Google Business ให้เป็น ถ.จันทอุดม ต.เชิงเนิน (D24)** — ข้อมูลบนเว็บถูกต้องแล้ว
- [x] รูปภาพสำหรับเปิดใช้: Hero, About, Industries 5 ภาพ, Project cover และ page hero ครบแล้ว
- [x] รายการ Project — ได้ 22 โครงการจากเว็บเดิม (เนื้อหาครบแล้ว ตรวจซ้ำกับหน้ารายละเอียดทุกโพสต์ 2026-09-29)
- [ ] ESI ตรวจชื่อลูกค้า/สถานที่ที่ทำเครื่องหมาย `to confirm`
- [ ] (ถ้ามี) รูปถ่ายจริงจาก ESI เพื่อแทนภาพประกอบโครงการ 13 รายการ; เว็บแสดงป้ายกำกับภาพประกอบไว้แล้วจนกว่าจะเปลี่ยน
- [x] รูปความละเอียดต่ำ Long Son, Lenzing T3, Senior Aerospace, SCG แก่งคอย และ Edehege ถูกแทนด้วยภาพประกอบ WebP 1200×800 แล้ว
- [x] Copy ภาษาไทยครบทุกหน้าแล้ว
- [ ] ตรวจ/อนุมัติ draft copy ที่ทำเครื่องหมาย ✏️ ใน `content.md` (คำอธิบาย solution, industries, Mission/Vision/Core Values, Why ESI)
- [ ] ไฟล์โลโก้ vector (SVG/AI) ถ้ามี · ใบรับรอง (ถ้าจะแสดง) · Domain/hosting ที่จะใช้

---

## 4. แผนงานตาม Phase

ประมาณการเป็น "session" การทำงานกับ Claude (1 session ≈ งานต่อเนื่อง 1 รอบ) — เป็นค่าคร่าว ๆ

### Phase 1 — Project Foundation (≈ 1 session)

**เป้าหมาย:** โปรเจกต์รันได้ พร้อม theme, font, โครงสร้างโฟลเดอร์, โลโก้, และ data/type ครบ

- [x] `git init` + `.gitignore` (node_modules, dist)
- [x] สร้างโปรเจกต์ `npm create vite@latest . -- --template react-ts` และติดตั้ง `react-router-dom`, `motion`, `lucide-react`, `tailwindcss`, `@tailwindcss/vite`, `prettier`
- [x] ตั้งค่า `vite.config.ts` (tailwind plugin, alias `@`), `tsconfig` paths, scripts `typecheck` / `lint` / `format`
- [x] `src/styles/index.css`: `@theme` tokens สี/ฟอนต์/เงา, base styles, utilities `clip-slant-*`, `display-title` (ตาม `architecture.md` §1)
- [x] `index.html`: lang, font links (Kanit, Inter, Noto Sans Thai), favicon, meta พื้นฐาน
- [x] สร้างโฟลเดอร์ตาม `architecture.md` §2 และคัดลอกโลโก้จาก skill assets → `src/assets/logo/`
- [x] `src/types/index.ts` ครบทุก interface · `src/data/icons.ts` (icon map) · `src/data/*.ts` ทั้งหมดจาก `content.md` (company, navigation, services, industries, projects, process, whyEsi, about, seo)
- [x] `src/i18n/` (LangProvider, en.ts, th.ts, useT) · `src/lib/motion.ts` (fadeUp, stagger) · `src/lib/utils.ts` (cn, localize)
- [x] Placeholder images: `public/images/placeholders/*.svg` (navy gradient + label) สำหรับทุกช่องรูป
- [x] Router โครงร่าง: `RootLayout` + ทุก route ชี้ไปหน้า stub (แสดงชื่อหน้า) + 404

**เกณฑ์ผ่าน:** `npm run dev` เปิดได้ทุก route · `npm run typecheck && npm run build` ผ่าน · ฟอนต์และสีแสดงตาม token · ไม่มี console error

> ✅ **ผ่านแล้ว 2026-09-22** — ตรวจในเบราว์เซอร์: ทุก route เปิดได้, slug/URL ที่ไม่มีได้หน้า 404 ใน layout ปกติ, `<title>` ถูกทุกหน้า, สวิตช์ TH/EN เปลี่ยน nav + `<html lang>` และจำค่าหลัง reload, ฟอนต์ 3 ตระกูลโหลดครบ, ไม่มี console error · typecheck / oxlint / build ผ่าน · หน้าทุกหน้ายังเป็น stub (ทำจริงใน Phase 3–7) · favicon/touch icon สร้างจากตัว E ของโลโก้แล้ว

### Phase 2 — Global Components (≈ 1–2 sessions)

**เป้าหมาย:** ส่วนที่ทุกหน้าใช้ร่วมกัน ตรงตาม mockup (`mockup-header-hero.jpg`, `mockup-footer.jpg`, `mockup-process-cta.jpg`)

- [x] `Button` (ทุก variant + chevron animation), `SectionTitle` (bar, eyebrow, subtitle, action, tone dark), `Chip`, `Icon`, `SocialIcon`, `LangSwitch`
- [x] `DiagonalLines`, `NetworkGraphic` (SVG constellation + pulse, reduced-motion), `Reveal` / `RevealItem` (+ `MotionConfig reducedMotion="user"` ใน App)
- [x] `Header`: logo panel เฉียง + เส้นน้ำเงิน, เส้นบน 3px, nav + active bar ที่ขอบล่าง, `SolutionsMenu` dropdown (hover/click/คีย์บอร์ด: Enter/ลูกศร/Esc), ปุ่ม Contact ESI, `LangSwitch`, sticky + scrolled state (68px, blur, shadow)
- [x] `MobileMenu`: drawer ขวา (motion), Solutions accordion, body scroll lock, focus trap, ปิดเมื่อเปลี่ยน route/Esc/คลิก overlay, คืน focus ไป hamburger
- [x] `Footer`: 4 คอลัมน์ + divider, โลโก้ขาว, social (inline SVG ซ่อนเมื่อไม่มี URL — ตอนนี้แสดง Facebook), contact, quick links (รวม Contact), solutions, ชื่อไทย + Tax ID, copyright — ไม่มี calendar/search/powered by
- [x] `CtaBand` (network graphic + diagonal lines + Button light), `PageHero` + `Breadcrumb` (พร้อมใช้ใน Phase 4–7)
- [x] `Seo`, `ScrollToTop`, skip-link, `Container` (ทำล่วงหน้าใน Phase 1)
- [x] `hooks/`: `useScrolled`, `useLockBodyScroll`, `useMediaQuery`

**เกณฑ์ผ่าน:** Header/Footer/CTA เทียบกับ mockup crop แล้วใกล้เคียง · เมนูมือถือใช้งานได้ที่ 375px · ใช้คีย์บอร์ดเปิด/ปิด dropdown และ drawer ได้ · สลับ TH/EN แล้ว nav เปลี่ยนภาษาและจำค่าไว้

> ✅ **ผ่านแล้ว 2026-09-22** — ตรวจในเบราว์เซอร์: header ตรง mockup (logo panel เฉียง, active bar, ปุ่ม, TH|EN), scrolled state ทำงาน, dropdown เปิดด้วย hover/คลิก/คีย์บอร์ดและปิดด้วย Esc/เลื่อนออก/คลิกข้างนอก, drawer 375px: accordion + focus trap + Esc + overlay ทำงาน, footer 4 คอลัมน์ + Facebook + Tax ID · typecheck / oxlint / build ผ่าน · **หมายเหตุ:** อย่าเขียนไฟล์ด้วย heredoc ขณะ dev server รัน (Vite บน Windows อาจ cache ไฟล์ว่าง → ต้อง restart) · ใช้ Write tool หรือ python แทน

### Phase 3 — Home Page (≈ 2 sessions) — หน้าที่ต้องเหมือน mockup ที่สุด

ทำทีละ section เทียบกับ crop ทุกครั้ง (`design-spec.md` §4)

- [x] `HeroSection` — ภาพ + gradient overlay + network graphic + zoom ช้า, h1 3 บรรทัด, 2 ปุ่ม, entrance animation
- [x] `SolutionsSection` — 6 การ์ด (icon 56/1.25, ชื่อ, bar), hover ตาม spec, diagonal lines 2 มุม (`SolutionCard` มี variant `rich` สำหรับ Phase 5 ด้วย)
- [x] `AboutSection` — ภาพ bleed ซ้าย / panel ขวา บน `esi-light`, ย่อหน้า + feature 2×2 (`FeatureItem`)
- [x] `IndustriesSection` — 5 image cards (`IndustryCard` สัดส่วน 5:4 ตาม mockup) + label bar น้ำเงิน, hover zoom/overlay/arrow, mobile scroll-snap
- [x] `FeaturedProjectsSection` — 3 การ์ดแนวนอน (`ProjectCard` variant horizontal; มี vertical สำหรับ Phase 6), ลิงก์ View all projects
- [x] `WhyEsiSection` — dark section 3×2 (ตาม spec, D4) — reuse ได้ในหน้า About
- [x] `ProcessSection` — timeline แนวนอน 6 ขั้น (เส้นประ + chevron) / แนวตั้งบนมือถือ, line-draw animation — reuse ได้ในหน้า Solutions
- [x] ประกอบ `HomePage` + `Seo` (site title/description ตาม spec §44)

**เกณฑ์ผ่าน:** ภาพหน้าจอ desktop วางเทียบ `homepage-mockup.png` แล้วลำดับ/สัดส่วน/สี/ตัวอักษรตรงกัน · responsive ครบ 375/768/1024/1440 · animation นุ่ม ไม่รบกวน, ปิดได้ด้วย reduced-motion · Lighthouse mobile เบื้องต้น ≥ 80

> ✅ **ผ่านแล้ว 2026-09-22** — full-page screenshot 1440/375 (ผ่าน `npm run screenshot`) เทียบ mockup ทีละ section: ลำดับ/สัดส่วน/สี/ตัวอักษรตรง · reveal/stagger/line-draw ทำงาน, `MotionConfig reducedMotion="user"` · **Lighthouse mobile (production build): Performance 86 · Accessibility 100 · Best Practices 100 · SEO 92** (SEO ตกเฉพาะ robots.txt → Phase 7) · แก้ระหว่างทาง: placeholder SVG ที่มี `&` ไม่ escape (รูปเสีย 4 ไฟล์), การ์ด Featured ตามสัดส่วน mockup (ไม่มี chips, ตัวอักษร 15/13px), การ์ด Industries เป็น 5:4

### Phase 4 — About & Industries (≈ 1 session)

- [x] `AboutPage`: PageHero → Introduction (ภาพ mask เฉียง) → Overview (+4 pillars) → Expertise (6 rich solution cards) → Mission/Vision (2 การ์ด) → Core Values (5 tiles) → Why ESI (reuse) → Industries Served (reuse `IndustriesSection` ที่รับ title/id) → CTA
- [x] `IndustriesPage`: PageHero → jump links → 5 บล็อกสลับซ้าย/ขวา (`IndustryShowcase`, ภาพ mask เฉียงหันเข้าหาข้อความ) พร้อม anchor `#slug`, scope chips (spec §25), ลิงก์ "See related projects (n)" → `/projects?industry=<slug>` (Phase 6 ต้องรองรับ param นี้)
- [x] ใส่ `Seo`, responsive, reveal animation · `ScrollToTop` ปรับให้ข้ามหน้าไป anchor แบบทันที และ jump link ในหน้าเดียวกัน smooth

**เกณฑ์ผ่าน:** ทั้งสองหน้าเปิดได้จาก nav/footer · anchor จาก Home industry card เลื่อนไปถูกบล็อก · copy ตรงกับ `content.md` (draft ทำเครื่องหมายไว้ในโค้ด)

> ✅ **ผ่านแล้ว 2026-09-22** — full-page screenshot 1440/375 ทั้งสองหน้า · anchor ทดสอบใน headless Chrome 3 กรณี (จาก Home / โหลดตรง / jump link) บล็อกอยู่ใต้ header 96px พอดี · typecheck / lint ผ่าน · copy About (Introduction/Overview/Mission/Vision/Core Values) ยังเป็น DRAFT รอ ESI

### Phase 5 — Solutions (≈ 1–2 sessions)

- [x] จัดชื่อการ์ด PA/GA หน้า Home ตามเส้นใต้ของเจ้าของ (2026-10-21): “ระบบประกาศเสียงและ” / “สัญญาณเตือนภัย” แยกเป็นสองบรรทัด โดยเก็บ `compactName` ใน service data และให้ compact card รองรับ newline
- [x] ใช้การแบ่งบรรทัด PA/GA เดียวกันในเมนู Solutions ทั้ง Desktop dropdown และ Mobile accordion ตามภาพเพิ่มเติมของเจ้าของ (2026-10-21)
- [x] เพิ่มระยะตามภาพล่าสุด (2026-10-21, D34): Overview top 40/56px, Brand Partners top 40/48px, Industries Served bottom 40/48px, previous/next padding 32/40px; ใช้ template ร่วมครบทั้ง 7 หน้า
- [x] ปรับทั้งหน้าตามภาพเพิ่มเติม (2026-10-21, D33): ลด section padding จาก 56/80px เป็น 24/32px (mobile/desktop) ครบ Overview, features, gallery, brands, industries และ related projects; ระยะระหว่างเนื้อหาสอง section เหลือ 48/64px; หัวข้อถึงเนื้อหา 20/24px, Overview 16px; ลด gap ข้อความ/ภาพบนมือถือและแถบ previous/next · Shared sections ใช้ `compact` เฉพาะหน้ารายละเอียด Solutions
- [x] ปรับตามเจ้าของ (2026-10-21): INDUSTRONIC ใช้ `industronic.png` ต้นฉบับใหม่ทุกจุดผ่าน data กลาง; การ์ด rich เว้นหัวข้อ/คำอธิบาย 12px และจองพื้นที่หัวข้อ 2 บรรทัดตั้งแต่ tablet เพื่อให้คำอธิบายในแถวเริ่มตรงกัน; Overview ใช้ `SectionTitle spacing="none"` ให้ย่อหน้าห่าง 24px โดยไม่มี margin ซ้อน และเพิ่ม line-height เป็น 1.8 · typecheck/lint/21 tests/build ผ่าน · audit สะอาด 18 routes × 4 widths · ตรวจทั้ง 7 detail pages + overview ใน TH/EN ที่ 1440/375px
- [x] อัปเดตตาม Company Profile (2026-10-09): 7 Solution พร้อม copy TH/EN, ภาพจากสไลด์/gallery ดูภาพเต็ม, Brand Partners บน Home/overview/detail และปรับ nav/footer/sitemap ตาม data; บริการเดิม Cybersecurity/Maintenance ถูกถอดตามคำสั่งเจ้าของ

- [x] `SolutionsPage` (overview): PageHero + intro + 7 rich cards (ภาพจากสไลด์, icon, ชื่อ, คำอธิบาย, Learn more) + Brand Partners + Process (reuse) + CTA
- [x] `SolutionCard` variant `rich` (ทำไว้ตั้งแต่ Phase 3) · `SolutionFeatures` (checklist grid) · `RelatedProjects` (shared, ซ่อนเองเมื่อไม่มีผลงาน — ใช้ต่อใน Phase 6)
- [x] `SolutionDetailPage` template: PageHero + breadcrumb → Overview (2 คอลัมน์ + รูปต้นฉบับเต็มสัดส่วน) → What we deliver (features จาก Company Profile) → Systems & Equipment gallery → Brand Partners ตามสไลด์ → Industries served → `RelatedProjects` (เฉพาะ category ที่ตรง, สูงสุด 3) → prev/next solution → CTA; slug ไม่ถูกต้อง → 404
- [x] Nav dropdown / mobile submenu / footer / overview ดึงรายการจาก `services.ts` โดยอัตโนมัติ (ทดสอบด้วยการเพิ่ม service ชั่วคราวแล้วลบออก)

**เกณฑ์ผ่าน:** ทั้ง 7 route `/solutions/*` เปิดได้และเนื้อหาถูกต้อง · related projects แสดงเฉพาะที่มี category ตรง (ซ่อนถ้าไม่มี) · การเพิ่ม service ใหม่ใน data ทำให้ nav/footer/overview อัปเดตเอง

> ✅ **อัปเดตผ่านแล้ว 2026-10-09** — typecheck/lint/20 tests/build ผ่าน · audit สะอาด 18 routes × 4 ความกว้าง (375/768/1024/1440), axe WCAG 2 A/AA 0 violations · ตรวจภาพจริง Desktop และ Mobile 375×667, สลับ TH/EN, ภาพต้นฉบับ/โลโก้โหลดครบ, dropdown keyboard/Escape และ route ที่ถอดออกเป็น 404 · เวอร์ชันนี้ยังไม่ได้ commit หรืออัปเดต Vercel Demo

> ✅ **ผ่านแล้ว 2026-09-29** — ทดสอบใน headless Chrome ครบ 6 route: title/breadcrumb/h1 ถูกต้อง, จำนวน features ตรง spec (9/8/7/7/7/8), industries chips, related projects 3 รายการต่อหน้า, prev/next วนรอบ, CTA band ครบ · slug มั่ว → 404 (ไม่มี CTA) · เพิ่ม service ที่ 7 ชั่วคราว → dropdown/drawer/footer/overview ขึ้นเป็น 7 และ route ใหม่เปิดได้ แล้วลบออก · ไม่มี console error · typecheck/lint/build ผ่าน · แก้ระหว่างทาง: intro หน้า overview ซ้ำกับ lead ใน hero (เขียนใหม่ให้ต่างกัน), หัวข้อ Overview เคยซ้ำชื่อ solution, placeholder SVG ย้าย label ไปมุมบนซ้ายให้เล็กลงเพราะทับ h1 ใน PageHero

### Phase 6 — Projects (≈ 1–2 sessions)

- [x] `ProjectsPage`: PageHero → `FilterTabs` (All + 6 categories พร้อมจำนวน, state ใน URL `?category=`) → grid การ์ดแนวตั้ง 3/2/1 → `AnimatePresence` ตอนกรอง → `EmptyState` · รองรับ `?industry=<slug>` (chip ถอดได้ + ปุ่มสลับอุตสาหกรรมอื่น) · param ที่ไม่รู้จักถูกมองข้าม
- [x] `ProjectCard` variants `horizontal` (Home/related) / `vertical` (grid — chips, ชื่อ, client·location, คำอธิบาย)
- [x] `ProjectDetailPage`: PageHero แบบ split (ชื่อ/สถานะทางซ้าย + รูปโครงการสีจริงขนาดใหญ่ทางขวา; Mobile แสดงรูปก่อน) → meta strip (Client/Industry/Location/Services/Year) → Overview (+ partners) → Scope → Solution cards → Gallery (ถ้ามี) → Related Projects → CTA; slug ไม่ถูกต้อง → 404
- [x] Data helpers: `getProjectBySlug`, `getFeaturedProjects`, `getProjectsByCategory`, `getProjectsByIndustry`, `getRelatedProjects`
- [x] Vitest data-integrity test (`src/data/data.test.ts`, `npm test`): slug/id ไม่ซ้ำ + เป็น kebab-case, category/industry ถูกต้อง, ไอคอนมีจริง, ไฟล์รูปมีจริงใน `public/`, featured 3–6, related ไม่รวมตัวเอง, filter ครบทุก category — 10 tests

**เกณฑ์ผ่าน:** filter ทำงานและแชร์ลิงก์พร้อม filter ได้ · detail ทุก slug เปิดได้ · related ไม่แสดงตัวเอง · เพิ่ม project ใหม่ตาม spec §50 แล้วโผล่ทั้ง grid และ detail โดยไม่แก้ component

> ✅ **ผ่านแล้ว 2026-09-29** — ทดสอบใน headless Chrome: คลิก tab → URL เป็น `?category=cctv` (10 รายการ) · deep link `?category=cybersecurity` (4) และ `?industry=oil-gas` (1) ถูกต้อง · คู่ที่ไม่มีผลลัพธ์ → EmptyState + ปุ่มรีเซ็ตล้างทั้งสอง filter · param มั่ว → แสดงทั้งหมด · detail: meta strip/scope/solution cards/related 3 รายการ (ไม่มีตัวเอง)/CTA ครบ, slug มั่ว → 404 · **เพิ่ม project ชั่วคราวในไฟล์ data → ขึ้นทั้ง grid (23), filter network (9) และหน้า detail ทันที** แล้วลบออก · ไม่มี console error · typecheck/lint/test/build ผ่าน · แก้ระหว่างทาง: ป้าย sr-only ของ chip อุตสาหกรรมเคยอ่านว่า "Show all projects" (เปลี่ยนเป็น "Remove industry filter"), ตัวนับผลลัพธ์เพิ่มคำอธิบาย

### Phase 7 — Contact & Utility (≈ 1 session)

- [x] `ContactPage`: PageHero → การ์ดข้อมูล (`ContactInfo`: ที่อยู่ EN/TH, โทร, แฟกซ์, อีเมล, เวลาทำการ, เลขผู้เสียภาษี) + ปุ่ม `mailto:` และ `tel:` → `MapEmbed` (Google Maps iframe จากพิกัด + ลิงก์เปิดใน Google Maps) — ไม่มี CTA band
- [x] `NotFoundPage` (dark + network graphic, ข้อความตาม spec §49, ปุ่ม Back to Home, title 404) — ทำไว้ตั้งแต่ Phase 1–2, ตรวจซ้ำแล้ว
- [x] ตรวจ `ScrollToTop` (เปลี่ยนหน้า → scrollY 0), `Breadcrumb` ครบ 7 หน้า, ลิงก์ `tel:`/`mailto:` ใน footer และหน้า Contact
- [x] `public/robots.txt`, `public/sitemap.xml` (34 URL — `scripts/sitemap.mjs` สร้างจาก data, ผูกกับ `npm run build`), `favicon.svg` (vector traced จากโลโก้), `og-cover.jpg` (1200×630) + OG fallback ใน `index.html`

**เกณฑ์ผ่าน:** แผนที่แสดงตำแหน่งถูกต้อง · ปุ่มโทร/อีเมลทำงานบนมือถือ · เปิด URL มั่ว ๆ ได้หน้า 404 ที่มี header/footer ปกติ

> ✅ **ผ่านแล้ว 2026-09-29** — แผนที่โหลดจริงและปักหมุดที่ ถ.จันทอุดม เมืองระยอง (iframe `loading=lazy` + `title`) · ลิงก์ `tel:+6638623000` 3 จุด และ `mailto:info@esi-th.com` (ปุ่ม Email us มี subject) · `/totally/unknown/path` → 404 พร้อม header/footer ไม่มี CTA band, ปุ่ม Back to Home กลับหน้าแรกและ scroll ขึ้นบนสุด · breadcrumb ถูกต้องทั้ง 7 หน้า · robots.txt/sitemap.xml/favicon.svg/og-cover.jpg เสิร์ฟได้ (200) · ไม่มี console error

### Phase 8 — Final Polish & Deploy (≈ 1–2 sessions)

- [x] เปลี่ยน placeholder ครบ — Hero/About/Industries ใช้ภาพใหม่, Project cover ครบ 22 รายการ; 13 รายการที่รูปเดิมหาย/เล็ก/เสี่ยงลิขสิทธิ์ใช้ภาพประกอบ WebP 1200×800 พร้อมป้ายกำกับชัดเจน · ทุกรูปมี `width/height` และ `loading="lazy"` ยกเว้น hero (`fetchPriority="high"`)
- [x] ตรวจ responsive ทุกหน้า — `npm run audit` เช็ค horizontal overflow ทุก route ที่ 375/768/1024/1440 (0 รายการ) + ดูภาพจริงที่ 375/768/1024/1440 · **cross-browser: ทดสอบ Chromium แล้ว — Firefox/Safari ต้องเปิดดูบนเครื่องจริง (ไม่มีในเครื่องนี้)**
- [x] Accessibility pass — axe-core WCAG 2 A/AA: **0 violations ทั้ง 16 route** · Lighthouse accessibility **100 ทุกหน้า** (แก้ heading order ในหน้า Projects) · alt/width/height ครบทุกรูป · keyboard + focus ring + reduced-motion ตรวจแล้วตั้งแต่ Phase 2–3
- [x] SEO pass — title/description/canonical/OG ต่างกันทุกหน้า (แก้ meta ซ้ำซ้อนระหว่าง `index.html` กับ `<Seo>`), h1 เดียวต่อหน้า, sitemap 34 URL + robots.txt สร้างอัตโนมัติ, Lighthouse SEO **100** · `siteUrl = https://esi-th.com` (ยืนยันก่อน deploy ถ้าเปลี่ยน domain)
- [x] Performance — Lighthouse mobile จาก production build: **Home 89 / Projects 92 / Solution detail 91** (เป้า 85) · Accessibility 100 · Best Practices 100 · SEO 100 · CLS ≤ 0.014, TBT 0 ms · route-level code splitting + WebP + lazy loading ทำงาน
- [x] เตรียมไฟล์ SPA rewrite **ครบทุก hosting** แล้ว (Netlify/Cloudflare `public/_redirects` · Vercel `vercel.json` · Apache `public/.htaccess` · Nginx `nginx.conf.example`) พร้อม cache header — **รอ ESI เลือก hosting** (ไฟล์ที่ไม่ใช้ไม่รบกวนกัน) · วิธีตั้ง `base` สำหรับ sub-path อยู่ใน README
- [x] `README.md` — scripts ทั้งหมด, วิธีเพิ่ม Project/Service/รูป (พร้อมขนาดรูป), โครงสร้างโปรเจกต์, ตาราง deploy ต่อ hosting, quality gates
- [x] Production build ผ่าน + `npm run audit` สะอาด: 17 routes × 4 ความกว้าง, axe WCAG 2 A/AA 0 violations, ไม่มี broken image/link, overflow หรือ console error · หลัง deploy ให้ตรวจ deep link บน hosting ซ้ำอีกครั้ง

**เกณฑ์ผ่าน:** ผ่าน Definition of Done ทุกข้อ · deploy ขึ้น hosting ทดสอบแล้ว deep link ทุก route เปิดได้

> 🟡 **2026-09-30** — งานฝั่งโค้ดและ Final visual QA เสร็จแล้ว: copy TH/EN ครบ, ภาพครบทุกช่อง, เพิ่ม trust evidence, ปรับ Mobile/Project case study, audit สะอาด (17 routes × 4 ความกว้าง), Lighthouse baseline 89–92/100/100/100, deploy config และ README ครบ
> เหลือฝั่ง ESI: **(1) ตรวจอนุมัติ copy/ภาพประกอบ และส่งรูปถ่ายจริงมาแทนเมื่อมี (2) เลือก hosting (3) สั่ง deploy จริง**
> ข้อที่ยังทำไม่ได้ก่อน deploy: cross-browser บน Safari จริงและทดสอบ deep link บน hosting

---

## 5. Definition of Done (spec §61)

- [x] ทุกหน้าเปิดใช้งานได้ และทุก Route ทำงานถูกต้องใน local/production build
- [x] ESI Logo แสดงถูกต้อง (header/footer/favicon/OG) · Theme ตรงกับ Brand (token เดียวทั้งเว็บ)
- [x] Desktop / Tablet / Mobile responsive สมบูรณ์ (ไม่มี horizontal overflow ที่ 375/768/1024/1440) · Mobile Menu ทำงาน
- [x] Solution Navigation ทำงาน · Project Filter ทำงาน (state ใน URL) · Project Detail ทำงาน · Related Project ทำงาน
- [x] Contact Information ถูกต้อง (D1/D24 ยืนยันแล้ว) · Google Maps แสดงผล (embed ทางการของ ESI)
- [x] ไม่มี Broken Link · ไม่มี Console Error · ไม่มี Missing Image (audit ตรวจทั้งหมด)
- [x] SEO Meta ครบทุกหน้า (Lighthouse SEO 100) · Accessibility (axe 0 violations, Lighthouse 100)
- [x] Production Build ผ่าน · deploy config พร้อมทุก hosting ที่รองรับ
- [x] เจ้าของ Deploy จริงบน Chaiyo Hosting แล้ว และตรวจ deep links บน `https://esi-th.com/` ผ่าน (2026-10-22) · ข้อเสนอแนะเรื่อง redirect HTTP/www ยังไม่ได้ตั้งค่า

## 6. วิธีสั่งงานในโปรเจกต์นี้

ตัวอย่างคำสั่งที่ใช้กับ Claude (skill จะโหลดเองเมื่ออยู่ในโฟลเดอร์นี้):

- `ทำ Phase 1` — สร้างโปรเจกต์และพื้นฐานทั้งหมดตาม checklist
- `ทำ Hero section ตาม mockup` — ทำเฉพาะ section (ควรทำ Phase 1–2 ก่อน)
- `เพิ่ม project ใหม่: <ชื่อ>, ลูกค้า <...>, ประเภท <cctv>, ...` — เพิ่มข้อมูลใน `src/data/projects.ts`
- `เทียบหน้า Home กับ mockup แล้วแก้จุดที่ต่าง` — QA เชิงภาพ
- `เตรียม deploy ขึ้น Netlify` — Phase 8 ส่วน hosting

เมื่อ Phase ใดเสร็จ ให้ Claude ติ๊ก checkbox และอัปเดต "สถานะปัจจุบัน" ด้านบนของไฟล์นี้
