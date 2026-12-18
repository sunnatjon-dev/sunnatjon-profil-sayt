// =========================================================
// sw.js — "Service Worker": sayt internetsiz ham ochilishi uchun
// =========================================================
// Bu fayl brauzerning orqa fonida ishlaydi va sayt fayllarini xotirada (kesh) saqlaydi.
//   • Sahifalar (HTML): avval INTERNETDAN olinadi (doim eng yangisi), internet yo'q bo'lsa — xotiradan.
//   • Qolgan fayllar (CSS, JS, rasm, shrift): darhol xotiradan beriladi, orqada yangilab qo'yiladi.
//     CSS va JS manzillarida "?v=..." versiya bor — versiya o'zgarsa, bu boshqa fayl hisoblanadi.
// Muhim o'zgarish qilsangiz, pastdagi KESH nomidagi sanani yangilang — eski xotira tozalanadi.

const KESH = "sunnatjon-20261218e";
const ASOSIY = ["./", "index.html", "loyihalar/fizika-laboratoriyasi.html", "loyihalar/profil-sayti.html", "loyihalar/jonli-futbol.html", "loyihalar/tormoz-yoli.html", "favicon.svg", "manifest.webmanifest"];

// 1) O'rnatilganda — asosiy sahifalarni oldindan saqlab qo'yamiz
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(KESH).then((kesh) => kesh.addAll(ASOSIY)).then(() => self.skipWaiting()));
});

// 2) Yangi versiya ishga tushganda — eski keshlarni o'chiramiz
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomlar) => Promise.all(nomlar.filter((n) => n !== KESH).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// 3) Sahifa birinchi ochilganda yuklangan fayllar ro'yxatini yuboradi (js/pwa.js) — ularni ham saqlaymiz
self.addEventListener("message", (e) => {
  if (e.data?.tur === "saqla" && Array.isArray(e.data.manzillar)) {
    e.waitUntil(caches.open(KESH).then((kesh) =>
      Promise.all(e.data.manzillar.map((m) => kesh.match(m).then((bor) => bor || kesh.add(m).catch(() => {}))))
    ));
  }
});

// 4) Har bir so'rov
self.addEventListener("fetch", (e) => {
  const sorov = e.request;
  const manzil = new URL(sorov.url);
  if (sorov.method !== "GET" || manzil.origin !== self.location.origin) return;   // GitHub API va boshqalarga tegmaymiz

  if (sorov.mode === "navigate") {
    // Sahifa: avval internet, bo'lmasa — xotira
    e.respondWith(
      fetch(sorov)
        .then((javob) => {
          // Faqat muvaffaqiyatli sahifani saqlaymiz — 404 yoki server xatosi yaxshi nusxaning o'rniga yozilib qolmasin
          if (javob.ok) {
            const nusxa = javob.clone();
            e.waitUntil(caches.open(KESH).then((kesh) => kesh.put(sorov, nusxa)));
          }
          return javob;
        })
        .catch(() => caches.match(sorov, { ignoreSearch: true }).then((bor) => bor || caches.match("index.html")))
    );
    return;
  }

  // Boshqa fayllar: xotiradan darhol, orqada yangilaymiz
  e.respondWith(
    caches.open(KESH).then((kesh) =>
      kesh.match(sorov).then((bor) => {
        const yangisi = fetch(sorov)
          .then((javob) => { if (javob.ok) kesh.put(sorov, javob.clone()); return javob; })
          .catch(() => bor);
        return bor || yangisi;
      })
    )
  );
});
