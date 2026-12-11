# Service Ticket Backend — การติดตั้งและดูแลระบบ (D74)

Backend เป็น PHP/PDO ใช้ฐาน `esithcom_website` ร่วมกับ Admin เดิม โดย Ticket มี 7 ตาราง
แยกและไฟล์รูปส่วนตัว ไม่เปลี่ยน project JSON repository และไม่สร้างบัญชีลูกค้า
Migration ที่อนุมัติสร้างสำเร็จแล้วตาม `service-ticket-installation.md`
การติดตั้ง schema ไม่ได้แปลว่า PHP/Frontend ชุดนี้ deploy ขึ้น Hosting แล้ว

## Database และไฟล์ต้องย้าย/สำรองคู่กัน

- SQL: `service_tickets`, `ticket_messages`, `ticket_attachments`, `ticket_events`,
  `ticket_notification_outbox`, `ticket_access_tokens`, `ticket_customer_sessions`
- รูป: `<ticket_storage_directory>/files/`; ค่าเริ่มต้นคือ
  `<private_directory>/tickets/files/` นอก web root ชื่อสุ่มจาก server
- Production ที่ใช้ config ตัวอย่าง: `.esi-admin-production/data/tickets/files/`
  อยู่ข้าง `httpdocs`; PHP ต้องอ่าน/เขียนได้และ Plesk open_basedir ต้องอนุญาต
- เก็บ private config/internal key ไว้ด้วยเพื่อคงการตรวจ CSRF และ session ที่ออกแล้ว
  ห้ามอัปโหลด config หรือ Ticket images เข้า `httpdocs`, `public/images` หรือ Git
- ZIP อัปเดตไม่ควรมีข้อมูลจริง/private config และต้องไม่เขียนทับ production data
  สำรอง Database และ private files ช่วงเวลาเดียวกัน ก่อนอัปเดตหรือย้ายเครื่อง

**Dev ที่ใช้ Chaiyo profile:** SQL อยู่ Hosting แต่ originals อยู่เครื่อง Dev เช่น
`.esi-admin/chaiyo/private/tickets/files/` การเปิด Ticket พร้อมรูปใน Dev จึงไม่ได้ทำให้
Hosting ได้ไฟล์นั้นด้วย หากนำข้อมูลชุดนี้ไปใช้บน Hosting ต้องย้าย private originals
พร้อม SQL/metadata ตาม key เดิมและตรวจไฟล์ก่อนเปิดใช้งาน ห้ามถือว่า build ZIP ขนข้อมูลจริงให้
ใช้ isolated runtime ในการ QA เพื่อไม่สร้าง Ticket ทดสอบในฐานจริง

## ตรวจและติดตั้ง

```powershell
node scripts/service-ticket-schema.mjs check --target=chaiyo
node scripts/test-ticket-schema.mjs
npm run test:tickets
npm run test:auth
npm run build:chaiyo
npm run test:production
```

คำสั่งทดสอบใช้ฐาน/port/credentials แยกในเครื่อง ไม่ใช้ Chaiyo profile
การเปลี่ยน PHP/Frontend ต้องผ่าน typecheck/lint/unit/build/audit และทดสอบแพ็กเกจที่แตกแล้ว
ก่อนอัปโหลด ใช้ private production config เดิมอย่างระมัดระวังและเก็บ data เดิมไว้
กรณีติดตั้งใหม่หรือ partial migration ให้ใช้ขั้นตอน/acknowledgement ในเอกสาร installation
ไม่มี browser migration endpoint, seed หรือ destructive rollback script

Migration journal เป็น metadata เท่านั้น อยู่ private `schema-runs/` ของ profile
run ที่สร้างตารางจริงคือ `20261116-090845-f224682b363db3bb` ตรวจซ้ำแล้ว installed ครบ
ทุกตารางว่างหลัง migration และ existing structures ไม่เปลี่ยน

## สิทธิ์และลิงก์ลูกค้า

- Admin อ่าน/จัดการทุกเรื่อง; editor อ่าน/ตอบได้เฉพาะเรื่องที่มอบหมายให้ตน
  ยอดสรุปและรายการใช้ scope เดียวกัน การเปลี่ยนผู้รับผิดชอบเป็นสิทธิ์ admin
- ลูกค้าเข้าผ่าน bearer link เฉพาะ Ticket แล้วกดยืนยัน POST แลกเป็น cookie session
  การเปิด GET/สแกนลิงก์อัตโนมัติไม่ consume token และเลข Ticket อย่างเดียวไม่เปิดข้อมูล
- ค่าเริ่มต้น: ลิงก์ใช้ครั้งเดียว 24 ชั่วโมง, session สูงสุด 7 วัน, idle 24 ชั่วโมง
  กำหนดค่าต่ำกว่านี้ได้ใน private config; Production ใช้ HTTPS/HttpOnly/SameSite=Lax
