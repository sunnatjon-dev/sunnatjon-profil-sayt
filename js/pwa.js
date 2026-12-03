// =========================================================
// pwa.js — saytni ilova qilib o'rnatish (PWA) va internetsiz ishlash
// =========================================================

// ----- 1. Service Worker'ni ro'yxatdan o'tkazamiz (sw.js) -----
// Faqat haqiqiy sayt manzilida ishlaydi (https yoki localhost), faylni to'g'ridan-to'g'ri ochganda — yo'q.
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    const ildiz = new URL(document.querySelector('link[rel="manifest"]')?.href || "./", location.href);
    navigator.serviceWorker.register(new URL("sw.js", ildiz)).catch(() => {});

    // Birinchi ochilishda yuklangan fayllarni ham xotiraga saqlatamiz — keyingi safar internetsiz ochiladi
    navigator.serviceWorker.ready.then((ro) => {
      const manzillar = performance.getEntriesByType("resource")
        .map((r) => r.name)
        .filter((m) => m.startsWith(location.origin) && !m.includes("/sw.js"));
      ro.active?.postMessage({ tur: "saqla", manzillar });
    });
  });
}


// ----- 2. "O'rnatish" tugmasi -----
// Brauzer (Chrome, Edge, Android) saytni o'rnatish mumkinligini aytsa — tugmani ko'rsatamiz.
let ornatishSorovi = null;
const ornatTugma = document.getElementById("ornat-tugma");

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();                 // brauzerning o'z oynasini keyinroq, tugma bosilganda chiqaramiz
  ornatishSorovi = e;
  if (ornatTugma) ornatTugma.hidden = false;
});

// Ctrl + K oynasi ham shu ikki funksiyadan foydalanadi
function ornatishMumkin() { return !!ornatishSorovi; }
async function ilovaniOrnat() {
  if (!ornatishSorovi) return;
  ornatishSorovi.prompt();
  const { outcome } = await ornatishSorovi.userChoice;
  ornatishSorovi = null;
  if (ornatTugma) ornatTugma.hidden = true;
  if (outcome === "accepted") xabar(T("📲 Ilova o‘rnatildi!", "📲 App installed!"));
}
ornatTugma?.addEventListener("click", ilovaniOrnat);

window.addEventListener("appinstalled", () => {
  if (ornatTugma) ornatTugma.hidden = true;
});
