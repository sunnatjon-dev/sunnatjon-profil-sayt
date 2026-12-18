// =========================================================
// tormoz.js — 4-loyiha: tormoz yo'li simulyatori (chizish, animatsiya, vazifalarni tekshirish)
// =========================================================
// Hisoblash bu yerda EMAS — formulalar js/tormoz-formula.js faylida.
(() => {
  const canvas = document.getElementById("t-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const $ = (id) => document.getElementById(id);
  const T = (uz, en) => (document.documentElement.lang === "en" ? en : uz);
  const harakatKam = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const css = (nom) => getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
  const rang = {};
  ["ink", "muted", "accent", "accent-text", "rule"].forEach((n) => (rang[n] = css("--" + n)));

  // Ishqalanish koeffitsiyenti (μ) — taxminiy qiymatlar, shina va yo'lga qarab o'zgaradi
  const YOLLAR = {
    quruq: { mu: 0.7, nom: () => T("Quruq", "Dry"), fon: "#1b1428" },
    hol: { mu: 0.4, nom: () => T("Ho‘l", "Wet"), fon: "#14203a" },
    muz: { mu: 0.1, nom: () => T("Muz", "Ice"), fon: "#2b4258" },
  };
  const MASHINA_UZUNLIGI = 4.5;   // m — natijani tasavvur qilish uchun


  // ----- 1. Formulalarni ehtiyot bo'lib chaqirish -----
  // Formula hali yozilmagan yoki xato bo'lsa ham sahifa buzilmasin: bunday holda null qaytadi
  function chaqir(nom, ...qiymatlar) {
    try {
      const f = { tezlikMs: () => tezlikMs, reaksiyaYoli: () => reaksiyaYoli, tormozYoli: () => tormozYoli }[nom]();
      const son = f(...qiymatlar);
      return typeof son === "number" && Number.isFinite(son) && son >= 0 ? son : null;
    } catch (e) { return null; }
  }

  function hisobla(yol) {
    const v = chaqir("tezlikMs", Number($("t-tezlik").value));
    const t = Number($("t-reaksiya").value);
    const s1 = v === null ? null : chaqir("reaksiyaYoli", v, t);
    const s2 = v === null ? null : chaqir("tormozYoli", v, YOLLAR[yol].mu);
    return s1 === null || s2 === null ? null : { v, t, s1, s2, jami: s1 + s2 };
  }


  // ----- 2. Vazifalarni tekshirish -----
  // Har bir vazifa uchun ikkita misol: [berilgan qiymatlar, to'g'ri javob]
  const VAZIFALAR = [
    { id: "t-v1", nom: "tezlikMs", misollar: [[[36], 10], [[90], 25]] },
    { id: "t-v2", nom: "reaksiyaYoli", misollar: [[[10, 1], 10], [[20, 1.5], 30]] },
    { id: "t-v3", nom: "tormozYoli", misollar: [[[10, 0.7], 7.28], [[20, 0.1], 203.87]] },
  ];
  function vazifalarniTekshir() {
    let bajarildi = 0;
    VAZIFALAR.forEach(({ id, nom, misollar }) => {
      const xato = misollar.map(([kirish, kerak]) => ({ kirish, kerak, siz: chaqir(nom, ...kirish) }))
        .find((m) => m.siz === null || Math.abs(m.siz - m.kerak) > m.kerak * 0.01);
      const li = $(id), holat = li.querySelector(".t-holat");
      li.classList.toggle("is-ok", !xato);
      if (!xato) { bajarildi++; holat.textContent = T("✓ To‘g‘ri!", "✓ Correct!"); }
      else if (xato.siz === null) holat.textContent = T("○ Hali yozilmagan (yoki kodda xato bor: F12 → Console)", "○ Not written yet (or the code has an error: F12 → Console)");
      else holat.textContent = `✕ ${nom}(${xato.kirish.join(", ")}) → ${T("sizda", "yours")} ${+xato.siz.toFixed(2)}, ${T("kerak", "expected")} ${xato.kerak}`;
    });
    // Panel faqat kompyuterda (fayl yoki localhost) va vazifalar tugamaguncha ko'rinadi — mehmonlarga kerak emas
    const kompyuterda = location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);
    $("t-vazifalar").hidden = !kompyuterda || bajarildi === VAZIFALAR.length;
    $("t-vazifa-son").textContent = `${bajarildi} / ${VAZIFALAR.length}`;
  }


  // ----- 3. Chizish -----
  let olcham = { w: 0, h: 0 };
  let yurish = null;              // { n, x, tugadi, tez } — ketayotgan yoki tugagan sinov
  let kadrId = 0;
  const tanlangan = () => document.querySelector('input[name="t-yol"]:checked').value;
  const metr = (m) => (m < 10 ? m.toFixed(1) : String(Math.round(m)));

  function mashina(x, y, tormozda) {   // x — old bamper, y — yer
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = rang.accent;
    ctx.strokeStyle = rang.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-56, -7); ctx.lineTo(-56, -18); ctx.lineTo(-46, -20); ctx.lineTo(-38, -31);
    ctx.lineTo(-20, -31); ctx.lineTo(-11, -20); ctx.lineTo(-1, -17); ctx.lineTo(0, -7);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#0e0918";
    ctx.beginPath(); ctx.moveTo(-41, -20); ctx.lineTo(-36, -28); ctx.lineTo(-22, -28); ctx.lineTo(-15, -20); ctx.closePath(); ctx.fill();
    [-44, -13].forEach((g) => {
      ctx.fillStyle = "#0a0612"; ctx.beginPath(); ctx.arc(g, -6, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    if (tormozda) {                    // orqa chiroq
      ctx.shadowColor = "#ff4d5e"; ctx.shadowBlur = 14;
      ctx.fillStyle = "#ff4d5e"; ctx.fillRect(-58, -18, 4, 6);
    }
    ctx.restore();
  }

  function chiz() {
    const { w, h } = olcham;
    if (!w) return;
    const yol = tanlangan();
    const n = yurish ? yurish.n : hisobla(yol);
    const yer = Math.round(h * 0.62), X0 = 70;
    const uzunlik = n ? Math.max(20, n.jami * 1.12) : 50;            // ekranga sig'adigan masofa, m
    const K = (w - X0 - 14) / uzunlik;                               // 1 metr necha piksel
    const px = (m) => X0 + m * K;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = YOLLAR[yol].fon;
    ctx.fillRect(0, yer, w, h * 0.12);
    ctx.strokeStyle = rang.ink; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, yer); ctx.lineTo(w, yer); ctx.stroke();

    // Masshtab: 5 tadan ko'p bo'lmagan belgi
    const qadam = [5, 10, 20, 50, 100, 200, 500].find((q) => uzunlik / q <= 5) || 1000;
    ctx.font = "11px 'JetBrains Mono', monospace";
    ctx.textBaseline = "top"; ctx.textAlign = "center";
    ctx.fillStyle = rang.muted; ctx.strokeStyle = rang.muted; ctx.lineWidth = 1;
    const shkala = yer + h * 0.12;
    for (let m = 0; m <= uzunlik; m += qadam) {
      ctx.beginPath(); ctx.moveTo(px(m), shkala); ctx.lineTo(px(m), shkala + 6); ctx.stroke();
      if (px(m) < w - 22) ctx.fillText(m + " m", px(m), shkala + 10);
    }

    const x = yurish ? yurish.x : 0;
    if (n && yurish) {                                               // bosib o'tilgan yo'l: reaksiya + tormoz
      const r = Math.min(x, n.s1), y = yer + h * 0.045;
      ctx.fillStyle = rang.muted; ctx.fillRect(px(0), y, r * K, 5);
      if (x > n.s1) { ctx.fillStyle = rang.accent; ctx.fillRect(px(n.s1), y, (x - n.s1) * K, 5); }
    }
    const tormozda = !!(n && yurish && x >= n.s1);
    mashina(px(x), yer, tormozda);

    // Tepadagi yozuv
    ctx.textAlign = "left"; ctx.fillStyle = rang.muted;
    ctx.fillText(`μ = ${YOLLAR[yol].mu}`, 12, 12);
    if (yurish && !yurish.tugadi) {
      ctx.fillText(tormozda ? T("TORMOZ!", "BRAKING!") : T("Haydovchi endi sezyapti…", "The driver is reacting…"), 12, 28);
      if (yurish.tez > 1.05) { ctx.textAlign = "right"; ctx.fillText(T(`tezlashtirilgan ×${yurish.tez.toFixed(1)}`, `sped up ×${yurish.tez.toFixed(1)}`), w - 12, 12); }
    }
    if (yurish?.tugadi) {
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = `800 ${Math.round(Math.min(56, w / 8))}px Archivo, 'Arial Black', sans-serif`;
      ctx.fillStyle = rang["accent-text"];
      ctx.fillText(metr(n.jami) + " m", w / 2, h * 0.27);
    }
  }


  // ----- 4. Raqamlar va solishtirish -----
  function yozuvlar() {
    const kmh = Number($("t-tezlik").value), t = Number($("t-reaksiya").value);
    $("t-out-tezlik").textContent = kmh + T(" km/soat", " km/h");
    $("t-out-reaksiya").textContent = t.toFixed(1) + " s";
    $("t-tezlik").setAttribute("aria-valuetext", kmh + T(" kilometr soatiga", " kilometres per hour"));
    $("t-reaksiya").setAttribute("aria-valuetext", t.toFixed(1) + T(" soniya", " seconds"));

    const n = hisobla(tanlangan());
    $("t-s1").textContent = n ? metr(n.s1) : "—";
    $("t-s2").textContent = n ? metr(n.s2) : "—";
    $("t-jami").textContent = n ? metr(n.jami) : "—";
    $("t-boshla").disabled = !n;

    // Uchala yo'l bir xil tezlikda: chiziq uzunligi — to'xtash masofasi
    const hammasi = Object.keys(YOLLAR).map((yol) => [yol, hisobla(yol)]);
    const eng = Math.max(...hammasi.map(([, q]) => q?.jami || 0)) || 1;
    hammasi.forEach(([yol, q]) => {
      const qator = $("t-q-" + yol);
      qator.querySelector(".t-nom").textContent = `${YOLLAR[yol].nom()} (μ ${YOLLAR[yol].mu})`;
      qator.querySelector(".t-r").style.width = (q ? (q.s1 / eng) * 100 : 0) + "%";
      qator.querySelector(".t-t").style.width = (q ? (q.s2 / eng) * 100 : 0) + "%";
      qator.querySelector("b").textContent = q ? metr(q.jami) + " m" : "—";
    });
  }

  function xabar() {
    const n = yurish?.tugadi ? yurish.n : null;
    const soni = n ? Math.max(1, Math.round(n.jami / MASHINA_UZUNLIGI)) : 0;
    $("t-msg").textContent = n
      ? T(`🚗 ${metr(n.jami)} metrda to‘xtadi — taxminan ${soni} ta mashina uzunligi.`, `🚗 Stopped after ${metr(n.jami)} metres — about ${soni} car lengths.`)
      : hisobla(tanlangan()) ? "" : T("🚧 Loyiha jarayonda: formulalar yozilgach, mashina yuradi.", "🚧 Work in progress: the car will drive once the formulas are written.");
  }


  // ----- 5. Animatsiya -----
  function tozala() {
    cancelAnimationFrame(kadrId);
    yurish = null;
    yozuvlar(); xabar(); chiz();
  }

  function boshla() {
    const n = hisobla(tanlangan());
    if (!n || (yurish && !yurish.tugadi)) return;
    cancelAnimationFrame(kadrId);
    const tormozVaqti = n.v > 0 ? (2 * n.s2) / n.v : 0;              // tekis sekinlashishda o'rtacha tezlik = v / 2
    const jamiVaqt = n.t + tormozVaqti;
    const tez = Math.max(1, jamiVaqt / 6);                           // muzda uzoq kutmaslik uchun ko'pi bilan 6 soniya
    yurish = { n, x: 0, tugadi: false, tez };
    xabar();

    const joy = canvas.getBoundingClientRect();
    if (joy.top < 0 || joy.bottom > window.innerHeight) canvas.scrollIntoView({ behavior: harakatKam ? "auto" : "smooth", block: "nearest" });

    const tugat = () => { yurish.x = n.jami; yurish.tugadi = true; xabar(); chiz(); };
    if (harakatKam) { tugat(); return; }
    let vaqt = 0, oldingi = performance.now();
    const kadr = (hozir) => {
      vaqt += Math.max(0, Math.min(0.05, (hozir - oldingi) / 1000)) * tez;
      oldingi = hozir;
      if (vaqt >= jamiVaqt) { tugat(); return; }
      if (vaqt < n.t) yurish.x = n.s1 * (vaqt / n.t);                // reaksiya: tezlik o'zgarmaydi
      else {
        const q = 1 - (vaqt - n.t) / tormozVaqti;                    // tormoz: 1 dan 0 gacha kamayadi
        yurish.x = n.s1 + n.s2 * (1 - q * q);
      }
      chiz();
      kadrId = requestAnimationFrame(kadr);
    };
    kadrId = requestAnimationFrame(kadr);
  }

  $("t-form").addEventListener("submit", (e) => { e.preventDefault(); boshla(); });
  $("t-form").addEventListener("input", tozala);
  document.addEventListener("til:almashdi", () => { vazifalarniTekshir(); yozuvlar(); xabar(); chiz(); });

  new ResizeObserver(() => {
    const dpr = window.devicePixelRatio || 1, quti = canvas.getBoundingClientRect();
    olcham = { w: quti.width, h: quti.height };
    canvas.width = Math.round(quti.width * dpr);
    canvas.height = Math.round(quti.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    chiz();
  }).observe(canvas);

  vazifalarniTekshir();
  tozala();
  document.fonts?.ready.then(chiz);
})();
