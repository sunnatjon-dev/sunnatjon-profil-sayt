// =========================================================
// lab-penalti.js — Penalti o'yini (futbol + fizika)
// =========================================================
//
// To'p 11 metrdan tepiladi. Havo qarshiligini hisobga olmaymiz, lekin harakat UCH o'lchamda:
//   x — chapga/o'ngga,  y — balandlik,  z — darvoza tomonga
//   x(t) = v·cosα·sinφ·t
//   z(t) = v·cosα·cosφ·t
//   y(t) = r + v·sinα·t − g·t²/2
// To'p yerga tegsa — sakraydi (tezligining bir qismini yo'qotadi), keyin yumalaydi.
//
// Darvozabon zarba paytida bir tomonni "taxmin qiladi" va 0.18 s dan keyin sakraydi.
// Shuning uchun KUCHLI zarba tezroq yetib boradi va darvozabon ulgurmaydi.
// Lekin kuchli zarbaning aniqligi pastroq — to'p mo'ljaldan biroz chetga og'adi (haqiqiy futboldagi kabi).
//
// Hamma narsa (...)() ichida — boshqa fayllardagi nomlar bilan aralashib ketmasligi uchun.
(() => {
  const canvas = document.getElementById("p-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const sayyoralar = { yer: 9.81, mars: 3.71, oy: 1.62 };   // erkin tushish tezlanishi (g), m/s²

  // CSS'dagi ranglarni olamiz — shunda rang faqat bitta joyda (style.css) turadi
  const css = (nom) => getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
  const ranglar = {};
  ["ink", "muted", "rule", "accent", "field"].forEach((nom) => (ranglar[nom] = css("--" + nom)));

  const yonInput = document.getElementById("p-yon");
  const burchakInput = document.getElementById("p-burchak");
  const kuchInput = document.getElementById("p-kuch");
  const xabarEl = document.getElementById("p-msg");
  const ballEl = document.getElementById("p-ball");
  const seriyaEl = document.getElementById("p-seriya");
  const natija = {
    vaqt: document.getElementById("p-vaqt"),
    balandlik: document.getElementById("p-balandlik"),
    kmh: document.getElementById("p-kmh"),
  };

  // --- O'lchamlar (FIFA qoidalari bo'yicha), metrda ---
  const MASOFA = 11;          // penalti nuqtasidan darvoza chizig'igacha
  const ENI = 7.32 / 2;       // darvozaning yarim kengligi
  const BOYI = 2.44;          // darvoza balandligi
  const USTUN = 0.12;         // ustun qalinligi
  const R = 0.11;             // to'p radiusi
  const DARVOZABON_Z = 10.6;  // darvozabon chiziqdan biroz oldinda turadi
  const DT = 1 / 240;         // hisoblash qadami, s
  const SEKIN = 2.4;          // animatsiya necha marta sekinlashtirilgan (aks holda ko'z ilg'amaydi)
  const SERIYA = 5, KERAK = 3;

  const radian = (g) => (g * Math.PI) / 180;

  const p = {
    g: sayyoralar.yer,        // boshida — Yer
    zarba: null,              // oxirgi zarba (uchish yo'li, natija)
    darvozabon: { yon: 0 },   // -1 chapga, 0 joyida, 1 o'ngga
    t: 0,                     // animatsiya vaqti
    yuryapti: false,
    seriya: [],               // joriy seriyadagi natijalar (true = gol)
    gollar: 0, zarbalar: 0, yutuqlar: 0,
  };


  // --- 1. Fizika: to'pning uchish yo'lini qadam-baqadam hisoblaymiz ---
  function uchir(v, alfa, fi) {
    let x = 0, y = R, z = 0, t = 0;
    let vx = v * Math.cos(alfa) * Math.sin(fi);
    let vz = v * Math.cos(alfa) * Math.cos(fi);
    let vy = v * Math.sin(alfa);
    const yol = [{ t, x, y, z }];
    let chiziqda = null;                                   // to'p darvoza chizig'idan o'tgan payt

    while (t < 4 && z < MASOFA + 4) {
      t += DT;
      x += vx * DT;
      z += vz * DT;
      vy -= p.g * DT;
      y += vy * DT;
      if (y < R) {                                         // yerga tegdi
        y = R;
        if (vy < -0.8) { vy = -vy * 0.45; vx *= 0.8; vz *= 0.8; }   // sakradi
        else vy = 0;                                       // yumalayapti
      }
      const oldingi = yol[yol.length - 1];
      if (!chiziqda && z >= MASOFA) {
        const k = (MASOFA - oldingi.z) / (z - oldingi.z);  // aynan chiziqdagi nuqtani topamiz
        chiziqda = {
          t: oldingi.t + k * DT,
          x: oldingi.x + k * (x - oldingi.x),
          y: oldingi.y + k * (y - oldingi.y),
        };
      }
      yol.push({ t, x, y, z });
    }
    return { yol, chiziqda, v };
  }

  // Surgichlardagi qiymatlar bo'yicha mo'ljal (tasodifiy og'ishsiz)
  function moljal() {
    return uchir(Number(kuchInput.value), radian(Number(burchakInput.value)), radian(Number(yonInput.value)));
  }

  // Kuchli zarba — kamroq aniq: og'ish (gradusda) tezlik oshgani sari tez o'sadi
  const ogish = (v) => 0.35 + 2.0 * ((v - 12) / 20) ** 2;
  // "Qo'ng'iroqsimon" tasodifiy son (Box–Muller usuli): ko'pincha 0 ga yaqin, ba'zan uzoqroq
  function tasodif() {
    return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  }


  // --- 2. Darvozabon ---
  // t vaqtda darvozabon qayerda? Taxmin qilgan tomoniga sakraydi; joyida qolsa — to'p tomonga qadam tashlaydi.
  function darvozabonHolati(t, toPx = 0) {
    const d = p.darvozabon;
    if (d.yon === 0) {
      const siljish = Math.max(0, t - 0.3) * 3.2;
      return { x: Math.sign(toPx) * Math.min(Math.abs(toPx), siljish), egilish: 0 };
    }
    const siljish = Math.min(2.4, Math.max(0, t - 0.18) * 6.5);
    return { x: d.yon * siljish, egilish: d.yon * Math.min(1, siljish / 2.4) };
  }

  function ushladimi(nuqta) {
    const h = darvozabonHolati(nuqta.t, nuqta.x);
    const qamrov = p.darvozabon.yon === 0 ? 0.85 : 1.05;   // qo'llar yetadigan masofa (har tomonga), m
    const boy = p.darvozabon.yon === 0 ? 2.35 : 2.2;       // qo'llar yetadigan balandlik, m
    return Math.abs(nuqta.x - h.x) <= qamrov + R && nuqta.y <= boy + R;
  }

  // Zarba natijasi: gol / ushladi / ustun / tepa / yon
  function hakam(nuqta) {
    if (!nuqta) return "yon";
    const ax = Math.abs(nuqta.x);
    if (ax <= ENI - R && nuqta.y <= BOYI - R) return ushladimi(nuqta) ? "ushladi" : "gol";
    if (ax < ENI + USTUN + R && nuqta.y < BOYI + USTUN + R) return "ustun";
    return nuqta.y > BOYI ? "tepa" : "yon";
  }


  // --- 3. Chizish: zarba beruvchining orqasidan "kamera" bilan qaraymiz ---
  let olcham = { w: 0, h: 0 };
  const KAMERA = { z: -9, y: 1.6 };                        // kamera to'pdan 9 m orqada, 1.6 m balandda

  function kamera() {
    const { w, h } = olcham;
    const f = Math.min(2.5 * w, 3.4 * h);                  // "fokus" — rasm masshtabi (tor ekranda darvoza kattaroq)
    const ufq = 0.16 * h + 0.042 * f;                      // ufq chizig'i (juda uzoqdagi nuqtalar)
    return {
      f, ufq,
      // 3D nuqta (metr) → ekrandagi nuqta (piksel) + shu chuqurlikda 1 metr necha piksel
      P: (x, y, z) => {
        const d = z - KAMERA.z;
        return [w / 2 + (f * x) / d, ufq - (f * (y - KAMERA.y)) / d, f / d];
      },
      // Ekrandagi nuqta → darvoza tekisligidagi nuqta (sichqoncha bilan mo'ljal olish uchun)
      teskari: (sx, sy) => {
        const d = MASOFA - KAMERA.z;
        return { x: ((sx - w / 2) * d) / f, y: KAMERA.y - ((sy - ufq) * d) / f };
      },
    };
  }

  function chiziq(k, nuqtalar) {
    ctx.beginPath();
    nuqtalar.forEach(([x, y, z], i) => {
      const [sx, sy] = k.P(x, y, z);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
  }

  function maydon(k) {
    const { w } = olcham;
    // Maysa yo'laklari (2 m dan)
    for (let z = -6; z < 40; z += 2) {
      if (Math.floor(z / 2) % 2 === 0) continue;
      const [x1, y1] = k.P(-60, 0, z), [x2, y2] = k.P(60, 0, z);
      const [x3, y3] = k.P(60, 0, z + 2), [x4, y4] = k.P(-60, 0, z + 2);
      ctx.beginPath();
      ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
      ctx.fillStyle = "rgba(139, 92, 246, 0.05)";
      ctx.fill();
    }
    // Ufq chizig'i
    ctx.strokeStyle = ranglar.rule;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, k.ufq + 0.5); ctx.lineTo(w, k.ufq + 0.5); ctx.stroke();

    // Maydon chiziqlari: darvoza chizig'i, darvoza maydoni (5.5 m), jarima maydoni (16.5 m)
    ctx.strokeStyle = "rgba(242, 238, 255, 0.35)";
    ctx.lineWidth = 1.2;
    chiziq(k, [[-40, 0, MASOFA], [40, 0, MASOFA]]);
    chiziq(k, [[-9.16, 0, MASOFA], [-9.16, 0, MASOFA - 5.5], [9.16, 0, MASOFA - 5.5], [9.16, 0, MASOFA]]);
    chiziq(k, [[-20.16, 0, MASOFA], [-20.16, 0, MASOFA - 16.5], [20.16, 0, MASOFA - 16.5], [20.16, 0, MASOFA]]);
    // Penalti nuqtasi
    const [nx, ny, s] = k.P(0, 0, 0);
    ctx.fillStyle = "rgba(242, 238, 255, 0.5)";
    ctx.beginPath(); ctx.ellipse(nx, ny, s * 0.09, s * 0.03, 0, 0, Math.PI * 2); ctx.fill();
  }

  function tor(k) {
    // Darvoza to'ri: orqa devor (2 m orqada) va yon devorlar
    const ORQA = MASOFA + 2, TEPA = 2.0;
    ctx.strokeStyle = "rgba(196, 181, 253, 0.16)";
    ctx.lineWidth = 1;
    for (let x = -ENI; x <= ENI + 0.01; x += 0.4) chiziq(k, [[x, 0, ORQA], [x, TEPA, ORQA], [x, BOYI, MASOFA]]);
    for (let y = 0; y <= TEPA + 0.01; y += 0.4) chiziq(k, [[-ENI, y, ORQA], [ENI, y, ORQA]]);
    [-ENI, ENI].forEach((x) => {
      for (let y = 0; y <= BOYI; y += 0.4) chiziq(k, [[x, y, MASOFA], [x, y * (TEPA / BOYI), ORQA]]);
      for (let z = MASOFA; z <= ORQA + 0.01; z += 0.5) chiziq(k, [[x, 0, z], [x, BOYI - (z - MASOFA) * ((BOYI - TEPA) / 2), z]]);
    });
  }

  function ramka(k) {
    // Ustunlar va to'sin — qalin oq chiziq
    const [, , s] = k.P(0, 0, MASOFA);
    ctx.strokeStyle = ranglar.ink;
    ctx.lineWidth = Math.max(3, USTUN * s);
    ctx.lineCap = "square";
    ctx.lineJoin = "miter";
    const c = ENI + USTUN / 2;
    chiziq(k, [[-c, 0, MASOFA], [-c, BOYI + USTUN / 2, MASOFA], [c, BOYI + USTUN / 2, MASOFA], [c, 0, MASOFA]]);
    ctx.lineCap = "butt";
  }

  function darvozabonniChiz(k, holat) {
    const [sx, sy, s] = k.P(holat.x, 1.0 - 0.35 * Math.abs(holat.egilish), DARVOZABON_Z);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(holat.egilish * radian(72));
    ctx.scale(s, s);                                       // endi 1 birlik = 1 metr
    ctx.lineWidth = 1.4 / s;
    ctx.strokeStyle = ranglar.ink;
    ctx.lineCap = "round";
    // Oyoqlar
    ctx.lineWidth = 0.13;
    ctx.beginPath(); ctx.moveTo(-0.1, 0.05); ctx.lineTo(-0.2, 0.95); ctx.moveTo(0.1, 0.05); ctx.lineTo(0.2, 0.95); ctx.stroke();
    // Qo'llar (tepaga ko'tarilgan) va qo'lqoplar
    ctx.lineWidth = 0.1;
    ctx.beginPath(); ctx.moveTo(-0.2, -0.55); ctx.lineTo(-0.5, -1.05); ctx.moveTo(0.2, -0.55); ctx.lineTo(0.5, -1.05); ctx.stroke();
    ctx.fillStyle = ranglar.ink;
    [[-0.52, -1.1], [0.52, -1.1]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 0.09, 0, Math.PI * 2); ctx.fill(); });
    // Tana (binafsha forma) va bosh
    ctx.fillStyle = ranglar.accent;
    ctx.fillRect(-0.22, -0.68, 0.44, 0.72);
    ctx.lineWidth = 1.2 / s;
    ctx.strokeRect(-0.22, -0.68, 0.44, 0.72);
    ctx.fillStyle = ranglar.ink;
    ctx.beginPath(); ctx.arc(0, -0.86, 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function topniChiz(k, nuqta) {
    // Soya (yerda) va to'p
    const [gx, gy, gs] = k.P(nuqta.x, 0, nuqta.z);
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath(); ctx.ellipse(gx, gy, Math.max(2, R * gs * 1.1), Math.max(1, R * gs * 0.35), 0, 0, Math.PI * 2); ctx.fill();
    const [bx, by, bs] = k.P(nuqta.x, nuqta.y, nuqta.z);
    const r = Math.max(2.5, R * bs);
    ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fillStyle = ranglar.ink;
    ctx.fill();
    // To'pdagi naqsh (bitta qora "besh burchak")
    ctx.fillStyle = ranglar.field;
    ctx.beginPath(); ctx.arc(bx + r * 0.15, by - r * 0.1, r * 0.38, 0, Math.PI * 2); ctx.fill();
  }

  function moljalniChiz(k) {
    const m = moljal().chiziqda;
    if (!m) return;
    const [mx, my] = k.P(m.x, m.y, MASOFA);
    const nishonda = Math.abs(m.x) <= ENI - R && m.y <= BOYI - R;
    ctx.strokeStyle = nishonda ? css("--accent-text") : ranglar.muted;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(mx, my, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mx - 15, my); ctx.lineTo(mx - 5, my); ctx.moveTo(mx + 5, my); ctx.lineTo(mx + 15, my);
    ctx.moveTo(mx, my - 15); ctx.lineTo(mx, my - 5); ctx.moveTo(mx, my + 5); ctx.lineTo(mx, my + 15);
    ctx.stroke();
  }

  // t vaqtda to'p qayerda (uchish yo'lidan olamiz)
  function topJoyi(zarba, t) {
    const i = Math.max(0, Math.min(zarba.yol.length - 1, Math.floor(t / DT)));
    return zarba.yol[i];
  }

  const SARLAVHA = {
    gol: () => T("GOL!", "GOAL!"),
    ushladi: () => T("USHLADI!", "SAVED!"),
    ustun: () => T("USTUN!", "POST!"),
    tepa: () => T("TEPADAN", "OVER"),
    yon: () => T("YONDAN", "WIDE"),
  };

  function chiz() {
    if (!olcham.w) return;
    const { w, h } = olcham;
    const k = kamera();
    ctx.clearRect(0, 0, w, h);

    maydon(k);
    tor(k);

    const z = p.zarba;
    const top = z ? topJoyi(z, p.t) : { x: 0, y: R, z: 0 };
    const holat = darvozabonHolati(z ? p.t : 0, z?.chiziqda?.x || 0);

    // Kim oldinda bo'lsa — o'sha keyin chiziladi (uzoqdagi narsa yaqindagisi ortida qoladi)
    if (top.z > MASOFA) topniChiz(k, top);
    ramka(k);
    if (top.z > DARVOZABON_Z && top.z <= MASOFA) topniChiz(k, top);
    darvozabonniChiz(k, holat);
    if (top.z <= DARVOZABON_Z) topniChiz(k, top);
    if (!p.yuryapti && !z?.natija) moljalniChiz(k);

    // Yozuvlar
    ctx.font = "11px 'JetBrains Mono', monospace";
    ctx.fillStyle = ranglar.muted;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.fillText(`g = ${p.g} m/s²`, 12, 12);
    if (p.yuryapti) ctx.fillText(T(`sekinlashtirilgan ×${SEKIN}`, `slow motion ×${SEKIN}`), 12, 28);
    // Seriya: ● gol, ✕ gol emas, ○ hali tepilmagan
    ctx.textAlign = "right";
    const belgilar = Array.from({ length: SERIYA }, (_, i) => (i < p.seriya.length ? (p.seriya[i] ? "●" : "✕") : "○"));
    ctx.fillText(belgilar.join(" "), w - 12, 12);

    // Natija — katta yozuv
    if (z?.natija && !p.yuryapti) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `800 ${Math.round(Math.min(64, w / 9))}px Archivo, 'Arial Black', sans-serif`;
      ctx.fillStyle = z.natija === "gol" ? css("--accent-text") : ranglar.ink;
      ctx.shadowColor = css("--glow");
      ctx.shadowBlur = z.natija === "gol" ? 30 : 0;
      ctx.fillText(SARLAVHA[z.natija](), w / 2, kamera().P(0, 0, 4)[1]);   // darvoza va to'p orasidagi bo'sh maydonda
      ctx.shadowBlur = 0;
    }
  }


  // --- 4. Zarba va animatsiya ---
  let kadrId = 0;

  // Xabarni funksiya sifatida eslab qolamiz — til almashganda o'sha xabarni yangi tilda qayta yozish uchun
  function xabarYoz(matnFn) {
    p.xabarFn = matnFn;
    xabarEl.textContent = matnFn ? matnFn() : "";
  }

  function zarba() {
    if (p.yuryapti) return;
    if (p.seriya.length >= SERIYA) { p.seriya = []; seriyaniYoz(); }   // yangi seriya

    const v = Number(kuchInput.value);
    const xato = ogish(v);
    const alfa = radian(Math.max(0, Number(burchakInput.value) + tasodif() * xato * 0.6));
    const fi = radian(Number(yonInput.value) + tasodif() * xato);
    p.zarba = uchir(v, alfa, fi);
    p.zarba.natija = null;
    p.zarba.moljal = moljal().chiziqda;   // og'ishni zarba paytidagi mo'ljaldan hisoblaymiz (uchayotganda surgich qimirlasa ham)

    // Darvozabon tomonni taxmin qiladi: 40% chap, 40% o'ng, 20% joyida qoladi
    const r = Math.random();
    p.darvozabon.yon = r < 0.4 ? -1 : r < 0.8 ? 1 : 0;
    xabarYoz(null);
    // Maydon ekranda to'liq ko'rinmayotgan bo'lsa (masalan, yotqizilgan telefonda) — o'sha yerga olib boramiz
    const joy = canvas.getBoundingClientRect();
    if (joy.top < 0 || joy.bottom > window.innerHeight) canvas.scrollIntoView({ behavior: harakatKam ? "auto" : "smooth", block: "nearest" });

    // Animatsiya qayerda to'xtaydi: gol — to'rda, ushladi/ustun — chiziqda, aks holda uchib ketadi
    const natijaTuri = hakam(p.zarba.chiziqda);
    const yol = p.zarba.yol;
    const chiziqT = p.zarba.chiziqda?.t ?? yol[yol.length - 1].t;
    let oxiri = yol[yol.length - 1].t;
    if (natijaTuri === "gol") oxiri = (yol.find((n) => n.z >= MASOFA + 1.7) || yol[yol.length - 1]).t;
    else if (natijaTuri === "ushladi" || natijaTuri === "ustun") oxiri = chiziqT;
    else oxiri = Math.min(oxiri, chiziqT + 0.35);

    if (harakatKam) { p.t = oxiri; tugadi(natijaTuri); return; }   // animatsiyasiz rejim

    p.yuryapti = true;
    p.t = 0;
    let oldingi = performance.now();
    cancelAnimationFrame(kadrId);
    const kadr = (hozir) => {
      if (!p.yuryapti) return;
      // Birinchi kadr vaqti "oldingi"dan sal oldin bo'lishi mumkin — manfiy qadam bo'lmasligi uchun 0 dan kichik qilmaymiz
      p.t += Math.max(0, Math.min(0.05, (hozir - oldingi) / 1000)) / SEKIN;
      oldingi = hozir;
      if (p.t >= oxiri) { p.t = oxiri; p.yuryapti = false; tugadi(natijaTuri); return; }
      chiz();
      kadrId = requestAnimationFrame(kadr);
    };
    kadrId = requestAnimationFrame(kadr);
  }

  function tugadi(turi) {
    p.yuryapti = false;
    p.zarba.natija = turi;
    const gol = turi === "gol";
    p.zarbalar++;
    if (gol) p.gollar++;
    p.seriya.push(gol);
    ballEl.textContent = T(`Gol: ${p.gollar} / ${p.zarbalar}`, `Goals: ${p.gollar} / ${p.zarbalar}`);

    const n = p.zarba.chiziqda;
    const m = p.zarba.moljal;
    const farq = n && m ? Math.hypot(n.x - m.x, n.y - m.y) : 0;
    const vaqt = n ? n.t.toFixed(2) : "—";
    xabarYoz(() => {
      const matnlar = {
        gol: T(`⚽ GOL! To‘p ${vaqt} s da yetib bordi — darvozabon ulgurmadi.`, `⚽ GOAL! The ball arrived in ${vaqt} s — the keeper was too slow.`),
        ushladi: T("🧤 Darvozabon ushladi. Kuchliroq yoki burchakka yaqinroq tepib ko‘ring.", "🧤 Saved. Try a harder shot or aim closer to the corner."),
        ustun: T("🔔 Ustunga tegdi! Sal ichkariroqqa mo‘ljal oling.", "🔔 Hit the woodwork! Aim a little further inside."),
        tepa: T(`↑ Tepadan o‘tib ketdi${n ? ` (${n.y.toFixed(1)} m)` : ""}. Ko‘tarilish burchagini kamaytiring.`, `↑ Over the bar${n ? ` (${n.y.toFixed(1)} m)` : ""}. Lower the angle.`),
        yon: T("↔ Darvozadan yonga chiqdi. Yo‘nalishni o‘zgartiring.", "↔ Wide of the goal. Change the direction."),
      };
      let matn = matnlar[turi];
      if (farq > 0.2) matn += T(` (Kuchli zarba: to‘p mo‘ljaldan ${farq.toFixed(1)} m og‘di.)`, ` (Power shot: the ball drifted ${farq.toFixed(1)} m off target.)`);
      return matn;
    });

    // Rekordlar va xarita uchun: to'p darvoza chizig'ini qayerda kesib o'tdi
    rekord.gollar += gol ? 1 : 0;
    rekord.jami += 1;
    if (n) {
      rekord.zarbalar.push({ x: Math.round(n.x * 100) / 100, y: Math.round(n.y * 100) / 100, gol });
      if (rekord.zarbalar.length > XARITADA) rekord.zarbalar.shift();
    }

    if (p.seriya.length === SERIYA) {
      const soni = p.seriya.filter(Boolean).length;
      rekord.eng = Math.max(rekord.eng ?? 0, soni);
      if (soni >= KERAK) {
        rekord.yutuq++;
        p.yutuqlar++;
        if (typeof xabar === "function") xabar(T("🏆 Penalti seriyasi yutildi!", "🏆 Penalty shoot-out won!"));
      }
    }
    seriyaniYoz();
    saqla();
    rekordlarniYoz();
    chiz();
  }

  // Seriya yozuvi holatdan yasaladi — shuning uchun til almashganda ham to'g'ri qoladi
  function seriyaniYoz() {
    const soni = p.seriya.filter(Boolean).length;
    if (p.seriya.length < SERIYA) {
      seriyaEl.textContent = T(`${SERIYA} ta zarbadan ${KERAK} ta gol uring`, `Score ${KERAK} goals from ${SERIYA} kicks`);
    } else if (soni >= KERAK) {
      seriyaEl.textContent = T(`🏆 Seriya yutildi: ${soni} / ${SERIYA}! Yana bittasi?`, `🏆 Shoot-out won: ${soni} / ${SERIYA}! One more?`);
    } else {
      seriyaEl.textContent = T(`Seriya: ${soni} / ${SERIYA}. Yana urinib ko‘ring — kamida ${KERAK} ta kerak.`, `Shoot-out: ${soni} / ${SERIYA}. Try again — you need at least ${KERAK}.`);
    }
  }


  // --- 5. Rekordlar va zarbalar xaritasi ---
  // Brauzer xotirasida (localStorage) saqlanadi: sahifani yopib-ochsangiz ham yo'qolmaydi.
  const REKORD_KALIT = "penalti-rekord";
  const XARITADA = 12;                                     // xaritada nechta oxirgi zarba ko'rinadi
  const bosh = () => ({ eng: null, gollar: 0, jami: 0, yutuq: 0, zarbalar: [] });
  let rekord = bosh();
  try { rekord = { ...bosh(), ...JSON.parse(localStorage.getItem(REKORD_KALIT) || "{}") }; } catch (e) {}
  if (!Array.isArray(rekord.zarbalar)) rekord.zarbalar = [];   // xotira buzilgan bo'lsa ham sayt ishlayversin
  const saqla = () => { try { localStorage.setItem(REKORD_KALIT, JSON.stringify(rekord)); } catch (e) {} };

  function rekordlarniYoz() {
    document.getElementById("p-rek-seriya").textContent = rekord.eng === null ? "—" : `${rekord.eng}/${SERIYA}`;
    document.getElementById("p-rek-gol").textContent = rekord.gollar;
    document.getElementById("p-rek-yutuq").textContent = rekord.yutuq;
    const foiz = rekord.jami ? Math.round((rekord.gollar / rekord.jami) * 100) : 0;
    document.getElementById("p-rek-foiz").textContent = rekord.jami ? `${foiz}% · ${rekord.gollar} / ${rekord.jami}` : "—";
    document.getElementById("p-rek-bar").style.width = foiz + "%";
    xaritaniChiz();
  }

  // Darvozaning old tomondan sxemasi: 1 metr = 55 piksel, nuqtalar — oxirgi zarbalar
  function xaritaniChiz() {
    const svg = document.getElementById("p-xarita");
    if (!svg) return;
    const K = 55, X0 = 300, Y0 = 215;                      // markaz va yer chizig'i
    const px = (m) => Math.min(588, Math.max(12, X0 + m * K));
    const py = (m) => Math.min(Y0 - 4, Math.max(12, Y0 - m * K));
    const chap = X0 - ENI * K, ong = X0 + ENI * K, tepa = Y0 - BOYI * K;
    let s = `<path d="M0 ${Y0} H600" stroke="rgba(242,238,255,.3)"/>`;
    for (let x = chap + 22; x < ong; x += 22) s += `<path d="M${x} ${tepa} V${Y0}" stroke="rgba(196,181,253,.13)"/>`;
    for (let y = tepa + 22; y < Y0; y += 22) s += `<path d="M${chap} ${y} H${ong}" stroke="rgba(196,181,253,.13)"/>`;
    s += `<path d="M${chap} ${Y0} V${tepa} H${ong} V${Y0}" fill="none" stroke="${ranglar.ink}" stroke-width="6"/>`;

    rekord.zarbalar.forEach((z, i) => {
      const x = px(z.x), y = py(z.y);
      s += z.gol
        ? `<circle cx="${x}" cy="${y}" r="8" fill="${ranglar.accent}" stroke="${ranglar.ink}" stroke-width="1.5"/>`
        : `<path d="M${x - 6} ${y - 6}l12 12M${x + 6} ${y - 6}l-12 12" stroke="${ranglar.muted}" stroke-width="3" stroke-linecap="round"/>`;
      if (i === rekord.zarbalar.length - 1) {                 // eng oxirgi zarba — halqa bilan
        s += `<circle cx="${x}" cy="${y}" r="15" fill="none" stroke="${css("--accent-text")}" stroke-width="1.5" stroke-dasharray="3 3"/>`;
      }
    });
    if (!rekord.zarbalar.length) {
      const yozuv = (y, matn) => `<text x="300" y="${y}" text-anchor="middle" dominant-baseline="middle" fill="${ranglar.muted}" font-family="JetBrains Mono, monospace" font-size="22">${matn}</text>`;
      const orta = (tepa + Y0) / 2;                           // ikki qator: ustunlarga tegmaydi, telefonda ham o'qiladi
      s += yozuv(orta - 16, T("Hali zarba yo‘q.", "No shots yet.")) + yozuv(orta + 16, T("Birinchisini tepib ko‘ring!", "Take your first one!"));
    }
    svg.innerHTML = s;
  }

  document.getElementById("p-rek-tozala")?.addEventListener("click", () => {
    if (!confirm(T("Barcha rekordlar va xarita o‘chirilsinmi?", "Delete all records and the shot map?"))) return;
    rekord = bosh();
    saqla();
    rekordlarniYoz();
  });


  // --- 6. Boshqaruv ---
  // Surgichlar yonidagi yozuvlar va hisob (zarbaga tegmaydi — til almashganda ham shu chaqiriladi)
  function surgichYozuvlari() {
    const yon = Number(yonInput.value);
    const tomon = yon === 0 ? T("to‘g‘riga", "straight") : `${Math.abs(yon)}° ${yon < 0 ? T("chapga", "left") : T("o‘ngga", "right")}`;
    document.getElementById("p-out-yon").textContent = tomon;
    document.getElementById("p-out-burchak").textContent = burchakInput.value + "°";
    document.getElementById("p-out-kuch").textContent = kuchInput.value + " m/s";
    yonInput.setAttribute("aria-valuetext", tomon);
    burchakInput.setAttribute("aria-valuetext", burchakInput.value + T(" gradus", " degrees"));
    kuchInput.setAttribute("aria-valuetext", kuchInput.value + T(" metr sekundiga", " metres per second"));

    // Mo'ljal bo'yicha hisob (og'ishsiz)
    const m = moljal().chiziqda;
    natija.vaqt.textContent = m ? m.t.toFixed(2) : "—";
    natija.balandlik.textContent = m ? m.y.toFixed(2) : "—";
    natija.kmh.textContent = Math.round(Number(kuchInput.value) * 3.6);
  }

  // Surgich qimirlatildi: yozuvlarni yangilab, oxirgi zarbani maydondan olib tashlaymiz (yangi mo'ljal ko'rinsin)
  function surgichlar() {
    surgichYozuvlari();
    if (!p.yuryapti) { if (p.zarba) p.zarba.natija = null; p.zarba = null; chiz(); }
  }
  [yonInput, burchakInput, kuchInput].forEach((el) => el.addEventListener("input", surgichlar));

  document.querySelectorAll('input[name="p-sayyora"]').forEach((tanlov) =>
    tanlov.addEventListener("change", () => {
      p.g = sayyoralar[tanlov.value];
      surgichlar();
      xabarYoz(() => T(`g = ${p.g} m/s² — to‘p endi boshqacha uchadi!`, `g = ${p.g} m/s² — the ball flies differently now!`));
    })
  );

  document.getElementById("p-form").addEventListener("submit", (e) => { e.preventDefault(); zarba(); });
  document.getElementById("p-qayta").addEventListener("click", () => {
    p.yuryapti = false;
    p.zarba = null;
    p.seriya = [];
    p.gollar = p.zarbalar = 0;
    ballEl.textContent = T("Gol: 0 / 0", "Goals: 0 / 0");
    seriyaniYoz();
    xabarYoz(null);
    chiz();
  });

  // Darvozaga bosib mo'ljal olish: bosilgan nuqtaga yetib borish uchun kerakli burchaklarni hisoblaymiz
  function moljalOl(e) {
    if (p.yuryapti) return;
    const quti = canvas.getBoundingClientRect();
    const nuqta = kamera().teskari(e.clientX - quti.left, e.clientY - quti.top);

    // Yo'nalish: tg φ = x / 11
    const fi = Math.atan2(nuqta.x, MASOFA);
    // Ko'tarilish: y = D·tgα − g·D²·(1 + tg²α) / (2v²)  → tgα uchun kvadrat tenglama
    const v = Number(kuchInput.value);
    const D = Math.hypot(MASOFA, nuqta.x);                 // to'p bosib o'tadigan gorizontal masofa
    const balandlik = Math.max(0, nuqta.y - R);
    const k = (p.g * D * D) / (2 * v * v);
    const diskriminant = D * D - 4 * k * (k + balandlik);
    let alfa;
    if (balandlik === 0) alfa = 0;                          // yerdan yumalatib tepish
    else if (diskriminant < 0) {
      xabarYoz(() => T("Bu tezlikda u yergacha yetmaydi — zarba tezligini oshiring.", "Too slow to reach that spot — increase the kick speed."));
      return;
    } else alfa = Math.atan((D - Math.sqrt(diskriminant)) / (2 * k));

    const yaxlit = (son, min, max) => Math.min(max, Math.max(min, Math.round(son * 2) / 2));
    yonInput.value = yaxlit((fi * 180) / Math.PI, -20, 20);
    burchakInput.value = yaxlit((alfa * 180) / Math.PI, 0, 25);
    xabarYoz(null);
    surgichlar();
  }
  // Sichqoncha: bosib turib sudrasa ham mo'ljal ergashadi.
  // Telefon (barmoq): faqat "tegib qo'yish"da mo'ljal olinadi — barmoq surilsa, bu sahifani aylantirish, mo'ljal emas.
  let tegish = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") { canvas.setPointerCapture?.(e.pointerId); moljalOl(e); }
    else tegish = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && e.buttons) moljalOl(e); });
  canvas.addEventListener("pointerup", (e) => {
    if (!tegish) return;
    const joyida = Math.hypot(e.clientX - tegish.x, e.clientY - tegish.y) < 10;
    tegish = null;
    if (joyida) moljalOl(e);
  });
  canvas.addEventListener("pointercancel", () => { tegish = null; });

  // Til almashganda yozuvlarni yangilaymiz
  document.addEventListener("til:almashdi", () => {
    rekordlarniYoz();
    surgichYozuvlari();
    seriyaniYoz();
    ballEl.textContent = T(`Gol: ${p.gollar} / ${p.zarbalar}`, `Goals: ${p.gollar} / ${p.zarbalar}`);
    xabarEl.textContent = p.xabarFn ? p.xabarFn() : "";   // oxirgi xabar yangi tilda
    chiz();                                                 // "GOL!" yozuvi ham yangi tilda
  });

  // Canvas o'lchami — ekran zichligini hisobga olamiz (aks holda chiziqlar xira chiqadi)
  new ResizeObserver(() => {
    const dpr = window.devicePixelRatio || 1;
    const quti = canvas.getBoundingClientRect();
    olcham = { w: quti.width, h: quti.height };
    canvas.width = Math.round(quti.width * dpr);
    canvas.height = Math.round(quti.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    chiz();
  }).observe(canvas);

  surgichlar();
  seriyaniYoz();
  ballEl.textContent = T("Gol: 0 / 0", "Goals: 0 / 0");
  rekordlarniYoz();
  document.fonts?.ready.then(chiz);                         // shrift yuklangach yozuvlarni qayta chizamiz
})();