- Cookie name/path แยกต่อ Ticket; CSRF ตรวจทุก write และตรวจ Origin ตาม allowlist
  ลูกค้าเห็นเฉพาะข้อความ public/รูปที่ตนมีสิทธิ์ ไม่ได้รับ notes/events/credential metadata
- เรื่องปิดแล้วลูกค้าอ่านได้ ทีมงานเปิดกลับต้องมีเหตุผล; ปิดเรื่องต้องมีข้อความสรุป public
- Admin สามารถสร้าง manual access link และเพิกถอนสิทธิ์ทั้งเรื่องได้
  manual link ให้สิทธิ์อ่าน/ตอบ แต่ไม่ถือเป็นหลักฐานว่าลูกค้าครอบครอง mailbox
  ส่งต่อเฉพาะผู้ติดต่อที่ตรวจสอบแล้วผ่านช่องทางที่เหมาะสม ไม่วางในเอกสาร/ภาพ QA/log

Raw bearer/session secrets ไม่เก็บใน SQL เก็บ hash เท่านั้น จึงไม่สามารถกู้ลิงก์เดิมจาก DB
ถ้าคำตอบสร้าง manual link หาย การลอง request key เดิมจะได้ `LINK_ALREADY_ISSUED`
ให้ตรวจประวัติแล้วสร้างคำขอใหม่ด้วย key ใหม่อย่างชัดเจน ไม่เดาว่าลิงก์เดิมยังไม่ได้ออก
หากคำตอบการแลกสิทธิ์หายหลัง DB commit อาจต้องออกลิงก์ใหม่; ระบบไม่เปิดให้ใช้ grant เดิมซ้ำ

## รูปแนบและความสอดคล้อง

รับ JPG/PNG/WebP สูงสุด 5 รูปต่อคำสั่ง รูปละ 5 MB และไม่เกิน 12 ล้านพิกเซล
ต้องผ่าน MIME/ขนาด/มิติและ decode ด้วย GD จริง; ไม่รับ URL ให้ server ไปดาวน์โหลด
PHP transport รับได้เกิน limit ของแอปเล็กน้อยเพื่อให้แอปปฏิเสธรูปที่ 6 แทนการตัดทิ้งเงียบ ๆ
Production ต้องมี PDO MySQL/GD/fileinfo และขนาด POST ตามแพ็กเกจ

ทุกครั้งที่เปิดรูป server ตรวจ session → Ticket → parent message visibility → ready/file
พร้อมขนาด/SHA-256 และไม่เปิด symlink รูป internal note ไม่ออก customer endpoint
response ใช้ MIME ที่ตรวจแล้ว, nosniff, private/no-store และ CSP จำกัดเฉพาะภาพ
ไฟล์หาย/ไม่ตรง checksum คืน unavailable ไม่ส่ง success หรือ public URL แทน

ไฟล์กับ SQL ไม่ได้อยู่ใน transaction เดียวกัน ถ้า transaction rollback ที่ยืนยันได้
ระบบล้างเฉพาะไฟล์ใหม่ของคำสั่งนั้น; หากขาดการยืนยัน COMMIT/rollback จะเก็บไฟล์ไว้ก่อน
เพื่อไม่ลบไฟล์ที่ metadata อาจ commit แล้ว การ retry ด้วย request key/payload เดิม
ตรวจ receipt เพื่อไม่สร้างข้อความ/รูปซ้ำ ห้ามเปลี่ยน key อัตโนมัติหลัง network failure

ยังไม่มีการลบ orphan/retention อัตโนมัติ ให้เทียบ `ticket_attachments.storage_key`
กับไฟล์ใน private directory แบบอ่านอย่างเดียวก่อนดำเนินการ:

1. metadata อ้างไฟล์ที่หาย/เสีย: กู้จาก backup ที่ตรงกันก่อน ไม่สร้างไฟล์เปล่าทับ
2. มีไฟล์แต่ไม่มี metadata: อาจเป็น transaction ที่ผลยังไม่ทราบ ให้รอพ้นช่วง retry/งานค้าง
   และตรวจว่าไม่มี row อ้างก่อนแยกเก็บไว้ ห้ามลบตาม mtime อย่างเดียว
3. หากต้องล้าง/กำหนดอายุเก็บ ให้ทำเป็นงาน maintenance ที่มี backup และนโยบายเจ้าของ
   ไม่ล้าง credential parent ก่อน child session หรือ delete cascade ข้อมูลธุรกิจ

## การกู้ค่าร่างในหน้าจอ

ข้อความ/รูปที่ยังไม่ส่งของ Admin เก็บสำรองเฉพาะ RAM ในแท็บเดิมเพื่อกลับเข้า Login
แล้วกู้คืนได้เมื่อเป็นบัญชีเดิมและ Ticket ที่ยังมีสิทธิ์ ตัวสำรองจำกัด 3 Ticket / 30 นาที
ไม่เขียน PII, File, blob URL หรือลิงก์ลับลง localStorage/sessionStorage
Logout ที่ผู้ใช้สั่งหรือยืนยันออกแล้วทิ้งค่าร่างจะล้างข้อมูลสำรอง การ reload/ปิดแท็บไม่กู้ RAM กลับมา
เมื่อสิทธิ์เปลี่ยน หน้าจอคงค่าร่างแบบอ่านอย่างเดียวและ server ปฏิเสธทุกการเขียนที่ไม่มีสิทธิ์

