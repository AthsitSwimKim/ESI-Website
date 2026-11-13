# แบบร่าง Database — ESI Service Ticket

**D71 · 13 พฤศจิกายน 2026 · สำหรับตรวจแบบเท่านั้น**

เอกสารนี้เป็นข้อเสนอ ยังไม่อนุมัติให้ติดตั้ง: ไม่ได้เชื่อมต่อ Database, ไม่ได้สร้างตาราง,
ไม่รัน SQL และไม่มี migration ที่นำไปรันได้ในงานรอบนี้

## 1. ภาพรวมที่เสนอ

เพิ่ม **7 ตาราง** และใช้ `admin_users` เดิม รองรับฟอร์มแจ้งปัญหา หน้ารายการ/รายละเอียด,
รูปภาพ, การตอบลูกค้า, บันทึกภายใน, ประวัติ และการแจ้งเตือนอีเมล

| ตาราง                        | เก็บอะไร                                                                 | ความสัมพันธ์หลัก                          |
| ---------------------------- | ------------------------------------------------------------------------ | ----------------------------------------- |
| `service_tickets`            | เรื่องที่แจ้ง + ผู้ติดต่อ ณ วันที่แจ้ง + ระบบ/ผลกระทบ/สถานะ/ผู้รับผิดชอบ | 1 Ticket มีหลายข้อความ/รูป/เหตุการณ์      |
| `ticket_messages`            | ข้อความลูกค้า คำตอบทีม ESI และบันทึกภายใน โดยแยกชนิดชัดเจน               | หลายข้อความอยู่ใน Ticket เดียว            |
| `ticket_attachments`         | ข้อมูลไฟล์รูปและตำแหน่งในพื้นที่ส่วนตัว                                  | รูปของการเปิดเรื่อง หรือของข้อความหนึ่ง   |
| `ticket_events`              | ประวัติคำสั่งและการเปลี่ยนแปลง สำหรับทีมงาน                              | ผูก Ticket, ผู้ทำ และข้อความที่เกี่ยวข้อง |
| `ticket_access_tokens`       | Hash ของลิงก์เข้า Ticket ที่ส่งอีเมล ใช้ครั้งเดียว                       | ผูก Ticket และรอบการส่งอีเมล              |
| `ticket_customer_sessions`   | Session ลูกค้าที่เข้าได้เฉพาะ Ticket นั้น                                | เกิดหลังแลกลิงก์สำเร็จ                    |
| `ticket_notification_outbox` | คิวอีเมล สถานะส่ง การลองใหม่ และการกันงานซ้ำ                             | ผูกเหตุการณ์ของ Ticket                    |

ไม่เพิ่มบัญชีลูกค้า/password, CRM, SLA, หลายผู้รับผิดชอบ หรือระบบรับอีเมลตอบกลับอัตโนมัติในรุ่นแรก
ข้อเสนอคือ **ลูกค้ากดลิงก์ในอีเมล แล้วตอบบนหน้า Ticket** อีเมลเป็นช่องแจ้งเตือน

## 2. แผนผังความสัมพันธ์

```mermaid
erDiagram
  admin_users o|--o{ service_tickets : assigned_to
  admin_users o|--o{ ticket_messages : staff_author
  admin_users o|--o{ ticket_events : staff_actor
  service_tickets ||--o{ ticket_messages : contains
  service_tickets ||--o{ ticket_attachments : owns
  ticket_messages o|--o{ ticket_attachments : attaches
  service_tickets ||--|{ ticket_events : records
  ticket_messages o|--o{ ticket_events : references
  service_tickets ||--o{ ticket_notification_outbox : queues
  ticket_events ||--o{ ticket_notification_outbox : triggers
  ticket_messages o|--o{ ticket_notification_outbox : public_source
  service_tickets ||--o{ ticket_access_tokens : scopes
  ticket_notification_outbox ||--o{ ticket_access_tokens : issues_per_attempt
  service_tickets ||--o{ ticket_customer_sessions : authorizes
  ticket_access_tokens ||--o| ticket_customer_sessions : redeemed_for
```

เส้นทาง FK ไม่เป็นวง: Ticket → ข้อความ/ประวัติ → outbox → access token → customer session
ส่วนไฟล์อ้าง Ticket และข้อความ ใช้ composite FK เพิ่มเพื่อกันอ้างข้อความข้าม Ticket

## 3. สถานะ ระดับผลกระทบ และเลข Ticket

### สถานะการทำงาน

| ค่าใน Database     | แสดงในหน้าจอ    | แนวทางเปลี่ยนสถานะที่เสนอ                                     |
| ------------------ | --------------- | ------------------------------------------------------------- |
| `new`              | รอรับเรื่อง     | เจ้าหน้าที่รับงาน → `in_progress`                             |
| `in_progress`      | กำลังดำเนินการ  | ขอข้อมูลลูกค้า → `waiting_customer`; สรุปผล → `closed`        |
| `waiting_customer` | รอลูกค้าตอบกลับ | ลูกค้าตอบผ่านหน้า Ticket → `in_progress` อัตโนมัติ            |
| `closed`           | ปิดเรื่องแล้ว   | ลูกค้าอ่านได้; เจ้าหน้าที่เปิดกลับพร้อมเหตุผล → `in_progress` |

