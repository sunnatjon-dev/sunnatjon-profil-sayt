// =========================================================
// asosiy.js — umumiy qismlar: bezaklar, paydo bo'lish, nusxalash, xabar shakli. Boshqa fayllardan OLDIN yuklanadi.
// =========================================================


// Foydalanuvchi animatsiyalarni o'chirib qo'yganmi? (qulaylik uchun)
const harakatKam = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Ikki tilli matn: T("o'zbekcha", "English") — sayt qaysi tilda bo'lsa, o'shani qaytaradi.
// (Til almashtirish — js/til.js faylida)
const T = (uz, en) => (document.documentElement.lang === "en" ? en : uz);


// ----- 1. Shtrix-kod (bezak): matndagi har bir harfdan ingichka va qalin chiziqlar yasaymiz -----
document.querySelectorAll("[data-barcode]").forEach((svg) => {
  const NS = "http://www.w3.org/2000/svg";
  let x = 0, chiziqmi = true;
  const qadamlar = [3, 1, 1];                                // boshidagi "himoya" chiziqlari
  [...svg.dataset.barcode].forEach((harf) => {
    const kod = harf.charCodeAt(0);
    for (let bit = 0; bit < 6; bit++) qadamlar.push((kod >> bit) & 1 ? 3 : 1);
  });
  qadamlar.push(1, 1, 3);                                    // oxiridagi "himoya" chiziqlari

  qadamlar.forEach((kenglik) => {
    if (chiziqmi) {
      const rect = document.createElementNS(NS, "rect");
      rect.setAttribute("x", x);
      rect.setAttribute("width", kenglik);
      rect.setAttribute("height", 40);
      svg.appendChild(rect);
    }
    x += kenglik;
    chiziqmi = !chiziqmi;
  });
  svg.setAttribute("viewBox", `0 0 ${x} 40`);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.style.width = Math.min(x * 0.9, 220) + "px";
});


// ----- 2. Panellar ekranga kirganda paydo bo'lishi -----
// Bir qatordagi panellar ketma-ket (biroz kechikish bilan) chiqadi.
const kuzatuvchi = new IntersectionObserver((elementlar) => {
  const yangilar = elementlar.filter((el) => el.isIntersecting).map((el) => el.target);
  yangilar.forEach((blok, tartib) => {
    blok.style.setProperty("--d", tartib * 0.08 + "s");
    blok.classList.add("is-in");
    kuzatuvchi.unobserve(blok);
  });
}, { threshold: 0.12 });

document.querySelectorAll(".panel").forEach((el) => kuzatuvchi.observe(el));


// ----- 3. Xabar oynachasi (toast) -----
const toast = document.getElementById("toast");
let toastTaymer;
function xabar(matn) {
  toast.textContent = matn;
  toast.classList.add("show");
  clearTimeout(toastTaymer);
  toastTaymer = setTimeout(() => toast.classList.remove("show"), 2400);
}


// ----- 4. Email va Telegram manzilini nusxalash -----
async function nusxala(matn) {
  try {
    await navigator.clipboard.writeText(matn);
  } catch {
    // Eski brauzerlar uchun zaxira usul
    const t = document.createElement("textarea");
    t.value = matn;
    document.body.appendChild(t);
    t.select();
    document.execCommand("copy");
    t.remove();
  }
  xabar(T("✅ Nusxalandi: ", "✅ Copied: ") + matn);
}

document.querySelectorAll("[data-copy]").forEach((tugma) => {
  tugma.addEventListener("click", () => nusxala(tugma.dataset.copy));
});


// ----- 5. Xabar yozish shakli → Telegram -----
// Telegram'ning rasmiy havolasi: t.me/<username>?text=... — chat tayyor matn bilan ochiladi,
// mehmon faqat "Yuborish"ni bosadi. Bot tokeni kerak emas, shuning uchun xavfsiz.
// (Hujjat: https://core.telegram.org/api/links)
const TELEGRAM = "sunnatjon_dev";

document.getElementById("xabar-form").addEventListener("submit", (e) => {
  e.preventDefault();                 // sahifa yangilanib ketmasin
  const forma = e.target;
  const ism = forma.ism.value.trim();
  const matn = forma.xabar.value.trim();
  if (!ism || !matn) { xabar(T("✍️ Iltimos, ism va xabarni yozing", "✍️ Please write your name and a message")); return; }

  const tayyorXabar = T(`Salom! Men ${ism}. Saytingizdan yozyapman:\n\n${matn}`, `Hi! I'm ${ism}, writing from your website:\n\n${matn}`);
  window.open(`https://t.me/${TELEGRAM}?text=${encodeURIComponent(tayyorXabar)}`, "_blank", "noopener");
  xabar(T("✈️ Telegram ochilmoqda…", "✈️ Opening Telegram…"));
  forma.reset();
});


// ----- 6. Joriy yil -----
document.getElementById("yil").textContent = new Date().getFullYear();



