// =========================================================
// pwa.js — saytni ilova qilib o'rnatish (PWA) va internetsiz ishlash
// =========================================================

// ----- 1. Service Worker'ni ro'yxatdan o'tkazamiz (sw.js) -----
// Faqat internetdagi haqiqiy saytda ishlaydi (https).
// Kompyuterda sinayotganda (localhost, 127.0.0.1 yoki faylni to'g'ridan-to'g'ri ochganda) — ishlamaydi,
// aks holda brauzer o'sha kungi eski nusxani saqlab qolib, keyin uni ko'rsatib yuraveradi.
const kompyuterdaSinov = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);

if ("serviceWorker" in navigator && kompyuterdaSinov && location.protocol !== "file:") {
  // Oldin kompyuterda saqlanib qolgan eski nusxa bo'lsa — uni tozalaymiz (boshqa loyihalarga tegmaymiz)
  navigator.serviceWorker.getRegistrations()
    .then((royxat) => {
      const ildiz = new URL("./", document.querySelector('link[rel="manifest"]')?.href || location.href).href;   // sayt papkasi
      royxat.filter((ro) => ro.scope === ildiz).forEach((ro) => ro.unregister());   // faqat shu saytniki
    })
    .catch(() => {});
  if ("caches" in window) {
    caches.keys()
      .then((nomlar) => nomlar.filter((n) => n.startsWith("sunnatjon-")).forEach((n) => caches.delete(n)))
      .catch(() => {});
  }
}

if ("serviceWorker" in navigator && !kompyuterdaSinov) {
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