ข้อเสนอเพิ่มเติม: ปิดจาก `new`/`waiting_customer` ได้เมื่อทีมงานระบุผล/เหตุผลและมีข้อความสรุปที่ลูกค้าเห็น
ไม่ปิดอัตโนมัติเมื่อรอนานจนกว่าจะตกลงนโยบาย ลูกค้าตอบขณะ `new` จะยังเป็น `new`
เรื่องปิดแล้วไม่รับข้อความใหม่ในรุ่นแรก; หากต้องเปิดกลับให้ทีมงานดำเนินการ

### ระดับผลกระทบ

| ค่าใน Database | สีใน UI | ความหมายเดิมจากฟอร์ม   |
| -------------- | ------- | ---------------------- |
| `question`     | เขียว   | สอบถามวิธีใช้งานระบบ   |
| `partial`      | เหลือง  | ใช้งานได้บางส่วน       |
| `unavailable`  | แดง     | ระบบไม่สามารถใช้งานได้ |

เก็บโค้ด ไม่เก็บชื่อสี/ข้อความแปล และไม่ตีความเป็น SLA หรือระยะเวลารับประกันตอบกลับ
การ์ดสรุปนับจาก `service_tickets` ชุดที่ผู้ใช้มีสิทธิ์อ่าน **รวมเรื่องปิดแล้ว** และไม่เปลี่ยนตาม
ตัวกรอง/หน้าเดียวกับหน้ารายการ ไม่ join รูปหรือข้อความก่อน COUNT เพราะอาจนับ Ticket ซ้ำ

### เลขอ้างอิง

เสนอรูปแบบ `ST-2026-000123` โดยเก็บ `ticket_year` และใช้ `id` แบบ AUTO_INCREMENT
API จัดรูปเลขอ้างอิง ไม่ต้องมีตาราง counter หรือคอลัมน์เลขซ้ำ:

- `ticket_year` เป็น ค.ศ. ตาม Asia/Bangkok ณ ตอนเปิดเรื่อง และห้ามแก้ย้อนหลัง เช่นเดียวกับ `id`
- เลขลำดับเป็น ID รวมทั้งระบบ **ไม่รีเซ็ตทุกปี** เติมศูนย์ขั้นต่ำ 6 หลักและไม่ตัดเลขที่ยาวกว่า
- ยอมรับเลขข้ามจาก transaction ที่ล้มเหลว ไม่ใช้ `MAX(id)+1`
- ค้นด้วยเลขเต็มให้แยก year/id แล้วตรวจทั้งสองค่า ส่ง BIGINT ไป React เป็น string เสมอ
- เลขอ้างอิงช่วยค้นหาเท่านั้น ไม่ใช่รหัสลับสำหรับอ่านข้อมูล

ถ้าต้องการรีเซ็ตลำดับทุกปี ต้องเปลี่ยนแบบโดยเพิ่มตาราง sequence ต่อปีและ row lock ก่อน implementation

## 4. รายละเอียด Field

สัญลักษณ์: **PK** คีย์หลัก · **FK** อ้างตารางอื่น · **UQ** ไม่ซ้ำ · **NULL** ว่างได้
ID ใหม่ใช้ `BIGINT UNSIGNED`; FK เจ้าหน้าที่ใช้ `INT UNSIGNED` ให้ตรง `admin_users.id` เดิม
เวลาใช้ `DATETIME` ที่ PHP ส่งเป็น UTC และแสดงผลด้วย Asia/Bangkok

### 4.1 service_tickets — ข้อมูลหลักของเรื่อง

| Field                     | ชนิดที่เสนอ        | กติกา/หน้าที่                                                              |
| ------------------------- | ------------------ | -------------------------------------------------------------------------- |
| `id`                      | BIGINT UNSIGNED    | PK, AUTO_INCREMENT                                                         |
| `ticket_year`             | SMALLINT UNSIGNED  | ค.ศ. ไทยตอนเปิดเรื่อง; immutable                                           |
| `contact_name`            | VARCHAR(120)       | ชื่อผู้แจ้ง snapshot ตามฟอร์ม                                              |
| `company_name`            | VARCHAR(180)       | บริษัท/หน่วยงาน snapshot                                                   |
| `contact_email`           | VARCHAR(254)       | อีเมลผู้รับลิงก์; ไม่สร้าง customer account                                |
| `contact_phone`           | VARCHAR(40)        | เบอร์ติดต่อ ตามฟอร์ม                                                       |
| `site_name`               | VARCHAR(180), NULL | หน้างาน/สถานที่ติดตั้ง                                                     |
| `system_slug`             | VARCHAR(64), ASCII | slug จาก service data เดิม หรือ `other`; PHP ตรวจ allowed values           |
| `impact`                  | ENUM               | `question`, `partial`, `unavailable`                                       |
| `status`                  | ENUM               | `new`, `in_progress`, `waiting_customer`, `closed`                         |
| `subject`                 | VARCHAR(180)       | หัวข้อ ตาม limit UI                                                        |
| `description`             | TEXT               | รายละเอียดเริ่มต้น; PHP จำกัด 5,000 ตัวอักษรตาม UI                         |
| `assigned_to`             | INT UNSIGNED, NULL | FK → admin_users; หนึ่งผู้รับผิดชอบหลัก                                    |
| `contact_verified_at`     | DATETIME, NULL     | ยืนยันการครอบครองอีเมลผ่านลิงก์แล้วเมื่อใด                                 |
| `access_version`          | INT UNSIGNED       | เริ่ม 1; เพิ่มเมื่อเพิกถอนสิทธิ์ลูกค้าทั้งเรื่อง                           |
| `lock_version`            | INT UNSIGNED       | เริ่ม 0; กันทีมงานแก้ข้อมูลเก่าทับข้อมูลใหม่                               |
| `created_at`              | DATETIME           | เวลาเปิดเรื่อง; immutable                                                  |
| `updated_at`              | DATETIME           | กิจกรรมล่าสุดฝั่งทีมงาน รวมบันทึกภายใน                                     |
| `last_public_activity_at` | DATETIME           | กิจกรรมล่าสุดที่ลูกค้ามีสิทธิ์เห็น                                         |
| `closed_at`               | DATETIME, NULL     | เวลาปิดรอบล่าสุด; เปิดกลับแล้วล้างค่านี้                                   |
| `closed_by`               | INT UNSIGNED, NULL | FK → admin_users ผู้ปิด; ประวัติเดิมยังอยู่ใน events                       |
| `intake_key_hash`         | BINARY(32)         | UQ; กันส่งฟอร์มเดิมซ้ำ                                                     |
| `intake_fingerprint`      | BINARY(32)         | Hash ของข้อมูลที่ผ่าน validation; key เดิมกับ payload ต่างกันต้อง conflict |

