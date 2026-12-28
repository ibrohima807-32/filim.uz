# Film.uz

Kino va seriallar katalogi. Interfeys HTML, CSS va JavaScript’da, mahalliy server Node.js’da yozilgan.

## Ishga tushirish

Node.js 18 yoki yangiroq versiya o‘rnatilgan bo‘lsin. `start.bat` faylini ikki marta bosing. Server `http://127.0.0.1:4173` manzilida ishlaydi. Terminal oynasini sayt ishlayotgan paytda ochiq qoldiring.

## Tomosha qilish

Posterga bosilganda pleer ochiladi. Ulangan video bo‘lsa, ijro boshlanadi. Video bo‘lmasa, qurilmadan foydalanishga ruxsatingiz bo‘lgan faylni tanlang. **Saytga saqlash** tugmasi uni mahalliy `videos/local/` papkasiga nusxalaydi. Keyingi bosishda shu video ochiladi. Serial uchun avval fasl va qismni tanlang. Bir xil qismga saqlangan video qayta yozilmaydi.

Muqobil ravishda videolarni `videos/` papkasiga joylab, `videos.js` ichida asar ID si va fayl yo‘lini bog‘lash mumkin. Misollar shu faylda berilgan.

Ayrim asarlarda treyler tugmasi ham mavjud. Treyler YouTube orqali internetga ulanadi. Katalogga to‘liq filmlar yuklanmagan.

## Akkaunt

**Kirish** tugmasi orqali ro‘yxatdan o‘ting yoki mavjud akkauntga kiring. Akkauntlar shu kompyuterdagi `private-data/accounts.json` faylida saqlanadi. Parollar scrypt va tasodifiy salt bilan xeshlanadi. Sessiyalar server qayta ishga tushganda tugaydi. Sevimlilar brauzerning localStorage xotirasida saqlanadi.

Bu server mahalliy foydalanish uchun. Uni internetga chiqarishdan oldin HTTPS, ma’lumotlar bazasi va ishlab chiqarish muhiti uchun xavfsizlik choralarini sozlash kerak.

## Katalog

Katalogda 2 800 ta kino va 2 800 ta serial mavjud. Janr sahifalari asosiy janr bo‘yicha guruhlanadi. Qo‘shimcha janrlar tafsilotlarda ko‘rsatiladi. Ayrim tavsiflar inglizcha.

Avvalgi tasvirlar assets/ papkasida. Yangi yozuvlarning poster va bannerlari Metahub orqali internetdan ochiladi. Nomlar va janrlar Cinemeta katalogidan olingan. Tasvir yuklanmasa, vaqtinchalik rasm ko‘rsatiladi.

Ro‘yxatda avval 60 ta natija chiqadi. Davomini ko‘rish uchun **Yana ko‘rsatish** tugmasini bosing. Katalog yozuvlari to‘liq videolarni o‘z ichiga olmaydi. Videoni yuqoridagi tartibda ulang.

Ommaviy nashr qilishdan oldin tasvir va videolardan foydalanish huquqini tekshiring.

## Saralash va ko‘rishlar

Katalog va janr sahifalarida Sana, Reyting va Ko‘rishlar tugmalari mavjud. Faol tugmani qayta bosish tartibni o‘zgartiradi. Sana bo‘yicha saralash katalogdagi chiqish yilidan foydalanadi.

Ko‘rishlar asarning tomosha sahifasi ochilganda qayd etiladi. Bir brauzerda bir asar UTC bo‘yicha kuniga bir marta hisoblanadi. Server hisoblarni private-data/views.json faylida saqlaydi. Statik hostingda hisoblar faqat shu brauzerda saqlanadi. Serverni yangilagandan keyin qayta ishga tushiring.
