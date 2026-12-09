# 📋 Vazifalar

Shaxsiy ticket tizimi. Qilinadigan ishlarni yozib qo'yish, holatini kuzatish va esdan chiqarmaslik uchun.

**Sayt:** https://olimjonofff05-design.github.io/vazifalar/

## Nima qila oladi

- Har bir vazifa — alohida ticket (`T-001`, `T-002`, ...)
- Uchta holat: **Yangi → Qilinyapti → Bajarildi**. Kartani sudrab boshqa ustunga tashlash, kartadagi doirachani bosib "bajarildi" qilish yoki `→` bilan keyingi holatga o'tkazish mumkin (telefonda ham ishlaydi)
- Hamma o'zgarish darhol saqlanadi, oxirida **Saqlash** tugmasi bilan yopish mumkin
- iPhone uslubidagi emojilar
- Muhimlik (past / o'rta / yuqori), muddat va teglar
- Har bir ticketga vaqti yozilgan zametkalar
- Muddati o'tgan yoki yaqinlashgan ishlar qizil/sariq bilan ajralib turadi
- Qidiruv, filtr, saralash; doska va ro'yxat ko'rinishi
- Tungi rejim
- Zaxira: JSON faylga yuklab olish va qayta tiklash

## Tezkor tugmalar

| Tugma | Vazifasi |
|---|---|
| `N` | Yangi ticket |
| `/` | Qidiruv |
| `Ctrl+Enter` | Zametkani saqlash |
| `Ctrl+S` | Ticketni saqlab yopish |
| `Esc` | Oynani yopish |

## Ma'lumotlar qayerda saqlanadi

Hammasi brauzerning `localStorage`'ida turadi — serverga hech narsa yuborilmaydi. Shu sababli boshqa kompyuter yoki telefonda ro'yxat bo'sh ko'rinadi. Ko'chirish kerak bo'lsa: **Zaxira olish** → faylni boshqa qurilmaga o'tkazish → **Zaxiradan tiklash**.

Brauzer tarixini tozalaganda ma'lumot ham o'chib ketishi mumkin, shuning uchun vaqti-vaqti bilan zaxira olib turgan ma'qul.

## Lokal ishga tushirish

Hech qanday o'rnatish shart emas — `index.html`ni brauzerda ochish yetarli.