เก็บข้อมูลผู้ติดต่อเป็น snapshot ต่อเรื่อง เพื่อให้ข้อมูลย้อนหลังไม่เปลี่ยนตาม CRM/รายชื่ออื่น
รุ่นแรกไม่เปิดแก้อีเมลผู้แจ้งโดยตรง หากจะเพิ่มในอนาคตต้องยืนยันใหม่, เพิ่ม access_version,
เพิกถอน links/sessions เดิม และยกเลิก outbox ผู้รับเดิมใน transaction เดียว

### 4.2 ticket_messages — บทสนทนาและบันทึกภายใน

| Field                  | ชนิดที่เสนอ        | กติกา/หน้าที่                                                    |
| ---------------------- | ------------------ | ---------------------------------------------------------------- |
| `id`                   | BIGINT UNSIGNED    | PK                                                               |
| `ticket_id`            | BIGINT UNSIGNED    | FK → service_tickets                                             |
| `message_type`         | ENUM               | `customer_message`, `staff_reply`, `internal_note`               |
| `author_admin_id`      | INT UNSIGNED, NULL | FK → admin_users; ต้องมีสำหรับ staff_reply/internal_note         |
| `author_name_snapshot` | VARCHAR(160)       | ชื่อแสดงผล ณ เวลาส่ง; server เป็นผู้กำหนด                        |
| `body`                 | TEXT               | เนื้อหา plain text; เสนอสูงสุด 5,000 ตัวอักษรต่อข้อความ          |
| `request_key_hash`     | BINARY(32)         | UQ ร่วมกับ ticket_id; child-key ของคำสั่ง + ชนิด/slot ของข้อความ |
| `request_fingerprint`  | BINARY(32)         | ผูกชนิด/ผู้เขียน/เนื้อหา/รายการรูปกับคำสั่งเดิม                  |
| `created_at`           | DATETIME           | เวลาเพิ่มข้อความ                                                 |

ใช้ message_type ตัวเดียวแทน visibility ซ้ำซ้อน: customer_message/staff_reply คือข้อความที่ลูกค้าเห็น
internal_note คือบันทึกทีมงาน ห้ามเปลี่ยนชนิดย้อนหลัง รุ่นแรกข้อความเป็น append-only ไม่แก้ทับ
รายละเอียดเริ่มต้นเก็บใน tickets.description จึงไม่ทำสำเนาเนื้อหาเดียวกันเป็นข้อความแรกอีกแถว

Customer endpoint บังคับชนิด customer_message เอง ไม่รับ author/visibility จาก browser
ข้อความหลังเปิดเรื่องต้องมีข้อความที่ไม่ใช่ช่องว่างหรือรูปพร้อมใช้งานอย่างน้อยหนึ่งรูป
ไม่ผูกผู้เขียนกับ FK customer session เพื่อให้ล้าง credential ที่หมดอายุได้โดยประวัติธุรกิจไม่หาย

### 4.3 ticket_attachments — รูปแนบส่วนตัว

| Field                  | ชนิดที่เสนอ                | กติกา/หน้าที่                                                            |
| ---------------------- | -------------------------- | ------------------------------------------------------------------------ |
| `id`                   | BIGINT UNSIGNED            | PK                                                                       |
| `ticket_id`            | BIGINT UNSIGNED            | FK → service_tickets                                                     |
| `message_id`           | BIGINT UNSIGNED, NULL      | NULL = รูปตอนเปิดเรื่อง; มีค่า = รูปของข้อความนั้น                       |
| `storage_key`          | VARCHAR(191), ASCII binary | UQ; ชื่อ/relative key ที่ server สร้าง ไม่ใช่ path จากผู้ใช้             |
| `original_name`        | VARCHAR(255)               | ชื่อแสดงผล; ไม่ใช้เป็น path หรือ raw HTTP header                         |
| `mime_type`            | VARCHAR(50), ASCII         | ชนิดจริงหลังตรวจ/ถอดรหัสภาพ                                              |
| `byte_size`            | INT UNSIGNED               | ขนาดไฟล์จริง                                                             |
| `pixel_width`          | INT UNSIGNED               | ความกว้างภาพจริง                                                         |
| `pixel_height`         | INT UNSIGNED               | ความสูงภาพจริง                                                           |
| `sha256`               | BINARY(32)                 | ตรวจความสมบูรณ์; ไม่เป็น public access key และไม่ deduplicate ข้ามลูกค้า |
| `uploaded_by_admin_id` | INT UNSIGNED, NULL         | FK → admin_users; NULL สำหรับการอัปโหลดของลูกค้า                         |
| `file_state`           | ENUM                       | `ready`, `unavailable`; เปิดให้ดูเฉพาะ ready และไฟล์ที่ยังมีจริง         |
| `created_at`           | DATETIME                   | เวลาแนบรูป                                                               |

