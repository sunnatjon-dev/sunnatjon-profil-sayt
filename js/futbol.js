// =========================================================
// futbol.js — 3-loyiha: jonli futbol natijalari
// =========================================================
// Ma'lumot OpenLigaDB'dan olinadi (https://www.openligadb.de) — bepul, kalit kerak emas, litsenziyasi ODbL.
// U yerdagi natijalarni ko'ngillilar kiritadi. Bundesliga va Chempionlar ligasi odatda o'yin kuni yangilanadi,
// Premyer-liga esa ko'pincha kechikib to'ldiriladi (pastdagi "jonli: false" shuni bildiradi).
//
// XAVFSIZLIK: API'dan kelgan matnni hech qachon innerHTML bilan yozmaymiz — faqat textContent.
// Shunda kimdir u yerga zararli kod yozib qo'ysa ham, bizda u oddiy matn bo'lib ko'rinadi.
(() => {
  const ildiz = document.getElementById("futbol");
  if (!ildiz) return;

  const API = "https://api.openligadb.de";
  const LIGALAR = {
    bl1: { jonli: true },
    ucl: { jonli: true },
    pl: { jonli: false },
  };
  const DAQIQA = 60 * 1000;
  const OYIN_VAQTI = 160 * DAQIQA;      // boshlanganidan keyin shuncha vaqt "o'yinda" deb hisoblaymiz
  const JADVAL_QISQA = 10;              // jadvalda dastlab nechta jamoa ko'rinadi

  const T = (uz, en) => (document.documentElement.lang === "en" ? en : uz);
  const $ = (id) => document.getElementById(id);

  // Element yasash: el("p", "klass", "matn") — matn doim textContent orqali yoziladi
  function el(teg, klass, matn) {
    const e = document.createElement(teg);
    if (klass) e.className = klass;
    if (matn !== undefined) e.textContent = matn;
    return e;
  }


  // ----- 1. Nomlar va sanalar -----
  // OpenLigaDB — nemis sayti, shuning uchun ba'zi nomlarni tanish ko'rinishga keltiramiz
  const NOMLAR = {
    "Man'City": "Man City", ManU: "Man United", Villa: "Aston Villa", "Chelsea FC": "Chelsea", "Nottm Forest": "Nottingham",
    S04: "Schalke", HSV: "Hamburg", Gladbach: "M’gladbach", Madrid: "Real Madrid", FCB: "Barcelona", Paris: "PSG",
    "AS Rom": "Roma", "Slavia Prag": "Slavia Praha", "AEK Athen": "AEK", "Brügge": "Brugge", Bratislava: "Slovan",
    "Villarreal CF": "Villarreal", "Shakhtar Donetsk": "Shakhtar", "Bodö/Glimt": "Bodø/Glimt", "Como 1907": "Como", "SSC Napoli": "Napoli",
  };
  const jamoaNomi = (j) => {
    const nom = (j.shortName || j.teamName || "?").trim();
    return NOMLAR[nom] || nom;
  };
  // Logotip o'rniga qisqa belgi: "Real Madrid" → "RM", "Bayern" → "BAY"
  const belgi = (nom) => nom.replace(/[^\p{L}\s]/gu, "").split(/\s+/).filter(Boolean)
    .map((s, _, hammasi) => (hammasi.length > 1 ? s[0] : s.slice(0, 3))).join("").slice(0, 3).toUpperCase();

  // "14. Spieltag" → "14-tur", "Viertelfinale Hinspiele" → "Chorak final, 1-o'yin"
  function turNomi(nom) {
    const son = nom.match(/(\d+)\.\s*Spieltag/i);
    if (son) return T(`${son[1]}-tur`, `Round ${son[1]}`);
    const bosqich = [
      [/Achtelfinale/i, T("1/8 final", "Round of 16")],
      [/Viertelfinale/i, T("Chorak final", "Quarter-finals")],
      [/Halbfinale/i, T("Yarim final", "Semi-finals")],
      [/Finale/i, T("Final", "Final")],
      [/Play-?offs?/i, T("Pley-off", "Play-offs")],
    ].find(([andoza]) => andoza.test(nom));
    if (!bosqich) return nom;
    const oyin = /Hinspiel/i.test(nom) ? T(", 1-o‘yin", ", 1st leg") : /Rückspiel/i.test(nom) ? T(", 2-o‘yin", ", 2nd leg") : "";
    return bosqich[1] + oyin;
  }

  const KUNLAR = [["Yakshanba", "Sunday"], ["Dushanba", "Monday"], ["Seshanba", "Tuesday"], ["Chorshanba", "Wednesday"], ["Payshanba", "Thursday"], ["Juma", "Friday"], ["Shanba", "Saturday"]];
  const OYLAR = [["yanvar", "Jan"], ["fevral", "Feb"], ["mart", "Mar"], ["aprel", "Apr"], ["may", "May"], ["iyun", "Jun"], ["iyul", "Jul"], ["avgust", "Aug"], ["sentabr", "Sep"], ["oktabr", "Oct"], ["noyabr", "Nov"], ["dekabr", "Dec"]];
  // Vaqt har bir mehmonning o'z soat mintaqasida chiqadi
  const soat = (d) => String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  function kunNomi(d) {
    const farq = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
    const oy = OYLAR[d.getMonth()];
    const sana = T(`${d.getDate()}-${oy[0]}`, `${d.getDate()} ${oy[1]}`);
    const kun = KUNLAR[d.getDay()];
    const boshi = farq === 0 ? T("Bugun", "Today") : farq === 1 ? T("Ertaga", "Tomorrow") : farq === -1 ? T("Kecha", "Yesterday") : T(kun[0], kun[1]);
    return `${boshi}, ${sana}`;
  }


  // ----- 2. Ma'lumot olish -----
  // Futbol mavsumi yozda boshlanadi: 2026-yil avgust … 2027-yil may → "2026" mavsumi
  const mavsum = () => {
    const bugun = new Date();
    return bugun.getMonth() >= 6 ? bugun.getFullYear() : bugun.getFullYear() - 1;
  };

  async function ol(yol) {
    const bekor = new AbortController();
    const muddat = setTimeout(() => bekor.abort(), 15000);     // 15 soniyada javob kelmasa — kutmaymiz
    try {
      const javob = await fetch(API + yol, { signal: bekor.signal });
      if (!javob.ok) throw new Error("HTTP " + javob.status);
      return await javob.json();
    } finally { clearTimeout(muddat); }
  }

  // API'ning uzun javobidan faqat keraklisini olamiz
  function soddalashtir(m, liga) {
    const boshi = new Date(m.matchDateTimeUTC);
    const gollar = [...(m.goals || [])].sort((a, b) => a.scoreTeam1 + a.scoreTeam2 - b.scoreTeam1 - b.scoreTeam2);
    // Yakuniy hisob — eng oxirgi natija ("HalfTime" — birinchi bo'lim hisobi, u kerak emas)
    const yakun = (m.matchResults || []).filter((r) => r.resultTypeKind !== "HalfTime").sort((a, b) => b.resultOrderID - a.resultOrderID)[0];
    const oxirgiGol = gollar[gollar.length - 1];
    const otdi = Date.now() - boshi;

    let holat = "kutilmoqda";
    if (m.matchIsFinished) holat = "tugadi";
    else if (otdi >= 0) holat = otdi < OYIN_VAQTI ? "jonli" : "nomalum";

    let hisob = null;
    if (holat !== "kutilmoqda") {
      if (holat === "tugadi" && yakun) hisob = [yakun.pointsTeam1, yakun.pointsTeam2];
      else if (oxirgiGol) hisob = [oxirgiGol.scoreTeam1, oxirgiGol.scoreTeam2];
      else if (yakun) hisob = [yakun.pointsTeam1, yakun.pointsTeam2];
      // Gol yo'q. 0:0 deb yozish uchun manba o'yin boshlangach yangilangan bo'lishi shart — aks holda bilmaymiz
      else if (holat === "jonli" && LIGALAR[liga].jonli && m.lastUpdateDateTime >= m.matchDateTime) hisob = [0, 0];
    }

    let uyHisobi = 0;
    return {
      id: m.matchID, boshi, holat, hisob,
      uy: jamoaNomi(m.team1), mehmon: jamoaNomi(m.team2),
      gollar: gollar.map((g) => {
        const uyGoli = g.scoreTeam1 > uyHisobi;                // qaysi jamoaning hisobi oshgan bo'lsa — gol o'shaniki
        uyHisobi = g.scoreTeam1;
        return { uyGoli, daqiqa: g.matchMinute, kim: g.goalGetterName, penalti: g.isPenalty, avto: g.isOwnGoal, hisob: `${g.scoreTeam1}:${g.scoreTeam2}` };
      }),
    };
  }

  const h = {                    // sahifaning hozirgi holati
    liga: "bl1", turlar: [], tur: null, joriyTur: null,
    xom: [], oyinlar: [], jadval: [], keyingi: null,
    vaqt: null, eski: false, hammasi: false, yangiGollar: new Set(),
  };
  let navbat = 0;                // so'rov raqami: eski so'rovning javobi kech kelsa, uni tashlab yuboramiz
  let taymer = 0;

  const kalit = (liga) => "futbol-" + liga;
  function xotiraga() {
    const { turlar, joriyTur, xom, jadval, vaqt } = h;
    try { localStorage.setItem(kalit(h.liga), JSON.stringify({ turlar, joriyTur, xom, jadval, vaqt })); } catch (e) {}
  }
  function xotiradan(liga) {
    try { return JSON.parse(localStorage.getItem(kalit(liga))); } catch (e) { return null; }
  }
  const tartibla = (xom) => xom.map((m) => soddalashtir(m, h.liga)).sort((a, b) => a.boshi - b.boshi);

  // Ligani ochish: joriy tur, turlar ro'yxati va jadval bir vaqtda so'raladi
  async function ligaOch(liga) {
    const raqam = ++navbat;
    clearTimeout(taymer);
    Object.assign(h, { liga, turlar: [], tur: null, joriyTur: null, xom: [], oyinlar: [], jadval: [], keyingi: null, vaqt: null, eski: false, hammasi: false });
    h.yangiGollar.clear();
    try { localStorage.setItem("futbol-liga", liga); } catch (e) {}
    ligalarChiz();
    yuklanmoqda();
    try {
      const [xom, turlar, jadval] = await Promise.all([
        ol(`/getmatchdata/${liga}`),
        ol(`/getavailablegroups/${liga}/${mavsum()}`),
        ol(`/getbltable/${liga}/${mavsum()}`).catch(() => []),   // jadval kelmasa ham o'yinlarni ko'rsatamiz
      ]);
      if (raqam !== navbat) return;
      h.xom = xom;
      h.turlar = turlar.map((t) => ({ n: t.groupOrderID, nom: t.groupName })).sort((a, b) => a.n - b.n);
      h.joriyTur = h.tur = xom[0]?.group.groupOrderID ?? null;
      h.jadval = jadval;
      h.vaqt = Date.now();
      xotiraga();
    } catch (xato) {
      if (raqam !== navbat) return;
      const saqlangan = xotiradan(liga);                         // internet yo'q — oxirgi saqlangan nusxa
      if (!saqlangan) { xatoChiz(() => ligaOch(liga)); return; }
      Object.assign(h, saqlangan, { tur: saqlangan.joriyTur, eski: true });
    }
    h.oyinlar = tartibla(h.xom);
    chizHammasi();
    keyingiTop(raqam);
    rejala();
  }

  // Boshqa turni ko'rish
  async function turOch(n) {
    const raqam = ++navbat;
    clearTimeout(taymer);
    h.tur = n;
    h.yangiGollar.clear();
    turChiz();
    $("f-oyinlar").setAttribute("aria-busy", "true");
    try {
      const xom = await ol(`/getmatchdata/${h.liga}/${mavsum()}/${n}`);
      if (raqam !== navbat) return;
      h.xom = xom;
      h.vaqt = Date.now();
      h.eski = false;
    } catch (xato) {
      if (raqam === navbat) xatoChiz(() => turOch(n));
      return;
    }
    h.oyinlar = tartibla(h.xom);
    turChiz(); oyinlarChiz(); vaqtChiz();
    rejala();
  }

  // Jimgina yangilash: yangi gol bo'lsa — ajratib ko'rsatamiz va e'lon qilamiz
  async function yangila() {
    if (h.tur === null) return;
    const raqam = navbat;
    const oldingi = new Map(h.oyinlar.map((o) => [o.id, o]));
    try {
      const xom = await ol(`/getmatchdata/${h.liga}/${mavsum()}/${h.tur}`);
      if (raqam !== navbat) return;
      h.xom = xom;
      h.vaqt = Date.now();
      h.eski = false;
    } catch (xato) {
      if (raqam === navbat) { h.eski = true; vaqtChiz(); rejala(); }
      return;
    }
    h.oyinlar = tartibla(h.xom);
    h.yangiGollar.clear();
    let tugadi = false;
    h.oyinlar.forEach((o) => {
      const e = oldingi.get(o.id);
      if (!e) return;
      if (e.holat !== "tugadi" && o.holat === "tugadi") tugadi = true;
      if (e.hisob && o.hisob && o.hisob[0] + o.hisob[1] > e.hisob[0] + e.hisob[1]) h.yangiGollar.add(o.id);
    });
    const golli = h.oyinlar.filter((o) => h.yangiGollar.has(o.id));
    if (golli.length) $("f-elon").textContent = "⚽ " + T("GOL!", "GOAL!") + " " + golli.map((o) => `${o.uy} ${o.hisob.join(":")} ${o.mehmon}`).join(" · ");
    if (tugadi || golli.length) {
      const jadval = await ol(`/getbltable/${h.liga}/${mavsum()}`).catch(() => null);
      if (raqam !== navbat) return;
      if (jadval) { h.jadval = jadval; jadvalChiz(); }
    }
    if (h.tur === h.joriyTur) xotiraga();
    oyinlarChiz(); vaqtChiz();
    keyingiTop(raqam);
    rejala();
  }

  // Keyingi yangilash qachon? O'yin ketayotgan bo'lsa — bir daqiqadan keyin, aks holda 10 daqiqadan keyin
  // (yoki navbatdagi o'yin boshlanishi bilan). Serverni bekorga bezovta qilmaymiz.
  function rejala() {
    clearTimeout(taymer);
    if (document.hidden) return;
    const jonli = h.oyinlar.some((o) => o.holat === "jonli");
    const boshlanish = Math.min(...h.oyinlar.filter((o) => o.holat === "kutilmoqda").map((o) => o.boshi - Date.now()));
    taymer = setTimeout(yangila, jonli ? DAQIQA : Math.max(5000, Math.min(10 * DAQIQA, boshlanish + 2000)));
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearTimeout(taymer);
    else if (h.vaqt && Date.now() - h.vaqt > DAQIQA) yangila();
    else if (h.vaqt) rejala();
  });

  // Eng yaqin o'yin: joriy turda qolmagan bo'lsa, keyingi turdan qidiramiz
  async function keyingiTop(raqam) {
    if (h.tur !== h.joriyTur) return;
    const eng = (royxat) => royxat.find((o) => o.holat === "kutilmoqda") || null;
    let topildi = eng(h.oyinlar);
    const keyingiTur = h.turlar.find((t) => t.n > h.joriyTur);
    if (!topildi && keyingiTur && !h.eski) {
      const xom = await ol(`/getmatchdata/${h.liga}/${mavsum()}/${keyingiTur.n}`).catch(() => []);
      if (raqam !== navbat) return;
      topildi = eng(tartibla(xom));
    }
    h.keyingi = topildi;
    keyingiChiz();
  }


  // ----- 3. Chizish -----
  function ligalarChiz() {
    ildiz.querySelectorAll("[data-liga]").forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.liga === h.liga)));
    $("f-kechikish").hidden = LIGALAR[h.liga].jonli;
  }

  function yuklanmoqda() {
    const bosh = (son, klass) => Array.from({ length: son }, () => el("div", klass));
    $("f-keyingi").hidden = true;
    $("f-elon").textContent = "";
    $("f-tur").textContent = T("Yuklanmoqda…", "Loading…");
    $("f-oldingi").disabled = $("f-keyingi-tur").disabled = true;
    $("f-joriy").hidden = true;
    $("f-vaqt").textContent = "";
    $("f-oyinlar").replaceChildren(...bosh(6, "f-bosh"));
    $("f-oyinlar").setAttribute("aria-busy", "true");
    $("f-jadval").replaceChildren(...bosh(8, "f-bosh f-bosh--past"));
    $("f-hammasi").hidden = true;
  }

  function xatoChiz(qayta) {
    const quti = el("div", "f-xato");
    const tugma = el("button", "btn", T("Qayta urinish", "Try again"));
    tugma.type = "button";
    tugma.addEventListener("click", qayta);
    quti.append(
      el("b", "", T("Ma’lumot kelmadi", "Couldn’t load the data")),
      el("p", "", T("Internet aloqasini tekshiring yoki birozdan keyin qayta urinib ko‘ring.", "Check your internet connection or try again in a moment.")),
      tugma
    );
    $("f-oyinlar").replaceChildren(quti);
    $("f-oyinlar").setAttribute("aria-busy", "false");
    if (h.joriyTur === null) { $("f-tur").textContent = "—"; $("f-jadval").replaceChildren(); }
  }

  function chizHammasi() { ligalarChiz(); turChiz(); oyinlarChiz(); jadvalChiz(); keyingiChiz(); vaqtChiz(); }

  function turChiz() {
    const i = h.turlar.findIndex((t) => t.n === h.tur);
    $("f-tur").textContent = i >= 0 ? turNomi(h.turlar[i].nom) : "—";
    $("f-oldingi").disabled = i <= 0;
    $("f-keyingi-tur").disabled = i < 0 || i >= h.turlar.length - 1;
    $("f-joriy").hidden = h.tur === h.joriyTur;
  }

  function vaqtChiz() {
    if (!h.vaqt) return;
    const d = new Date(h.vaqt);
    $("f-vaqt").textContent = h.eski
      ? T(`Aloqa yo‘q · ${kunNomi(d)}, ${soat(d)} dagi nusxa`, `Offline · copy from ${kunNomi(d)}, ${soat(d)}`)
      : T(`Yangilandi: ${soat(d)}`, `Updated: ${soat(d)}`);
  }

  function keyingiChiz() {
    const o = h.keyingi;
    $("f-keyingi").hidden = !o;
    if (!o) return;
    const jami = Math.max(0, Math.floor((o.boshi - Date.now()) / DAQIQA));
    const kun = Math.floor(jami / 1440), soatlar = Math.floor((jami % 1440) / 60), daqiqa = jami % 60;
    const qoldi = [];
    if (kun) qoldi.push(T(`${kun} kun`, `${kun}d`));
    if (kun || soatlar) qoldi.push(T(`${soatlar} soat`, `${soatlar}h`));
    if (!kun) qoldi.push(T(`${daqiqa} daqiqa`, `${daqiqa}m`));
    $("f-keyingi-nom").textContent = `${o.uy} — ${o.mehmon}`;
    $("f-keyingi-vaqt").textContent = `${kunNomi(o.boshi)}, ${soat(o.boshi)}`;
    $("f-keyingi-qoldi").textContent = qoldi.join(" ");
  }
  setInterval(() => { if (!document.hidden) keyingiChiz(); }, 30000);

  function jamoa(nom, klass) {
    const s = el("span", "f-jamoa " + klass);
    const b = el("i", "f-belgi mono", belgi(nom));
    b.setAttribute("aria-hidden", "true");
    s.append(b, el("span", "f-nom", nom));
    return s;
  }

  function oyinQatori(o) {
    const holatMatni = {
      tugadi: T("Tugadi", "Full time"),
      jonli: T("O‘yinda", "Live"),
      nomalum: T("Natija kutilmoqda", "Awaiting result"),
      kutilmoqda: soat(o.boshi),
    }[o.holat];
    const hisob = o.hisob ? o.hisob.join(" : ") : o.holat === "kutilmoqda" ? "vs" : "– : –";
    const klass = "f-oyin" + (o.holat === "jonli" ? " f-oyin--jonli" : "") + (h.yangiGollar.has(o.id) ? " f-oyin--gol" : "");

    // Gol bo'lgan o'yin ochiladi (<details>): kim, nechanchi daqiqada urgan
    const golli = o.gollar.length > 0;
    const d = el(golli ? "details" : "div", klass);
    const qator = el(golli ? "summary" : "div", "f-qator");
    qator.append(
      el("span", `f-holat mono f-holat--${o.holat}`, holatMatni),
      jamoa(o.uy, "f-jamoa--uy"),
      el("b", "f-hisob", hisob),
      jamoa(o.mehmon, "f-jamoa--mehmon")
    );
    d.append(qator);
    if (!golli) return d;

    d.dataset.id = o.id;
    const royxat = el("ul", "f-gollar");
    o.gollar.forEach((g) => {
      const li = el("li", g.uyGoli ? "f-gol--uy" : "f-gol--mehmon");
      const izoh = g.avto ? T(" (avtogol)", " (own goal)") : g.penalti ? T(" (penalti)", " (pen.)") : "";
      li.append(
        el("span", "f-gol__daqiqa mono", g.daqiqa ? g.daqiqa + "′" : "–"),
        el("span", "f-gol__kim", (g.kim || T("Muallifi noma’lum", "Scorer unknown")) + izoh),
        el("span", "f-gol__hisob mono", g.hisob)
      );
      royxat.append(li);
    });
    d.append(royxat);
    return d;
  }

  function oyinlarChiz() {
    const quti = $("f-oyinlar");
    const ochiq = new Set([...quti.querySelectorAll("details[open]")].map((d) => d.dataset.id));   // ochiqlari ochiq qolsin
    const bolaklar = [];
    let kun = "";
    h.oyinlar.forEach((o) => {
      const k = kunNomi(o.boshi);
      if (k !== kun) { kun = k; bolaklar.push(el("h3", "f-kun mono", k)); }
      const qator = oyinQatori(o);
      if (ochiq.has(String(o.id))) qator.open = true;
      bolaklar.push(qator);
    });
    if (!bolaklar.length) bolaklar.push(el("p", "f-xato", T("Bu turda hali o‘yinlar e’lon qilinmagan.", "No matches announced for this round yet.")));
    quti.replaceChildren(...bolaklar);
    quti.setAttribute("aria-busy", "false");
  }

  function jadvalChiz() {
    const quti = $("f-jadval"), tugma = $("f-hammasi");
    tugma.hidden = h.jadval.length <= JADVAL_QISQA;
    tugma.textContent = h.hammasi ? T("Kamroq ko‘rsatish", "Show less") : T(`Hammasi (${h.jadval.length})`, `Show all (${h.jadval.length})`);
    tugma.setAttribute("aria-expanded", String(h.hammasi));
    if (!h.jadval.length) { quti.replaceChildren(el("p", "small", T("Jadval hozircha yo‘q.", "No table available yet."))); return; }

    const ustunlar = [
      ["#", T("O‘rin", "Position")],
      [T("Jamoa", "Team"), ""],
      [T("O‘", "P"), T("O‘yinlar soni", "Matches played")],
      ["±", T("To‘plar farqi", "Goal difference")],
      [T("Ochko", "Pts"), ""],
    ];
    const jadval = el("table", "f-jadval"), thead = el("thead"), tbody = el("tbody"), bosh = el("tr");
    ustunlar.forEach(([qisqa, toliq]) => {
      const th = el("th", "", qisqa);
      th.scope = "col";
      if (toliq) { th.title = toliq; th.setAttribute("aria-label", toliq); }
      bosh.append(th);
    });
    h.jadval.slice(0, h.hammasi ? undefined : JADVAL_QISQA).forEach((j, i) => {
      const tr = el("tr"), nom = el("th", "", jamoaNomi(j));
      nom.scope = "row";
      tr.append(el("td", "", i + 1), nom, el("td", "", j.matches), el("td", "", (j.goalDiff > 0 ? "+" : "") + j.goalDiff), el("td", "", j.points));
      tbody.append(tr);
    });
    thead.append(bosh);
    jadval.append(el("caption", "sr-only", T("Turnir jadvali", "League table")), thead, tbody);
    quti.replaceChildren(jadval);
  }


  // ----- 4. Tugmalar -----
  ildiz.querySelectorAll("[data-liga]").forEach((t) => t.addEventListener("click", () => {
    if (t.dataset.liga !== h.liga || !h.vaqt) ligaOch(t.dataset.liga);
  }));
  const siljit = (qadam) => {
    const boshqa = h.turlar[h.turlar.findIndex((t) => t.n === h.tur) + qadam];
    if (boshqa) turOch(boshqa.n);
  };
  $("f-oldingi").addEventListener("click", () => siljit(-1));
  $("f-keyingi-tur").addEventListener("click", () => siljit(1));
  $("f-joriy").addEventListener("click", () => turOch(h.joriyTur));
  $("f-hammasi").addEventListener("click", () => { h.hammasi = !h.hammasi; jadvalChiz(); });
  document.addEventListener("til:almashdi", () => { if (h.vaqt) chizHammasi(); });

  // Boshlanish: oxirgi marta tanlangan liga
  let birinchi = "bl1";
  try { birinchi = localStorage.getItem("futbol-liga") || birinchi; } catch (e) {}
  ligaOch(LIGALAR[birinchi] ? birinchi : "bl1");
})();