// ----- 7. Yozuv effekti: "Hozir: ..." jumlalari o'zi yozilib, o'chib turadi -----
// Jumlalar HTML'da: data-typer (o'zbekcha) va data-en-typer (inglizcha), "|" bilan ajratilgan.
const yozgich = document.querySelector("[data-typer]");
if (yozgich && !harakatKam) {
  const jumlalarniOl = () =>
    T(yozgich.dataset.typer, yozgich.dataset.enTyper || yozgich.dataset.typer)
      .split("|").map((j) => j.trim()).filter(Boolean);
  let jumlalar = jumlalarniOl();

  // Ekran o'quvchi dasturlar har harfni o'qib charchatmasin: ular faqat birinchi jumlani eshitadi
  const ekranOquvchi = document.createElement("span");
  ekranOquvchi.className = "sr-only";
  ekranOquvchi.textContent = jumlalar[0];
  yozgich.after(ekranOquvchi);
  yozgich.setAttribute("aria-hidden", "true");

  let jumla = 0;                       // qaysi jumla
  let harf = jumlalar[0].length;       // nechta harf yozilgan (birinchisi tayyor turibdi)
  let ochiryapti = true;               // birinchi jumla o'qilgach — o'chirishdan boshlaymiz
  let taymer;

  function tik() {
    const matn = jumlalar[jumla];
    harf += ochiryapti ? -1 : 1;
    yozgich.textContent = matn.slice(0, harf);

    let kutish = ochiryapti ? 35 : 70;                    // o'chirish yozishdan tezroq
    if (!ochiryapti && harf === matn.length) { ochiryapti = true; kutish = 2600; }   // to'liq jumla — biroz o'qisin
    else if (ochiryapti && harf === 0) {
      ochiryapti = false;
      jumla = (jumla + 1) % jumlalar.length;
      kutish = 400;
    }
    taymer = setTimeout(tik, kutish);
  }
  // Birinchi jumla tayyor turadi — mehmon uni o'qib ulgursin, keyin effekt boshlanadi
  taymer = setTimeout(tik, 3000);

  // Til almashsa — yangi tildagi jumlalar bilan boshidan boshlaymiz
  document.addEventListener("til:almashdi", () => {
    clearTimeout(taymer);
    jumlalar = jumlalarniOl();
    jumla = 0;
    harf = jumlalar[0].length;
    ochiryapti = true;
    yozgich.textContent = ekranOquvchi.textContent = jumlalar[0];
    taymer = setTimeout(tik, 3000);
  });
}


// ----- 8. "Hozir" bo'limi: qachon yangilangani ("3 kun oldin") -----
function hozirSanasi() {
  const el = document.getElementById("hozir-sana");
  if (!el) return;
  const kun = Math.floor((Date.now() - new Date(el.dateTime + "T00:00:00")) / 864e5);
  const qachon = kun <= 0 ? T("bugun", "today")
    : kun === 1 ? T("kecha", "yesterday")
    : T(`${kun} kun oldin`, `${kun} days ago`);
  el.textContent = T("Yangilandi: ", "Updated ") + qachon;
}
hozirSanasi();
document.addEventListener("til:almashdi", hozirSanasi);


// ----- 9. data-tab="..." havolalari: bosilganda laboratoriyaning kerakli tajribasi ochiladi -----
// (Masalan, "Hozir" bo'limidagi "o'ynab ko'ring" → Penalti)
document.addEventListener("click", (e) => {
  const havola = e.target.closest?.("[data-tab]");
  if (havola) document.getElementById(havola.dataset.tab)?.click();
});


// ----- 10. Dasturlashdagi kunlar hisoblagichi ("Men haqimda" bo'limida) -----
// Boshlagan kun — 1-kun. Sana HTML'da: <div id="kunlar" data-boshlangan="2026-11-13">
function kunlarniYoz() {
  const quti = document.getElementById("kunlar");
  if (!quti) return;
  const kun = Math.floor((Date.now() - new Date(quti.dataset.boshlangan + "T00:00:00")) / 864e5) + 1;
  document.getElementById("kun-son").textContent = kun;
  document.getElementById("kun-matn").textContent = T(`Dasturlashdagi ${kun}-kunim`, `Day ${kun} of my coding journey`);
}
kunlarniYoz();
document.addEventListener("til:almashdi", kunlarniYoz);


// ----- 11. Kodni o'qiyotgan dasturchilar uchun yashirin xabar (F12 → Console) -----
console.log(
  "%c" + T("Salom, dasturchi! 👋", "Hi, developer! 👋") + "\n%c" +
  T("Kodimni ko‘ryapsizmi? Bu mening birinchi loyiham. Yashirin sovg‘a ham bor — terminalga “sir” deb yozing 😉",
    "Reading my code? This is my first project. There’s a secret too — type “secret” in the terminal 😉") +
  "\nGmail: gulbayevsunnatjon@gmail.com",
  "font-size:18px;font-weight:bold;color:#a78bfa",
  "font-size:13px;color:#888"
);