เก็บรูปเป็นไฟล์นอก web root ไม่ใช้ BLOB/base64 หรือ media_files/public project uploads เดิม
รองรับ JPG/PNG/WebP สูงสุด 5 รูปต่อการเปิดเรื่อง/ต่อข้อความ รูปละ 5 MB ตามแนวทาง UI เดิม
บันทึกภายในแนบรูปได้ แต่รูปนั้นต้องรับสิทธิ์ internal ตามข้อความแม่

### 4.4 ticket_events — ประวัติสำหรับทีมงาน

| Field                 | ชนิดที่เสนอ           | กติกา/หน้าที่                                                            |
| --------------------- | --------------------- | ------------------------------------------------------------------------ |
| `id`                  | BIGINT UNSIGNED       | PK                                                                       |
| `ticket_id`           | BIGINT UNSIGNED       | FK → service_tickets                                                     |
| `message_id`          | BIGINT UNSIGNED, NULL | อ้างข้อความที่เกิดจากคำสั่งนี้ได้                                        |
| `actor_kind`          | ENUM                  | `customer`, `admin`, `system`                                            |
| `actor_admin_id`      | INT UNSIGNED, NULL    | FK → admin_users เมื่อผู้ทำเป็น admin                                    |
| `actor_name_snapshot` | VARCHAR(160)          | ชื่อแสดงผล ณ เวลาทำรายการ                                                |
| `event_type`          | VARCHAR(40), ASCII    | เช่น created/updated/customer_replied/access_verified; PHP allowlist     |
| `details_json`        | TEXT                  | JSON ที่ PHP ตรวจแล้ว: ก่อน/หลังสถานะ ผู้รับผิดชอบ และ IDs ที่เกี่ยวข้อง |
| `request_key_hash`    | BINARY(32)            | UQ ร่วม ticket_id; receipt ของคำสั่ง ไม่ใช่ credential                   |
| `request_fingerprint` | BINARY(32)            | รับประกันว่า retry ของคำสั่งเดิมมี payload เดิม                          |
| `created_at`          | DATETIME              | เวลาเกิดเหตุการณ์                                                        |

หนึ่ง business command มี event receipt หนึ่งแถว; การเปลี่ยนหลาย field อยู่ใน details ของ event เดียว
สร้างข้อความ/เปลี่ยนสถานะ/มอบหมาย/เพิ่มประวัติให้ commit ร่วมกัน ไม่ทำสำเนา body รูปหรือข้อมูลลับลง log
ไม่แก้ admin_events เดิมที่รองรับ auth/project; ticket_events เป็นประวัติส่วนนี้โดยเฉพาะ
ตารางนี้ไม่ออกทาง customer API และไม่รับรองว่าผู้มีสิทธิ์แก้ Database โดยตรงแก้ log ไม่ได้

### 4.5 ticket_access_tokens — ลิงก์เฉพาะ Ticket

| Field             | ชนิดที่เสนอ       | กติกา/หน้าที่                                |
| ----------------- | ----------------- | -------------------------------------------- |
| `id`              | BIGINT UNSIGNED   | PK                                           |
| `ticket_id`       | BIGINT UNSIGNED   | FK → service_tickets                         |
| `outbox_id`       | BIGINT UNSIGNED   | FK → ticket_notification_outbox              |
| `attempt_no`      | SMALLINT UNSIGNED | UQ ร่วมกับ outbox_id; หนึ่ง grant ต่อรอบส่ง  |
| `token_hash`      | BINARY(32)        | UQ; SHA-256 ของ token สุ่มอย่างน้อย 32 bytes |
| `recipient_email` | VARCHAR(254)      | ผู้รับที่ server กำหนดจาก contact ของ Ticket |
| `access_version`  | INT UNSIGNED      | ต้องตรง version ปัจจุบันของ Ticket           |
| `created_at`      | DATETIME          | เวลาออกลิงก์                                 |
| `expires_at`      | DATETIME          | หมดอายุไม่เกิน deadline ของ notification     |
| `used_at`         | DATETIME, NULL    | แลกเป็น session แล้ว; ใช้ซ้ำไม่ได้           |
| `revoked_at`      | DATETIME, NULL    | ยกเลิกสิทธิ์ก่อนหมดอายุ                      |

ไม่เก็บ raw token หรือ URL ที่มี secret ใน Database/log/outbox สร้างลิงก์จากโดเมน HTTPS
ใน config ที่เชื่อถือได้ ไม่ใช้ Host header ที่ผู้เรียกส่งมา Worker ออก token ใหม่ต่อ attempt
และถือ raw token เฉพาะใน memory จนส่งอีเมล ไม่จำเป็นต้องเก็บ secret payload ในคิว

### 4.6 ticket_customer_sessions — สิทธิ์ลูกค้าเฉพาะเรื่อง

