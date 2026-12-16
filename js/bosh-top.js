// =========================================================
// bosh-top.js — bosh qismda uchayotgan to'p (sichqoncha ortidan mo'ljal oladi)
// =========================================================
// To'p doim sichqoncha (yoki barmoq) ko'rsatgan nuqtadan o'tadi. Buning uchun cheksiz ko'p burchak bor —
// biz ENG KAM TEZLIK talab qiladiganini tanlaymiz (maktab fizikasidan):
//   v² = g · (h + √(x² + h²))        x — nuqtagacha masofa, h — uning balandligi
//   tg α = v² / (g · x)
// Sichqoncha bo'lmasa — to'p o'zi navbatdagi nuqtalarga uchib turadi.
(() => {
  const canvas = document.getElementById("bosh-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const maydon = canvas.closest(".hero");

  const G = 9.81;              // erkin tushish tezlanishi, m/s²
  const ENI = 18;              // maydon kengligi, metr (balandligi ekranga qarab chiqadi)
  const BOSH_X = 1.6;          // to'p tepiladigan joy, m
  const DT = 1 / 120;          // hisoblash qadami, s
  const TEZ = 1.15;            // animatsiya tezligi
  const DAM = 0.7;             // zarbalar orasidagi tanaffus, s
  // Sichqoncha yo'q paytdagi nuqtalar (maydon kengligi va balandligining ulushi)
  const NUQTALAR = [[0.6, 0.7], [0.82, 0.42], [0.42, 0.8], [0.74, 0.62]];

  const css = (nom) => getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
  const rang = { oq: css("--ink"), xira: css("--muted"), urgu: css("--accent-text"), fon: css("--paper") };

  let w = 0, h = 0, k = 1, yer = 0, R = 0.5;   // o'lchamlar (px), 1 metr necha piksel, yer sathi, to'p radiusi (m)
  let navbat = 0;
  let sichqoncha = null;                       // { x, y } metrda yoki null
  let barmoq = false;                          // nuqta barmoq bilan tanlanganmi
  let moljal = { x: 10, y: 5 };                // silliq siljiydigan mo'ljal
  let top = null;                              // havodagi to'p
  let izlar = [];                              // oldingi uchishlarning so'nayotgan izlari
  let kutish = 0.5;

  const X = (m) => m * k;
  const Y = (m) => yer - m * k;
  const chekla = (n, min, max) => Math.min(max, Math.max(min, n));
  const balandlik = () => yer / k;

  // Nuqtani maydon ichida ushlab turamiz
  const joyla = (x, y) => ({ x: chekla(x, BOSH_X + 0.8, ENI - 1), y: chekla(y, R + 0.8, balandlik() * 0.84) });
  const avto = () => joyla(ENI * NUQTALAR[navbat][0], balandlik() * NUQTALAR[navbat][1]);

  // Mo'ljalga eng kam tezlik bilan yetadigan zarba
  function hisobla(n) {
    const x = n.x - BOSH_X, hh = n.y - R;
    const v2 = G * (hh + Math.hypot(x, hh));
    return { v: Math.sqrt(v2), alfa: Math.atan2(v2, G * x) };
  }

  function zarba() {
    if (top) izlar.push({ yol: top.yol, kuch: 1 });
    izlar = izlar.slice(-2);
    const { v, alfa } = hisobla(moljal);
    top = { x: BOSH_X, y: R, vx: v * Math.cos(alfa), vy: v * Math.sin(alfa), t: 0, aylanish: 0, sakrash: 0, kuch: 1, choqqi: null, yol: [[BOSH_X, R]] };
  }

  // Bitta kichik qadam: tortishish, yerdan va chetdan sakrash
  function qadam(b) {
    const oldingi = b.vy;
    b.vy -= G * DT;
    b.x += b.vx * DT;
    b.y += b.vy * DT;
    b.t += DT;
    b.aylanish += (b.vx / R) * DT * 0.6;
    if (!b.choqqi && oldingi > 0 && b.vy <= 0) b.choqqi = [b.x, b.y];          // eng baland nuqta
    if (b.y < R) { b.y = R; b.vy = -b.vy * 0.55; b.vx *= 0.78; b.sakrash++; }
    if (b.x > ENI - R) { b.x = ENI - R; b.vx = -b.vx * 0.6; }
  }


  // --- Chizish ---
  function izChiz(yol, kuch) {
    const n = yol.length, BOLAK = 4;
    for (let i = 0; i < n - 1; i += BOLAK) {
      const a = (i / n) ** 1.4 * kuch;                        // boshi xira, to'pga yaqini yorqin
      if (a < 0.02) continue;
      ctx.beginPath();
      ctx.moveTo(X(yol[i][0]), Y(yol[i][1]));
      for (let j = i + 1; j <= Math.min(i + BOLAK, n - 1); j++) ctx.lineTo(X(yol[j][0]), Y(yol[j][1]));
      ctx.strokeStyle = `rgba(139, 92, 246, ${a * 0.28})`;    // keng, yumshoq porlash
      ctx.lineCap = "butt";
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.strokeStyle = `rgba(216, 190, 255, ${a * 0.9})`;    // ingichka, yorqin chiziq
      ctx.lineCap = "round";
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    ctx.lineCap = "butt";
  }

  function topChiz(x, y, burchak, kuch) {
    const px = X(x), py = Y(y), r = R * k;
    ctx.globalAlpha = kuch;
    // yerdagi soya — to'p balandlagan sari kichrayadi
    const soya = chekla(1 - (y - R) / 8, 0.15, 1);
    ctx.fillStyle = `rgba(139, 92, 246, ${0.35 * soya})`;
    ctx.beginPath(); ctx.ellipse(px, yer + 2, r * 1.2 * soya, 3 * soya, 0, 0, Math.PI * 2); ctx.fill();
    // porlash
    const nur = ctx.createRadialGradient(px, py, r * 0.5, px, py, r * 3.2);
    nur.addColorStop(0, "rgba(167, 139, 250, 0.55)");
    nur.addColorStop(1, "rgba(139, 92, 246, 0)");
    ctx.fillStyle = nur;
    ctx.beginPath(); ctx.arc(px, py, r * 3.2, 0, Math.PI * 2); ctx.fill();
    // futbol to'pi: oq doira, o'rtada beshburchak, chetlarida yana beshtasining uchi
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(burchak);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = rang.oq; ctx.fill();
    ctx.clip();
    ctx.fillStyle = ctx.strokeStyle = rang.fon;
    ctx.lineWidth = Math.max(1, r * 0.09);
    const besh = (cx, cy, rr, a0) => {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) { const a = a0 + (i * Math.PI * 2) / 5; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
    };
    besh(0, 0, r * 0.36, -Math.PI / 2);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5, c = Math.cos(a), s = Math.sin(a);
      ctx.beginPath(); ctx.moveTo(c * r * 0.36, s * r * 0.36); ctx.lineTo(c * r * 0.75, s * r * 0.75); ctx.stroke();
      besh(c * r, s * r, r * 0.34, a + Math.PI);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function chiz() {
    if (!w) return;
    ctx.clearRect(0, 0, w, h);

    // Yer sathi: chetlari so'nib ketadigan chiziq va har 2 metrda belgi
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(167, 139, 250, 0)"); g.addColorStop(0.12, "rgba(167, 139, 250, 0.6)");
    g.addColorStop(0.88, "rgba(167, 139, 250, 0.6)"); g.addColorStop(1, "rgba(167, 139, 250, 0)");
    ctx.strokeStyle = g; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, yer + 0.5); ctx.lineTo(w, yer + 0.5);
    for (let m = 2; m < ENI; m += 2) { const x = Math.round(X(m)) + 0.5; ctx.moveTo(x, yer); ctx.lineTo(x, yer + 5); }
    ctx.stroke();

    // Mo'ljal: kutilayotgan yo'l (nuqtali chiziq) va nishon halqasi
    const { v, alfa } = hisobla(moljal);
    const vx = v * Math.cos(alfa), vy = v * Math.sin(alfa), tn = (moljal.x - BOSH_X) / vx;
    ctx.fillStyle = rang.urgu;
    for (let i = 1; i < 26; i++) {
      const t = (tn * i) / 26;
      ctx.globalAlpha = 0.5 * (i / 26) + 0.08;
      ctx.beginPath(); ctx.arc(X(BOSH_X + vx * t), Y(R + vy * t - (G * t * t) / 2), 1.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 0.9;
    const mx = X(moljal.x), my = Y(moljal.y);
    ctx.strokeStyle = rang.urgu; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(mx, my, 8, 0, Math.PI * 2);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(mx + a * 5, my + b * 5); ctx.lineTo(mx + a * 13, my + b * 13); }
    ctx.stroke();
    ctx.globalAlpha = 1;

    izlar.forEach((iz) => izChiz(iz.yol, iz.kuch * 0.55));
    ctx.font = "11px 'JetBrains Mono', monospace";
    ctx.textBaseline = "alphabetic";
    if (top) {
      izChiz(top.yol, top.kuch);
      if (top.choqqi) {                                      // eng baland nuqta va uning balandligi
        const cx = X(top.choqqi[0]), cy = Y(top.choqqi[1]);
        ctx.globalAlpha = top.kuch;
        ctx.strokeStyle = ctx.fillStyle = rang.oq; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(cx, cy, 3.5, 0, Math.PI * 2); ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillText(`H ${top.choqqi[1].toFixed(1)} m`, cx, Math.max(12, cy - 22));
        ctx.globalAlpha = 1;
      }
      topChiz(top.x, top.y, top.aylanish, top.kuch);
    } else {
      topChiz(BOSH_X, R, 0, 1);
    }

    // Pastda: shu mo'ljal uchun hisoblangan burchak va tezlik
    ctx.fillStyle = rang.xira;
    ctx.textAlign = "left";
    ctx.fillText(`α = ${Math.round((alfa * 180) / Math.PI)}°   v = ${v.toFixed(1)} m/s   g = ${G} m/s²`, X(BOSH_X) - R * k, yer + 24);
  }


  // --- Animatsiya: faqat bosh qism ekranda ko'rinib turganda ishlaydi (batareya tejaladi) ---
  let raqam = 0, oxirgi = 0, qoldiq = 0, korinadi = false;

  function kadr(hozir) {
    const o = chekla((hozir - oxirgi) / 1000, 0, 0.05);
    oxirgi = hozir;
    const nishon = sichqoncha ? joyla(sichqoncha.x, sichqoncha.y) : avto();
    const s = 1 - Math.exp(-o * 9);                          // mo'ljal sichqonchaga silliq yetib boradi
    moljal.x += (nishon.x - moljal.x) * s;
    moljal.y += (nishon.y - moljal.y) * s;

    izlar.forEach((iz) => (iz.kuch -= o * 0.45));
    izlar = izlar.filter((iz) => iz.kuch > 0);

    if (top) {
      qoldiq += o * TEZ;
      while (qoldiq >= DT) { qadam(top); qoldiq -= DT; }
      top.yol.push([top.x, top.y]);
      if (top.sakrash >= 3 || top.t > 5) {                   // uch marta sakragach — so'nib yo'qoladi
        top.kuch -= o * 2.2;
        if (top.kuch <= 0) {
          top = null;
          kutish = DAM;
          navbat = (navbat + 1) % NUQTALAR.length;           // avtomatik rejimda — keyingi nuqta
          if (barmoq) sichqoncha = null;                     // barmoq bilan tanlangan nuqta endi bo'shaydi
        }
      }
    } else if ((kutish -= o) <= 0) zarba();

    chiz();
    raqam = requestAnimationFrame(kadr);
  }

  function yurit() {
    cancelAnimationFrame(raqam);
    if (harakatKam || !korinadi || document.hidden) return;
    oxirgi = performance.now();
    raqam = requestAnimationFrame(kadr);
  }

  // Animatsiyani o'chirib qo'yganlar uchun: bitta harakatsiz rasm (to'p eng baland nuqtada)
  function harakatsiz() {
    moljal = avto();
    izlar = []; top = null; zarba();
    while (!top.choqqi) { qadam(top); top.yol.push([top.x, top.y]); }
    chiz();
  }

  // --- Boshqaruv ---
  const nuqta = (e) => {
    const q = canvas.getBoundingClientRect();
    return { x: (e.clientX - q.left) / k, y: (yer - (e.clientY - q.top)) / k };
  };
  if (!harakatKam) {
    maydon.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { barmoq = false; sichqoncha = nuqta(e); } });
    maydon.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") sichqoncha = null; });
    canvas.addEventListener("click", (e) => {                 // bosilsa — to'p darhol o'sha nuqtaga uchadi
      const n = nuqta(e);
      barmoq = e.pointerType !== "mouse";
      if (barmoq) sichqoncha = n;
      moljal = joyla(n.x, n.y);
      zarba();
    });
  }

  new ResizeObserver(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const q = canvas.getBoundingClientRect();
    w = q.width; h = q.height;
    if (!w) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    k = w / ENI;
    yer = h - 38;                                            // pastda yozuv uchun joy
    R = Math.max(11, Math.min(15, w / 34)) / k;              // to'p har qanday ekranda yaxshi ko'rinsin
    moljal = joyla(moljal.x, moljal.y);
    if (harakatKam) harakatsiz(); else chiz();
  }).observe(canvas);

  new IntersectionObserver(([e]) => { korinadi = e.isIntersecting; yurit(); }).observe(canvas);
  document.addEventListener("visibilitychange", yurit);
  document.fonts?.ready.then(chiz);
})();
