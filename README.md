# 🤖 Discord Event / RSVP Bot (Real-time Buttons & Raspberry Pi 24/7 Guide)

บอท Discord สำหรับสร้างกิจกรรม/เช็กชื่อผู้เข้าร่วม (RSVP) ผ่าน Slash Command `/event` พร้อมระบบปุ่มกด 🟢 เข้าร่วม / 🔴 ถอนตัว / 🔒 ปิดรับสมัคร และอัปเดต Embed รายชื่อกับจำนวนคนแบบ Real-time!

---

## 📌 1. การเตรียมการบน Discord Developer Portal

1. เข้าไปที่ [Discord Developer Portal](https://discord.com/developers/applications)
2. คลิก **New Application** ตั้งชื่อบอทของคุณ
3. **ดึง Client ID**: 
   - ไปที่เมนู **General Information** -> คัดลอก **APPLICATION ID** (นำไปใส่ใน `.env` ตรง `CLIENT_ID`)
4. **ดึง Bot Token**:
   - ไปที่เมนู **Bot** -> คลิก **Reset Token** -> คัดลอก Token (นำไปใส่ใน `.env` ตรง `DISCORD_TOKEN`)
5. **ตั้งค่า Permissions & Invite Bot เข้าเซิร์ฟเวอร์**:
   - ไปที่เมนู **OAuth2** -> **URL Generator**
   - ช่อง **SCOPES**: ติ๊ก `bot` และ `applications.commands`
   - ช่อง **BOT PERMISSIONS**: ติ๊ก `Send Messages`, `Embed Links`, `Read Message History`, `Use External Emojis`
   - คัดลอก **Generated URL** ด้านล่าง นำไปเปิดในเว็บบราวเซอร์เพื่อดึงบอทเข้า Discord Server ของคุณ

---

## 🛠️ 2. วิธีการติดตั้งและรันบนเครื่องคอมพิวเตอร์ (Local Setup)

1. **ติดตั้ง Dependencies**:
   ```bash
   npm install
   ```

2. **ตั้งค่าไฟล์ `.env`**:
   เปิดไฟล์ `.env` แล้วใส่ข้อมูลของคุณ:
   ```env
   DISCORD_TOKEN=your_bot_token_here
   CLIENT_ID=your_client_id_here
   GUILD_ID=your_server_id_here   # ใส่ Guild ID เพื่อให้ Slash Command ใช้งานได้ทันทีบนเซิร์ฟเวอร์ทดสอบ
   ```

3. **ทดสอบรันบอท**:
   ```bash
   npm start
   ```

---

## 🍓 3. วิธีการรันบน Raspberry Pi ให้เปิดตลอด 24 ชั่วโมง (24/7 Setup)

เพื่อให้บอทรันได้ตลอด 24 ชม. บน Raspberry Pi และ **รีสตาร์ตอัตโนมัติหากเน็ตหลุดหรือเครื่องดับแล้วเปิดใหม่** แนะนำให้ใช้ **PM2** (Process Manager):

### ขั้นตอนการตั้งค่าบน Raspberry Pi:

1. **ส่งโค้ดไปยัง Raspberry Pi**:
   คัดลอกโฟลเดอร์โปรเจกต์นี้ไปยัง Raspberry Pi (ผ่าน Git, SCP หรือ SFTP)

2. **ติดตั้ง Node.js และ PM2 บน Raspberry Pi**:
   ```bash
   # อัปเดตแพ็กเกจในเครื่อง
   sudo apt update && sudo apt upgrade -y

   # ติดตั้ง Node.js (หากยังไม่มี)
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt install -y nodejs

   # ติดตั้ง PM2 ทั่วทั้งระบบ
   sudo npm install -g pm2
   ```

3. **ติดตั้ง Dependencies ในโฟลเดอร์บอท**:
   ```bash
   cd DiscordBot
   npm install
   ```

4. **สั่งให้ PM2 รันบอทใน Background**:
   ```bash
   pm2 start index.js --name "discord-bot"
   ```

5. **ตั้งค่าให้ PM2 รันอัตโนมัติเมื่อเปิดเครื่อง (Auto-boot on restart)**:
   ```bash
   pm2 startup
   ```
   *(คัดลอกคำสั่งที่ PM2 แสดงบนหน้าจอมาวางแล้วกด Enter)*

   จากนั้นบันทึกสถานะปัจจุบัน:
   ```bash
   pm2 save
   ```

---

## 🔍 คำสั่งควบคุม PM2 ที่มีประโยชน์

- **ดูสถานะบอท**: `pm2 status`
- **ดู Log การทำงาน**: `pm2 logs discord-bot`
- **รีสตาร์ตบอท**: `pm2 restart discord-bot`
- **หยุดบอท**: `pm2 stop discord-bot`

---

## 🎮 วิธีการใช้งานใน Discord

1. ในช่องแชต Discord พิมพ์ Slash Command:
   ```text
   /event title:นัดเล่นเกมแข่งรถ description:เจอกัน 2 ทุ่ม max_slots:5
   ```
2. บอทจะสร้าง Embed แสดงรายละเอียดกิจกรรม พร้อมปุ่มกด 3 ปุ่ม:
   - 🟢 **เข้าร่วม**: กดเพื่อลงชื่อ (ยอดรวมและรายชื่ออัปเดตทันที)
   - 🔴 **ถอนตัว**: กดเพื่อยกเลิกการลงชื่อ
   - 🔒 **ปิดรับสมัคร**: กดเพื่อปิดกิจกรรม (เฉพาะผู้สร้างกิจกรรมกดได้)