| Field                | ชนิดที่เสนอ     | กติกา/หน้าที่                                          |
| -------------------- | --------------- | ------------------------------------------------------ |
| `id`                 | BIGINT UNSIGNED | PK                                                     |
| `ticket_id`          | BIGINT UNSIGNED | FK → service_tickets                                   |
| `access_token_id`    | BIGINT UNSIGNED | UQ + FK → ticket_access_tokens; grant ใช้ได้ครั้งเดียว |
| `session_token_hash` | BINARY(32)      | UQ; hash ของ cookie secret ไม่ใช้ admin_sessions       |
| `csrf_token_hash`    | BINARY(32)      | Hash ของ CSRF ที่ผูก session                           |
| `access_version`     | INT UNSIGNED    | ต้องตรง version ปัจจุบันของ Ticket                     |
| `created_at`         | DATETIME        | เวลาเริ่ม session                                      |
| `last_seen_at`       | DATETIME        | ตรวจ idle timeout                                      |
| `expires_at`         | DATETIME        | absolute expiry ไม่เลื่อนไปเรื่อย ๆ                    |
| `revoked_at`         | DATETIME, NULL  | Logout/เพิกถอน                                         |

เสนอ cookie HttpOnly + Secure + SameSite=Lax, host-only และ path ต่อ Ticket เช่น
`/api/service-ticket/customer/ST-2026-000123/` เพื่อเปิดหลาย Ticket คนละแท็บได้
ทุก customer endpoint และรูปใช้ prefix ของ Ticket เดียวกัน ไม่ใช้ localStorage เก็บ secret

ใช้แนวทาง CSRF ผูก session แบบที่ Admin เดิมใช้อยู่ แต่แยก namespace/key:
server derive CSRF ด้วย HMAC จาก session secret และ private key จึงคืน CSRF เดิมหลัง reload ได้
ตรวจ hash ที่เก็บและตรวจ CSRF ทุกคำสั่งเขียน ไม่ rotate จนทำให้แท็บอื่นใช้ไม่ได้จากการอ่าน session
ล้าง session ที่หมดอายุก่อนล้าง access-token parent; messages ไม่ FK เข้าหา credentials เหล่านี้

### 4.7 ticket_notification_outbox — คิวอีเมลและ retry

| Field                      | ชนิดที่เสนอ                  | กติกา/หน้าที่                                                     |
| -------------------------- | ---------------------------- | ----------------------------------------------------------------- |
| `id`                       | BIGINT UNSIGNED              | PK                                                                |
| `ticket_id`                | BIGINT UNSIGNED              | FK → service_tickets                                              |
| `event_id`                 | BIGINT UNSIGNED              | FK → ticket_events                                                |
| `message_id`               | BIGINT UNSIGNED, NULL        | ข้อความต้นทาง; ถ้าส่งลูกค้าต้องเป็น public type เท่านั้น          |
| `recipient_kind`           | ENUM                         | `customer`, `team`                                                |
| `recipient_email`          | VARCHAR(254)                 | ที่อยู่ผู้รับ snapshot; ไม่เก็บเป็น index ยาว                     |
| `recipient_access_version` | INT UNSIGNED, NULL           | Customer ต้องตรง Ticket; team ไม่ออกลิงก์ลูกค้า                   |
| `template_code`            | VARCHAR(40), ASCII           | เช่น ticket_received/staff_replied/ticket_closed/access_link      |
| `dedupe_hash`              | BINARY(32)                   | UQ; event + recipient_kind + ผู้รับ + template                    |
| `delivery_state`           | ENUM                         | `pending`, `processing`, `accepted`, `failed`, `cancelled`        |
| `attempts`                 | SMALLINT UNSIGNED            | จำนวนรอบที่ claim งานแล้ว                                         |
| `available_at`             | DATETIME                     | เริ่มส่ง/ลองใหม่ได้เมื่อใด                                        |
| `lease_owner`              | CHAR(32), ASCII binary, NULL | Nonce สุ่มใหม่ทุก claim ไม่ใช่ worker ID คงที่/secret เข้า Ticket |
| `locked_until`             | DATETIME, NULL               | lease หมดอายุให้กู้คืนงานได้                                      |
| `access_deadline_at`       | DATETIME, NULL               | deadline คงที่ของกลุ่มลิงก์; retry ไม่ต่ออายุออกไป                |
| `last_error_code`          | VARCHAR(64), ASCII, NULL     | รหัสที่กรองแล้ว ไม่เก็บรหัสผ่าน/URL ลับ/ข้อความ exception ดิบ     |
| `created_at`               | DATETIME                     | เวลา enqueue                                                      |
| `accepted_at`              | DATETIME, NULL               | ผู้ให้บริการอีเมลรับคำขอส่งแล้ว ไม่ได้แปลว่าถึง inbox/อ่านแล้ว    |

Admin users เดิมยังไม่มี field อีเมล รุ่นแรกเสนอส่งเตือนทีมไปกล่องกลางที่เจ้าของกำหนด
ไม่เดาอีเมลจาก username และยังไม่เพิ่มตารางอีเมลเจ้าหน้าที่รายคน

## 5. คีย์ ความสัมพันธ์ และ Index

