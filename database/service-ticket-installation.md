# ติดตั้ง Database Service Ticket — D74

เจ้าของอนุมัติ Backend และการสร้างตารางใน `esithcom_website` วันที่ 16 พฤศจิกายน 2026
ต่อจากแบบ D71 เพิ่ม 7 ตารางใหม่ตาม `005_service_ticket_schema.sql` ใช้ `admin_users` เดิม
ไม่สร้าง Database ชื่อใหม่ ไม่แก้บัญชี/รหัสผ่าน/GRANT/ข้อมูล Admin/ผลงาน และไม่เพิ่มข้อมูลตัวอย่าง

## ขอบเขตและการตรวจล่วงหน้า

- ตาราง: `service_tickets`, `ticket_messages`, `ticket_attachments`, `ticket_events`,
  `ticket_notification_outbox`, `ticket_access_tokens`, `ticket_customer_sessions`
- มี FK 17 ชุด รวม composite ownership เพื่อกันรูป/ข้อความ/ประวัติ/คิว/สิทธิ์ข้าม Ticket
- MySQL 5.5-compatible: InnoDB + utf8mb4_unicode_ci, ไม่มี JSON native, CHECK,
  SKIP LOCKED, generated columns, fractional DATETIME หรือ index ยาวเกิน baseline
- การตรวจ Hosting แบบอ่านอย่างเดียววันที่ 16 พฤศจิกายน 2026 ยืนยันฐาน
  `esithcom_website`, MySQL `5.5.44-cll-lve`, `admin_users.id` เป็น INT UNSIGNED
  และเป็น PK บน InnoDB; ตารางใหม่ทั้ง 7 ยังไม่มี และยืนยันสิทธิ์ CREATE จาก grant แล้ว
  แสดงเฉพาะ boolean ไม่พิมพ์ grant เพราะ MySQL รุ่นเก่าอาจใส่ credential hash มาด้วย

## คำสั่งที่ใช้

ใช้ private Chaiyo profile ที่เจ้าของเตรียมไว้แล้วใน `.esi-admin/chaiyo/config.php`
ไม่ใส่ password ใน command line หรือ SQL file และไม่ใช้ credentials ในเอกสารนี้

```powershell
node scripts/service-ticket-schema.mjs check --target=chaiyo
node scripts/service-ticket-schema.mjs apply --target=chaiyo --database=esithcom_website
node scripts/service-ticket-schema.mjs check --target=chaiyo
```

`check` ไม่เขียน Database เปรียบเทียบทุก column/type/null/default/collation/auto-increment
attribute, index/uniqueness/column order และ FK/update/delete rule กับ SQL ที่ version ไว้
ก่อนเขียน runner ยืนยัน host/port/database/user/transport ผ่าน private config เดิม
ต้องมี acknowledgement ของชื่อ Database ตรงกัน และใช้ advisory lock กัน runner ซ้อนกัน

ใช้ CLI นี้แทนการ import SQL ข้ามฐานใน phpMyAdmin เพื่อคง target/drift/partial safeguards
Database ปลายทางเป็นฐานเดียวกับลิงก์ phpMyAdmin ที่เจ้าของระบุ

## การติดตั้งไม่ครบและการรันซ้ำ

DDL ของ MySQL 5.5 commit โดยอัตโนมัติ จึงไม่อ้างว่า rollback ตารางทั้งหมดได้
runner บันทึก metadata ก่อน/หลังและตารางที่สร้างสำเร็จใน private directory
`schema-runs/service-ticket-<run-id>.json` ไม่เก็บข้อมูลแถว/รหัสผ่าน/token
Snapshot เก็บ structure เดิม; การเปรียบเทียบไม่นับตัวเลข AUTO_INCREMENT ที่เปลี่ยนจาก
กิจกรรมปกติของแอป แต่ยังตรวจ schema ส่วนอื่นตามเดิม

- ไม่มีตารางใหม่: สร้างตามลำดับ FK แล้วตรวจทุกตารางใหม่
- มีครบและตรง schema เดิม: ไม่เขียนทับ ไม่สร้างซ้ำ และคืน `created: []`
- มีบางตารางที่ตรง schema: `apply` หยุด ต้องตรวจ journal แล้วระบุ `resume` ชัดเจน
  โดยใช้ flags เดียวกับ `apply`; สร้างเฉพาะตารางที่ยังไม่มี
- พบ schema ที่ไม่ตรง: ทั้ง `apply` และ `resume` หยุดก่อนเขียน ไม่ซ่อม/ALTER/DROP ให้อัตโนมัติ
- หากสิทธิ์/การเชื่อมต่อขัดข้อง: เก็บตารางที่สร้างสำเร็จไว้และตรวจสถานะก่อนลองต่อ

ไม่มี destructive rollback script; ปิด feature/หยุดรับงานเมื่อมีปัญหาแล้วเก็บข้อมูลเดิม
การลบ/เปลี่ยน schema หรือ restore ข้อมูลจริงต้องเป็นงานแยกที่มี backup และคำสั่งเจ้าของ

## ทดสอบแยก

```powershell
node scripts/test-ticket-schema.mjs
```

สร้าง PHP/MariaDB ชุดแยกบน loopback, credentials/port/directory แยก และไม่เขียน bridge
ไม่อ่านหรือใช้ Chaiyo profile ทดสอบ target acknowledgement, absent/partial/refuse/resume,
rerun โดยไม่เปลี่ยนตาราง, schema drift ที่ต้องปฏิเสธ, ownership/unique/FK, binary hashes,
ภาษาไทยและ Unicode นอก BMP พร้อม rollback fixture ให้ทั้ง 7 ตารางว่าง
การ reset ตารางทดสอบมี guard บังคับ local `esi_dev` และ directory ใต้ `schema-tests`
และยอม reset เฉพาะตารางใหม่ที่ว่างเท่านั้น ไม่มีคำสั่ง DROP ใน runner ของ Hosting

## สถานะการติดตั้ง Hosting

สร้างสำเร็จวันที่ 16 พฤศจิกายน 2026 และ `check` หลังสร้างยืนยันทั้ง 7 ตารางตรง schema
บน `esithcom_website` / MySQL `5.5.44-cll-lve`; ทุกตารางมี 0 แถว ณ หลัง migration
ค่า `existingStructuresUnchanged: true` และไม่มีตารางที่ขาด

- Schema SHA-256: `53b2c9bdcd649270b6c3fd66cf590db3ad0be6aa9a5cc3564a4e24d9aa66f49d`
- Private journal run: `20261116-090845-f224682b363db3bb`
- ชุดทดสอบ schema แยกผ่าน 26 PHP checks พร้อม migration safety scenarios ที่ระบุด้านบน

การสร้างตารางไม่ใช่การ deploy PHP/Frontend หรือการเปิดส่งอีเมล; ดูการสำรองไฟล์,
ขอบเขต Dev/Hosting และการกู้คืนใน `service-ticket-backend.md`
