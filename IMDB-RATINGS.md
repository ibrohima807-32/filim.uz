# IMDb reytinglari

Katalogdagi `imdbRating` faqat tekshirilgan IMDb sahifalari yoki litsenziyalangan ma’lumotlardan olinadi. Tekshirilmagan yozuvlarda `IMDb —` ko‘rsatiladi va ular reyting bo‘yicha saralashda oxirga qo‘yiladi. IMDb baholari vaqt o‘tishi bilan o‘zgarishi mumkin. Sahifa tekshiruvlari avtomatik yangilanmaydi.

Litsenziyalangan manbadan olingan JSON fayl IMDb ID va raqamli baholar xaritasi bo‘lishi kerak. Masalan, `{"tt15239678": 8.4}`. Namunadagi qiymatni ham manbadan tekshiring.

```powershell
node scripts/import-imdb-ratings.cjs C:/path/ratings.json --dry-run
node scripts/import-imdb-ratings.cjs C:/path/ratings.json
```

Import mos kelgan yozuvlarning `imdbRating` maydonini yangilaydi. Manba faylini repozitoriyga qo‘shish shart emas. IMDb ma’lumotlaridan foydalanish huquqini tekshiring.