คำสั่งที่ยังไม่ทราบผลเก็บ request key, version และ payload เดิมแยกต่อฟอร์ม
การ polling หรือการบันทึกอีกฟอร์มไม่เปลี่ยน identity ของคำสั่งนั้น จึงลองใหม่ได้โดยไม่เพิ่มข้อความซ้ำ
เมื่อ conflict ที่ยืนยันได้ ให้ใช้ปุ่มโหลดสถานะล่าสุดแล้วตรวจข้อมูลก่อนบันทึกใหม่ ข้อความร่างยังอยู่

## อีเมลและการสื่อสาร

ทีม ESI รับอีเมลแจ้งเตือนเฉพาะตอนเปิด Ticket ใหม่เมื่อเปิดใช้ CLI worker แล้ว ข้อความมีหมายเลข Ticket
และลิงก์เข้า Admin ที่ต้องเข้าสู่ระบบ คู่มือตั้งค่าอยู่ใน [ขั้นตอนติดตั้ง Chaiyo](chaiyo-production.md)

Worker ส่งงานนอก transaction และใช้ lease เพื่อกัน Scheduled Task สองรอบหยิบงานเดียวกันพร้อมกัน
เมื่อส่งไม่สำเร็จ ระบบรอ 1, 2, 4 และ 8 นาทีตามลำดับและลองสูงสุด 5 ครั้ง `accepted` ระบุว่า SMTP
รับข้อความแล้ว หาก SMTP รับข้อความและ worker หยุดก่อนบันทึกผล อาจเกิดการส่งซ้ำโดยใช้ Message-ID เดิม

การติดตามเรื่องของลูกค้าใช้ manual access link จาก Admin ฟอร์มขอลิงก์ตอบแบบทั่วไปเพื่อรักษาความเป็นส่วนตัว
ของ Ticket คิวสำหรับลูกค้ายังไม่ถูกส่งผ่าน worker นี้

## ผลตรวจรับและไฟล์ส่งมอบ — 17 พฤศจิกายน 2026

- Product browser 45 checks ผ่านด้วย PHP/SQL/Vite แยกในเครื่อง รวมคำตอบขาดหายหลัง COMMIT,
  polling/คำสั่งขนาน, Login ใหม่พร้อมคืน File และ retry แล้วได้ข้อความ/รูปเพียงครั้งเดียว
- TH/EN 375/768/1440px axe/overflow และภาพจริงผ่าน; full audit 30 routes × 4 widths สะอาด
- Typecheck/lint, 72 unit tests, schema 26/domain 70/HTTP 104, auth 190+232 และ Chaiyo 9 ผ่าน
- Full Hosting ZIP ที่แตกแล้วผ่าน 1,414 checks รวม HTTPS/Secure cookie/รูปส่วนตัว/สิทธิ์ Ticket
- `ESI-Service-Ticket-Update.zip` เป็นไฟล์อัปเดต 70 ไฟล์ใหม่/เปลี่ยน ขนาด 1,843,614 bytes
  ตรวจ verified D60 baseline + update แล้วตรง full release ทุกไฟล์ ไม่รวม config/data/uploads จริง
  และไม่ลบ hashed assets เก่า อัปโหลดตาม README ใน ZIP โดยเก็บ private data/config เดิมไว้

แพ็กเกจพร้อมติดตั้ง แต่ยังไม่ได้อัปโหลด application files ขึ้น Hosting หรือเปิดส่งอีเมล
ไม่มีข้อมูลทดสอบจากชุดตรวจเหล่านี้เขียนลง Chaiyo

## เมื่ออัปเดตแล้วมีปัญหา

หยุดรับคำสั่งเขียน Ticket ที่ Hosting ชั่วคราว เก็บ SQL/private files/config/journal ไว้
ย้อนเฉพาะ code ที่เข้ากันได้กับ schema ไม่ DROP ตารางหรือแทนที่ข้อมูลจริงด้วย dev seed
หลัง restore ให้ตรวจ schema, จำนวน Ticket, รูป private, scopes, manual link/revoke และ CSRF
ด้วยข้อมูลที่ได้รับอนุญาต การเปลี่ยน internal key ทำให้ session/CSRF เดิมใช้ไม่ได้
ควรวางแผน logout/ออกสิทธิ์ใหม่ หาก rate-limit file เสียให้ตรวจเฉพาะ cache นี้แยกจาก Ticket data
และสำรองก่อนซ่อม ไม่ reset credentials หรือฐานทั้งหมดเพื่อแก้ error ของไฟล์เดียว
