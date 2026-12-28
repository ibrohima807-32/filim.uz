# Film.uz saytini Render orqali joylash

Loyiha Node.js serveridan foydalanadi. GitHub kodni saqlaydi, Render esa serverni internetda ishga tushiradi.

## 1. GitHub

Loyiha papkasida PowerShell oching. Avval fayllarni tekshiring.

    git status
    git remote -v

Parollar, akkauntlar, shaxsiy videolar va .env fayllarini GitHub’ga yubormang. .gitignore private-data va videos papkalarini cheklaydi. Git avval kuzatgan fayllarni ham tekshiring.

    git ls-files -- private-data videos .env
    git add .
    git diff --cached --stat
    git commit -m "Prepare Film.uz for hosting"
    git push origin HEAD

## 2. Render

1. https://render.com/ saytiga kiring va GitHub’ni ulang.
2. New → Web Service ni tanlang. Film.uz repozitoriysini ulang.
3. Runtime uchun Node tanlang. Build Command maydoniga npm install, Start Command maydoniga npm start yozing.
4. Deploy Web Service tugmasini bosing. Render sizga HTTPS manzil beradi.
5. Akkauntlar va ko‘rishlarni saqlash uchun pullik rejada Persistent Disk ulang. Mount Path sifatida /var/data kiriting. Environment bo‘limida DATA_DIR qiymatini /var/data/filmuz qiling va servisni qayta ishga tushiring.

Disk ulanmasa, server fayllari qayta deploy yoki restart vaqtida yo‘qolishi mumkin. Bepul sinovda buni hisobga oling.

Render manzili avtomatik taniladi. Shaxsiy domen uchun Render’da domenni ulang va PUBLIC_ORIGIN qiymatini https://sizning-domeningiz ko‘rinishida belgilang.

## 3. Tekshirish

Sayt manzilini oching. Katalog, janrlar, reyting, akkaunt va ko‘rishlar ishlashini tekshiring. Serverda tashrifchilar uchun video yuklash o‘chirilgan. To‘liq videolar katalog bilan kelmaydi. Faqat foydalanishga ruxsatingiz bo‘lgan videolarni HTTPS manzillari orqali videos.js faylida ulang.

Mahalliy start.bat ishlashda davom etadi. GitHub Pages faqat statik fayllarni xizmatga beradi, shu sabab Node.js akkaunt va umumiy ko‘rishlar API’si u yerda ishlamaydi.

Ommaviy foydalanishdan oldin posterlar va videolar uchun huquqlarni tekshiring. Katta auditoriya uchun akkauntlar va ko‘rishlarni ma’lumotlar bazasiga ko‘chirish, qo‘shimcha himoya va zaxira nusxalarini sozlash kerak.
