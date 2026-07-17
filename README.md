# Image Slicer · PDF Image Layout

**Live:** https://imageslicermm.netlify.app/

แอปเว็บสำหรับวางภาพ (เช่น QR code) ลงช่องบน PDF หลายช่องในหน้าเดียว เพื่อพิมพ์ — ประมวลผล 100% ในเบราว์เซอร์ ไม่อัปโหลดขึ้นเซิร์ฟเวอร์

**Make By Mamon**

## คุณสมบัติ

- เลือกรูปแบบแบ่ง: 2 / 3 / 4 ช่อง (รวม 2×2 สำหรับ QR มุม)
- ขนาดกระดาษ A4 และ Letter
- โหลดภาพจากโฟลเดอร์ หรือใส่ทีละช่อง
- สร้าง PDF หลายหน้าอัตโนมัติ
- Preview แผ่นงานก่อนส่งออก

## พัฒนาในเครื่อง

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # output → dist/
npm run preview  # ทดสอบ build ในเครื่อง
```

## Deploy บน Netlify

โปรเจกต์มี `netlify.toml` แล้ว — เชื่อม GitHub repo กับ Netlify แล้ว deploy อัตโนมัติ:

| ค่า | รายละเอียด |
|-----|------------|
| Build command | `npm run build` |
| Publish directory | `dist` |
| URL | https://imageslicermm.netlify.app/ |

### Deploy ด้วย Netlify CLI

```bash
npm install -g netlify-cli
netlify login
netlify link          # เชื่อม site imageslicermm
npm run build
netlify deploy --prod
```

## ความปลอดภัย

- ประมวลผลภาพและ PDF ใน browser เท่านั้น
- จำกัดไฟล์ PNG/JPEG สูงสุด 10 MB
- ไม่มีการส่งภาพไป server

## เทคโนโลยี

- React + TypeScript + Vite
- pdf-lib
