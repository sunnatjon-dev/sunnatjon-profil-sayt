// =========================================================
// kosmos.js — yashirin sovg'a 🚀 "Kosmik rejim"
// =========================================================
// Qanday ochiladi (sir!):
//   1) Klaviaturada Konami kodi:  ↑ ↑ ↓ ↓ ← → ← → B A
//   2) Terminalga "kosmos" deb yozish
//   3) Ctrl + K oynasiga "kosmos" deb yozish
// Ekranda yulduzlar orasidan "yorug'lik tezligida" uchib o'tamiz.

function kosmikRejim() {
  xabar(T("🚀 Kosmik rejim! Siz yashirin kodni topdingiz.", "🚀 Space mode! You found the secret code."));
  console.log("%c🚀 " + T("Uchdik!", "Lift-off!"), "font-size:20px;color:#c4b5fd");
  if (harakatKam || document.querySelector(".kosmos")) return;   // animatsiyalar o'chiq bo'lsa — faqat xabar

  const c = document.createElement("canvas");
  c.className = "kosmos";
  c.setAttribute("aria-hidden", "true");
  document.body.append(c);
  const ctx = c.getContext("2d");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = window.innerWidth, H = window.innerHeight;
  c.width = W * dpr;
  c.height = H * dpr;
  ctx.scale(dpr, dpr);

  // Har bir yulduz: x, y — markazdan siljish; z — qanchalik uzoqda (kichik z = yaqin)
  const CHUQURLIK = Math.max(W, H);
  const yangiYulduz = () => ({
    x: (Math.random() - 0.5) * CHUQURLIK * 2,
    y: (Math.random() - 0.5) * CHUQURLIK * 2,
    z: Math.random() * CHUQURLIK + 1,
    rang: ["#ffffff", "#c4b5fd", "#a78bfa", "#f0abfc"][Math.floor(Math.random() * 4)],
  });
  const yulduzlar = Array.from({ length: 500 }, yangiYulduz);
  const ekranda = (s, z) => [W / 2 + (s.x / z) * (W / 2), H / 2 + (s.y / z) * (W / 2)];

  const DAVOMI = 3800;                                    // ms
  const boshi = performance.now();

  function kadr(hozir) {
    const o = Math.min(1, (hozir - boshi) / DAVOMI);      // 0 → 1
    const tezlik = 3 + 55 * Math.sin(o * Math.PI);        // avval tezlashadi, keyin sekinlashadi
    c.style.opacity = o < 0.08 ? o / 0.08 : o > 0.82 ? (1 - o) / 0.18 : 1;

    ctx.fillStyle = "rgba(10, 6, 18, 0.32)";              // biroz shaffof — yulduzlar "iz" qoldiradi
    ctx.fillRect(0, 0, W, H);
    yulduzlar.forEach((s, i) => {
      const oldingiZ = s.z;
      s.z -= tezlik;
      if (s.z < 1) { yulduzlar[i] = { ...yangiYulduz(), z: CHUQURLIK }; return; }
      const [x1, y1] = ekranda(s, oldingiZ);
      const [x2, y2] = ekranda(s, s.z);
      ctx.strokeStyle = s.rang;
      ctx.lineWidth = Math.max(0.5, 2.6 * (1 - s.z / CHUQURLIK));
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    });

    if (o < 1) requestAnimationFrame(kadr);
    else c.remove();
  }
  requestAnimationFrame(kadr);
}

// Konami kodi: ↑ ↑ ↓ ↓ ← → ← → B A
(() => {
  const KOD = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"].join(",");
  // Oxirgi 10 ta bosilgan tugmani eslab turamiz va ular kod bilan mos kelishini tekshiramiz.
  // (Shunda ↑ ni ortiqcha bossangiz ham kod ishlayveradi)
  const oxirgilar = [];
  document.addEventListener("keydown", (e) => {
    if (typeof e.key !== "string") return;   // brauzer formani avtomatik to'ldirganda "key"siz hodisa keladi
    oxirgilar.push(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    if (oxirgilar.length > 10) oxirgilar.shift();
    if (oxirgilar.join(",") === KOD) { oxirgilar.length = 0; kosmikRejim(); }
  });
})();
