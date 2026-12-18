// =========================================================
// tormoz-formula.js — tormoz yo'li formulalari
// =========================================================
// Uchta kichik funksiya. Animatsiya va raqamlarning hammasi shulardan kelib chiqadi (js/tormoz.js).

const G = 9.81;   // erkin tushish tezlanishi, m/s²


// ----- 1. km/soat → m/s -----
// 1 km = 1000 m, 1 soat = 3600 s. Demak, 3600 / 1000 = 3.6 ga bo'lamiz.
// Misol: 36 km/soat → 36 / 3.6 = 10 m/s
function tezlikMs(kmh) {
  return kmh / 3.6;
}


// ----- 2. Reaksiya yo'li: tezlik × vaqt -----
// Haydovchi tormozni bosguncha mashina o'sha tezlikda ketaveradi.
// Misol: 10 m/s tezlikda 1.5 soniyada → 10 * 1.5 = 15 metr
//   v — tezlik, m/s      t — reaksiya vaqti, s
function reaksiyaYoli(v, t) {
  return v * t;
}


// ----- 3. Tormoz yo'li: v² / (2 · μ · g) -----
// Qavs shart: qavssiz yozilsa, JavaScript avval 2 ga bo'lib, keyin mu va G ga KO'PAYTIRIB yuboradi.
// Misol: v = 10, μ = 0.7 → 100 / (2 * 0.7 * 9.81) ≈ 7.28 metr
//   v — tezlik, m/s      mu — ishqalanish koeffitsiyenti (μ)
function tormozYoli(v, mu) {
  return (v * v) / (2 * mu * G);
}