| ตาราง                      | Index หลักที่เสนอ                                                                                                                                                                      |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| service_tickets            | PK(id), UQ(intake_key_hash), (created_at,id), (status,created_at,id), (impact,created_at,id), (system_slug,created_at,id), (assigned_to,created_at,id), FK index ของ closed_by         |
| ticket_messages            | PK(id), UQ(id,ticket_id), UQ(ticket_id,request_key_hash), (ticket_id,message_type,created_at,id), index author_admin_id                                                                |
| ticket_attachments         | PK(id), UQ(storage_key), (ticket_id,message_id,id), (message_id,ticket_id), index uploaded_by_admin_id                                                                                 |
| ticket_events              | PK(id), UQ(id,ticket_id), UQ(ticket_id,request_key_hash), (ticket_id,created_at,id), (message_id,ticket_id), index actor_admin_id                                                      |
| ticket_notification_outbox | PK(id), UQ(id,ticket_id), UQ(dedupe_hash), (delivery_state,available_at,id), (delivery_state,locked_until,id), (ticket_id,created_at,id), (event_id,ticket_id), (message_id,ticket_id) |
| ticket_access_tokens       | PK(id), UQ(id,ticket_id), UQ(token_hash), UQ(outbox_id,attempt_no), (outbox_id,ticket_id), (ticket_id,created_at,id), (expires_at,id)                                                  |
| ticket_customer_sessions   | PK(id), UQ(session_token_hash), UQ(access_token_id), (access_token_id,ticket_id), (ticket_id,expires_at,id), (expires_at,id)                                                           |

Composite ownership FK ที่ต้องกำหนดใน DDL ภายหลัง:

- attachments.(message_id,ticket_id) → messages.(id,ticket_id)
- events.(message_id,ticket_id) → messages.(id,ticket_id)
- outbox.(event_id,ticket_id) → events.(id,ticket_id)
- outbox.(message_id,ticket_id) → messages.(id,ticket_id)
- access_tokens.(outbox_id,ticket_id) → outbox.(id,ticket_id)
- customer_sessions.(access_token_id,ticket_id) → access_tokens.(id,ticket_id)

ทุกตารางลูกยังมี FK ticket_id → service_tickets แยก แม้ FK ที่ message_id เป็น NULL จะไม่ตรวจ parent message
ใช้ ON DELETE RESTRICT เป็นค่าเริ่มต้นเพื่อไม่ลบธุรกิจ/ประวัติตามกันโดยไม่ตั้งใจ; ลำดับ purge ให้กำหนดเมื่ออนุมัติ retention
FK กันผูกผิดเรื่อง ไม่ได้แทนการตรวจสิทธิ์ผู้เรียกต่อ Ticket

เลขอ้างอิงค้นตรงด้วย PK; ค้นชื่อ/หัวข้อ/บริษัทใช้ LIKE แบบ bound parameters ในรุ่นแรก
substring search อาจ scan แม้มี index ตัวกรอง จึงไม่สัญญาว่า index นี้ทำให้ค้นทุกคำได้เร็ว
ไม่ใช้ InnoDB FULLTEXT/JSON index ใน baseline นี้ และยังไม่ทำตารางยอดสรุปแยก

## 6. ลูกค้าตอบกลับอย่างไร

1. ลูกค้าส่งฟอร์ม → สร้าง Ticket สถานะ new, รูปเริ่มต้น, event และคิวอีเมลใน transaction เดียว
2. หน้ารับเรื่องบอกว่าสร้าง Ticket แล้ว; ไม่อ้างว่าส่งอีเมลถึงแล้วเมื่อเพิ่งเข้าคิว
3. Worker ส่งลิงก์เฉพาะเรื่องไปยังอีเมลผู้แจ้ง ไม่แนบบันทึกภายใน/ไฟล์ส่วนตัวในอีเมล
4. เสนอลิงก์แบบ fragment เก็บ token ชั่วคราวใน memory แล้วล้าง URL; ลูกค้าต้องกดยืนยันเปิดเรื่อง
5. POST แลกลิงก์ → ตรวจ hash/expiry/recipient/access_version/used_at/revoked_at → consume grant และสร้าง session ใน transaction เดียว
6. ไม่ consume token จาก GET หรือจากการโหลด JavaScript อัตโนมัติ เพราะตัวสแกนอีเมลอาจเปิดก่อนลูกค้า
7. ลูกค้าเห็นรายละเอียดและเฉพาะ customer_message/staff_reply พร้อมรูปที่ตนมีสิทธิ์ดู แล้วตอบ/แนบรูปได้
8. ถ้าสถานะ waiting_customer ให้ข้อความและสถานะใหม่ in_progress commit พร้อมกัน; closed อ่านอย่างเดียวตามข้อเสนอ

อีเมลที่ผู้กรอกระบุยังไม่ถือว่ายืนยันจนแลกลิงก์สำเร็จ contact_verified_at แยกจาก status
ถ้าอีเมลไม่ถูกต้อง/ส่งล้มเหลว Ticket ยังอยู่ให้ทีมงานตรวจและติดต่อทางข้อมูลที่มี
ลิงก์ใช้แล้ว/หมดอายุแต่ไม่มี session ให้ขอลิงก์ใหม่ คำตอบของฟอร์มขอลิงก์ต้องไม่เปิดเผยว่าพบ Ticket/อีเมลหรือไม่
เลข Ticket + อีเมลใช้ขอส่งลิงก์ได้ แต่ไม่ใช้เป็นหลักฐานสิทธิ์อ่านข้อมูล

## 7. ขอบเขตข้อมูลและสิทธิ์

| ผู้ใช้              | ข้อมูล/คำสั่งที่เสนอ                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------- |
| admin               | อ่าน/จัดการทุก Ticket, มอบหมาย, เปลี่ยนสถานะ/ผลกระทบ, ตอบลูกค้า, บันทึกภายใน, เพิกถอนสิทธิ์ |
| editor              | ข้อเสนอเริ่มต้น: อ่าน/ตอบ/ทำงานเฉพาะ Ticket ที่ได้รับมอบหมาย; ไม่มอบหมายให้ผู้อื่น          |
| ลูกค้าที่มี session | เฉพาะ Ticket ที่ผูก session; ดู/ตอบ public messages และรูปที่ตรวจสิทธิ์แล้ว                 |
| ผู้ไม่ยืนยัน        | ส่งฟอร์ม/ขอลิงก์/ยืนยันลิงก์; อ่านรายละเอียดด้วยเลข Ticket อย่างเดียวไม่ได้                 |

