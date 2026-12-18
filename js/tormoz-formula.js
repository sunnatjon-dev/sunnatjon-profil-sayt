// =========================================================
// tormoz-formula.js — tormoz yo'li formulalari. BU FAYLNI SUNNATJON YOZADI ✍️
// =========================================================
// Uchta vazifa bor. Har birida "null" so'zini o'chirib, o'rniga formulani yozasiz.
// Keyin faylni saqlang (Ctrl + S) va brauzerda sahifani yangilang (F5):
// sahifadagi "Vazifalar" paneli javobingizni o'zi tekshiradi.
//
// JavaScript'da amallar:  +  -  *  /      Qavslar matematikadagidek ishlaydi: (2 + 3) * 4
// Kasr son nuqta bilan yoziladi: 3.6 (vergul emas)

const G = 9.81;   // erkin tushish tezlanishi, m/s²


// ----- 1-VAZIFA: km/soat → m/s -----
// 1 kilometrda 1000 metr, 1 soatda 3600 soniya bor.
// Daftarda tekshiring: 36 km/soat = 10 m/s.  Demak, 36 ni qaysi songa bo'lish kerak?
//   kmh — tezlik, km/soat
function tezlikMs(kmh) {
  return null;
}


// ----- 2-VAZIFA: reaksiya yo'li -----
// Haydovchi xavfni ko'rib, tormozni bosguncha mashina o'sha tezlikda yuraveradi.
// Yo'l = tezlik ko'paytirilgan vaqt.
// Daftarda tekshiring: 10 m/s tezlikda 1 soniyada 10 metr.
//   v — tezlik, m/s      t — reaksiya vaqti, s
function reaksiyaYoli(v, t) {
  return null;
}


// ----- 3-VAZIFA: tormoz yo'li -----
// Formula: tezlikning kvadrati bo'lingan (2 · μ · g) ga.
// Maslahat: v² ni v * v deb yozish mumkin. Maxrajni albatta QAVSGA oling — nega kerakligini sinab ko'ring!
// Daftarda tekshiring: v = 10, μ = 0.7 bo'lsa, taxminan 7.28 metr.
//   v — tezlik, m/s      mu — ishqalanish koeffitsiyenti (μ)      G — tepada yozilgan
function tormozYoli(v, mu) {
  return null;
}