สิทธิ์ editor ยังเป็นข้อเสนอให้เจ้าของยืนยัน ยอดสรุปต้องใช้ scope เดียวกับรายการที่ผู้ใช้นั้นมีสิทธิ์อ่าน
ห้ามส่ง internal notes/events มาให้ browser ลูกค้าแล้วซ่อนด้วย React ต้อง whitelist ฝั่ง server ตั้งแต่ query/serializer
รวมถึง download/thumbnail/export/email ไม่ใช่ตรวจเฉพาะหน้าแสดงข้อความ

Customer DTO ไม่ส่ง lock_version/updated_at ที่เปลี่ยนจากงานภายใน, actor IDs, private storage_key,
outbox errors หรือ credential hashes ใช้ last_public_activity_at สำหรับเวลาที่ลูกค้าเห็น
เก็บสถานะไฟล์และอีเมลคนละเรื่องกับสถานะงาน ไม่ใช้ส่งเมลไม่ผ่านไปเปลี่ยน Ticket เป็นปิดแล้ว

## 8. Transaction และการส่งซ้ำ

- ทุกการเปลี่ยนงาน lock แถว Ticket ก่อน ตรวจสถานะล่าสุด แล้วค่อย messages/files/events/outbox ตามลำดับคงที่
- Admin update ต้องตรง lock_version เดิม; ไม่ตรงคืน conflict และให้ UI เก็บค่าร่างไว้
- ลูกค้าตอบใช้สถานะล่าสุดใต้ row lock ไม่ต้องรับ lock_version ที่รวมกิจกรรมภายในจากลูกค้า
- ใช้ request key จากคำสั่งเดิมและ fingerprint กันกดซ้ำ/เครือข่ายขาด key เดิม+payload เดิมคืนผลเดิม; ต่าง payload คืน conflict
- Event receipt หนึ่งแถวต่อคำสั่งรวมรายการเปลี่ยนทั้งหมด จึงใช้ UQ(ticket_id,request_key_hash) ได้
- ถ้าคำสั่งเดียวมีทั้ง staff_reply และ internal_note ให้ derive child-key ของแต่ละข้อความ
  จาก command-key + message_type + slot ที่คงที่; events ยังใช้ command-key เดียวเป็น receipt
  จึงไม่ติด unique ของ messages และตรวจ fingerprint ของคำสั่งรวมก่อน retry
- Ticket/ข้อความ/รูป metadata/event/คิวแจ้งเตือน commit หรือ rollback ร่วมกัน และเพิ่ม version สำหรับ business mutation
- การตอบพร้อมปิดเรื่องต้องตัดสินภายใต้ Ticket lock เดียวกัน ถ้าปิดก่อนแล้ว reply มาทีหลังให้ conflict โดยไม่ทิ้งค่าร่าง
- แจ้งเจ้าหน้าที่ปิดเรื่องต้องมี public summary พร้อมผล/เหตุผล; เปิดกลับต้องมีเหตุผลลงประวัติ

## 9. ไฟล์และอีเมล: สิ่งที่ transaction SQL อย่างเดียวไม่ครอบคลุม

### รูปแนบ

ตรวจชนิด/เนื้อหา/ขนาด/พิกเซลและถอดรหัสภาพได้จริงก่อนยอมรับ รองรับเฉพาะสามชนิดใน UI
ไม่รับ URL ภายนอกมาให้ server ไปดาวน์โหลด ไม่รับ path จากลูกค้า และไม่นำไฟล์ Ticket ไปเผยแพร่เป็น project media
เขียนไฟล์ที่ตรวจแล้วใน private storage ก่อน commit metadata; ถ้า DB rollback อาจมี orphan file
ให้มี cleanup หลังช่วงผ่อนผันและตรวจว่าไม่มี row อ้างก่อนลบ ไม่ลบตามเวลาล้วน
ถ้าไฟล์หายหลัง commit ให้แจ้ง unavailable แทนส่ง success ปลอม

API เปิดรูปต้องตรวจ session → Ticket → parent message type → file_state/ไฟล์จริงทุกครั้ง
รูป message_id=NULL คือรูปตอนเปิดเรื่อง ไม่ใช่ช่อง bypass สิทธิ์; รูปของ internal_note ห้ามออก customer endpoint
ตอบด้วย MIME ที่ตรวจแล้ว, nosniff และ private/no-store ไม่คืน public URL หรือ storage_key ให้ลูกค้า
สำรอง Database พร้อม private files ให้สอดคล้องกัน การลบ/retention รอข้อกำหนดเจ้าของ

### คิวแจ้งเตือน

Worker claim งานด้วย transaction สั้น/row lock หรือ atomic lease แล้ว commit ก่อนส่ง SMTP
ไม่ถือ SQL transaction ค้างระหว่างส่งอีเมล ไม่ใช้ SKIP LOCKED ใน baseline นี้
lease_owner เป็น nonce สุ่มใหม่ทุก claim; ออก grant และ ack/fail ต้องตรวจทั้ง lease_owner
และ attempt_no/lease ที่ยังใช้ได้ ห้าม worker เก่าเขียนทับ worker ที่รับงานต่อ
หลัง claim commit ค่อยเปิด transaction ใหม่เพื่อ lock Ticket ก่อน outbox ตรวจ lease/access_version ซ้ำ
แล้วสร้าง grant ของ attempt ปัจจุบันก่อน commit จึงส่ง SMTP ภายนอก transaction

เสนอสูงสุด 5 attempts ต่อ notification พร้อม backoff และ deadline ลิงก์ 24 ชั่วโมงนับจากสร้างงาน
แต่ละ attempt ออก grant ใหม่ hash-only; grants เก่าที่อาจส่งถึงแล้วไม่ถูก revoke เงียบ ๆ เพื่อ retry
จำนวน grants ต่อ job ไม่เกินจำนวน attempts และ expiry ทุก grant ไม่เกิน deadline เดิม
หากหมดอายุ/ครบโควตาให้ failed และแจ้งทีมงาน; การขอส่งใหม่เป็น notification ใหม่ที่ถูก rate-limit

หาก SMTP รับแล้วแต่ worker ล่มก่อน ack อาจส่งอีเมลซ้ำตอน retry จึงเป็น at-least-once
dedupe_hash กันสร้าง job ซ้ำ แต่ไม่รับรอง exactly-once ในกล่องอีเมลหรือว่าลูกค้าอ่านแล้ว
pending/processing/accepted/failed/cancelled ต้องแสดงตามจริง และไม่อ้างว่า queued = delivered
เมื่อ access_version เปลี่ยน ต้องยกเลิกคิวผู้รับเดิมและเพิกถอน grants/sessions; worker ตรวจ version ก่อนออกลิงก์

## 10. ความเข้ากันได้กับระบบเดิม

อิง MySQL 5.5.44 ที่บันทึกไว้ใน repo ไม่ได้ตรวจ Hosting ใหม่ในงานนี้ ใช้ InnoDB + utf8mb4_unicode_ci
และ technical identifiers แบบ ASCII/binary ออกแบบ index สั้นภายใต้ขอบเขตเดิม และจับชนิด FK ให้ตรงกัน
การ lock เพื่อแก้ค่าต้องอยู่ใน transaction ตาม [MySQL 5.5 InnoDB manual](https://docs.oracle.com/cd/E19957-01/mysql-refman-5.5/storage-engines.html)

ไม่ใช้ native JSON, generated columns, DATETIME(6), automatic DATETIME defaults,
InnoDB FULLTEXT หรือ SKIP LOCKED; JSON metadata เป็น TEXT ที่ PHP validate
ไม่ฝากกฎ author/type/จำนวนไฟล์/สถานะกับ CHECK ซึ่ง baseline เดิมไม่บังคับ
native JSON ถูกเพิ่มภายหลังใน [MySQL 5.7.8 release notes](https://dev.mysql.com/doc/relnotes/mysql/5.7/en/news-5-7-8.html)
รายละเอียด syntax เดิมอยู่ใน [MySQL 5.5 SQL reference](https://docs.oracle.com/cd/E19957-01/mysql-refman-5.5/sql-syntax.html)

PHP เดิมรองรับการสุ่ม secret ด้วย [random_bytes](https://www.php.net/manual/en/function.random-bytes.php)
และตรวจ secret แบบเทียบเวลาปลอดภัยด้วย [hash_equals](https://www.php.net/manual/en/function.hash-equals.php)
ไม่มี raw access/session tokens หรือรหัสผ่านใน Git/เอกสารตัวอย่าง

## 11. สิ่งที่ต้องตกลงก่อนเริ่มสร้าง

| เรื่อง        | ข้อเสนอเริ่มต้น                                                       | สถานะ       |
| ------------- | --------------------------------------------------------------------- | ----------- |
| ลูกค้าตอบกลับ | ผ่านลิงก์เฉพาะ Ticket ทางอีเมล ไม่สมัครบัญชี ไม่ parse inbound email  | รอตรวจแบบ   |
| อายุสิทธิ์    | ลิงก์ single-use 24 ชม.; session สูงสุด 7 วัน/idle 24 ชม.; เพิกถอนได้ | รอยืนยัน    |
| เรื่องปิดแล้ว | ลูกค้าอ่านได้ ทีมงานเปิดกลับพร้อมเหตุผล                               | รอยืนยัน    |
| สิทธิ์ editor | เฉพาะเรื่องที่ได้รับมอบหมาย; admin ดูแลทั้งหมด                        | รอยืนยัน    |
| เลข Ticket    | ST-YYYY-globalID ไม่รีเซ็ตเลขทุกปี                                    | รอยืนยัน    |
| ส่งอีเมลจริง  | เลือก SMTP/provider, กล่องกลางทีมงาน, ตรวจ cron/worker บน Hosting     | ยังไม่กำหนด |
| เก็บ/ลบข้อมูล | กำหนดอายุ Ticket/ข้อความ/รูป/credentials/backup และขั้นตอน purge      | ยังไม่กำหนด |

ก่อนลงมือจริงต้องจัดทำ migration/verification/rollback plan ของชุดใหม่และทดสอบในฐานแยกที่ได้รับอนุญาต
รวมการส่งซ้ำ, ข้ามสิทธิ์ Ticket/รูป, internal note leakage, หมดอายุ/เพิกถอน, concurrent reply/close,
mail retry/crash และไฟล์หาย **ขั้นตอนเหล่านี้ยังไม่ได้รันในงานออกแบบนี้**
