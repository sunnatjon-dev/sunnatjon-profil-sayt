// =========================================================
// terminal.js — interaktiv terminal va uning buyruqlari
// =========================================================
// Har bir matn T("o'zbekcha", "English") — terminal sayt tilida gapiradi.
// Buyruqlarni ikkala tilda ham yozish mumkin: "yordam" yoki "help", "hazil" yoki "joke"...

// ----- 1. INTERAKTIV TERMINAL -----
const termBody = document.getElementById("term-body");
const termOutput = document.getElementById("term-output");
const termForm = document.getElementById("term-form");
const termInput = document.getElementById("term-input");
const tarix = [];        // oldin yozilgan buyruqlar
let tarixJoy = 0;

function salomlashish() {
  const soat = new Date().getHours();
  if (soat >= 5 && soat < 11) return T("Xayrli tong! ☀️", "Good morning! ☀️");
  if (soat >= 11 && soat < 17) return T("Xayrli kun! 👋", "Good afternoon! 👋");
  if (soat >= 17 && soat < 22) return T("Xayrli kech! 🌆", "Good evening! 🌆");
  return T("Xayrli tun! 🌙", "Good night! 🌙");
}

const hazillar = [
  ["Nega dasturchilar tabiatni yoqtirmaydi?\n— Chunki u yerda juda ko‘p bug (hasharot) bor! 🐛",
   "Why don’t programmers like nature?\n— It has too many bugs! 🐛"],
  ["— Kodim ishlayaptimi?\n— Ha.\n— Nega ishlayapti?\n— Bilmayman... 😅",
   "— Does my code work?\n— Yes.\n— Why does it work?\n— No idea... 😅"],
  ["Mening kodim xatosiz ishlaydi.\nFaqat hali ishga tushirib ko‘rmadim. 🤫",
   "My code has zero bugs.\nI just haven’t run it yet. 🤫"],
  ["Kompyuter hech qachon xato qilmaydi —\nu shunchaki siz yozganingizni bajaradi. 🤖",
   "Computers never make mistakes —\nthey just do exactly what you wrote. 🤖"],
  ["Ctrl+C va Ctrl+V — dasturchining eng yaqin do‘stlari. 📋",
   "Ctrl+C and Ctrl+V — a programmer’s best friends. 📋"],
];

// Har bir buyruq — bitta funksiya. Yangi buyruq qo'shish oson!
const buyruqlar = {
  yordam: () => [
    ["t-ok", T("Mavjud buyruqlar:", "Available commands:")],
    ["t-out", T("  haqimda      — men kimman", "  about        — who I am")],
    ["t-out", T("  loyihalar    — qilgan ishlarim", "  projects     — things I’ve built")],
    ["t-out", T("  qiziqishlar  — nimalarga qiziqaman", "  interests    — what I’m into")],
    ["t-out", T("  yol          — dasturchi bo‘lish yo‘lim", "  path         — my road to becoming a developer")],
    ["t-out", T("  kundalik     — nimalarni o‘rgandim", "  diary        — what I’ve learned")],
    ["t-out", T("  aloqa        — men bilan bog‘lanish", "  contact      — how to reach me")],
    ["t-out", T("  sayt         — bu sayt nimadan yasalgan", "  site         — what this site is made of")],
    ["t-out", T("  penalti      — futbol o‘yini ⚽", "  penalty      — football game ⚽")],
    ["t-out", T("  futbol       — jonli futbol natijalari", "  scores       — live football results")],
    ["t-out", T("  hazil        — dasturchilar hazili", "  joke         — a programmer joke")],
    ["t-out", T("  sana         — bugungi sana va vaqt", "  date         — today’s date and time")],
    ["t-out", T("  salom        — salomlashish", "  hello        — say hi")],
    ["t-out", T("  til          — English / O‘zbekcha", "  lang         — O‘zbekcha / English")],
    ["t-out", T("  tozalash     — ekranni tozalash", "  clear        — clear the screen")],
    ["t-dim", T("Maslahat: ↑ tugmasi oldingi buyruqni qaytaradi.", "Tip: the ↑ key brings back the previous command.")],
    ["t-dim", T("Yana: Ctrl + K — saytdagi tezkor qidiruv oynasi.", "Also: Ctrl + K opens the quick search menu.")],
  ],
  haqimda: () => [
    ["t-out", "👤 Sunnatjon Gulboyev"],
    ["t-out", T("🎓 9-sinf o‘quvchisi", "🎓 9th-grade student")],
    ["t-out", T("📍 Jizzax, O‘zbekiston", "📍 Jizzakh, Uzbekistan")],
    ["t-out", T("🎯 Maqsad: professional dasturchi bo‘lish", "🎯 Goal: become a professional developer")],
  ],
  qiziqishlar: () => [
    ["t-out", T("⚽ Futbol   🔭 Fizika   🚗 Mashinalar   🎧 Musiqa", "⚽ Football   🔭 Physics   🚗 Cars   🎧 Music")],
    ["t-dim", T("…va albatta dasturlash 💻", "…and of course programming 💻")],
  ],
  // Loyihalar ro'yxati sahifadagi kartochkalardan olinadi — yangisi qo'shilsa, bu ham yangilanadi
  loyihalar: () =>
    [...document.querySelectorAll(".proj")].map((p) => [
      "t-out",
      `${p.querySelector(".proj__n").textContent}  ${p.querySelector("h3").textContent}`,
    ]),
  github: () => [
    ["t-out", 'GitHub: <a href="https://github.com/sunnatjon-dev" target="_blank" rel="noopener">github.com/sunnatjon-dev</a>', true],
  ],
  yol: () => [
    ["t-ok", "✔ 01 HTML"],
    ["t-ok", "✔ 02 CSS"],
    ["t-err", T("▶ 03 JavaScript  ← hozir shu yerdaman", "▶ 03 JavaScript  ← I’m here now")],
    ["t-dim", T("◐ 04 Loyihalar  ← boshlandi, 4 ta tayyor", "◐ 04 Projects  ← started, 4 done")],
    ["t-dim", T("○ 05 Dasturchi 🚀", "○ 05 Developer 🚀")],
  ],
  kundalik: () =>
    [...document.querySelectorAll(".log__item")].map((y) => [
      "t-out",
      `${y.querySelector("time").textContent}  [${y.querySelector(".log__tag").textContent}]  ${y.querySelector("h3").textContent}`,
    ]),
  aloqa: () => [
    ["t-out", 'Gmail:    <a href="mailto:gulbayevsunnatjon@gmail.com">gulbayevsunnatjon@gmail.com</a>', true],
    ["t-out", 'Telegram: <a href="https://t.me/sunnatjon_dev" target="_blank" rel="noopener">@sunnatjon_dev</a>', true],
    ["t-out", 'GitHub:   <a href="https://github.com/sunnatjon-dev" target="_blank" rel="noopener">github.com/sunnatjon-dev</a>', true],
  ],
  sayt: () => [
    ["t-out", T("index.html  → sahifa tuzilishi (skelet)", "index.html  → page structure (skeleton)")],
    ["t-out", T("style.css   → dizayn va ranglar (kiyim)", "style.css   → design and colours (clothes)")],
    ["t-out", T("js/         → harakat va mantiq (miya)", "js/         → behaviour and logic (brain)")],
    ["t-dim", T("Maslahat: F12 → Console bo‘limida sizga xabar bor 😉", "Tip: press F12 → Console, there’s a message for you 😉")],
  ],
  hazil: () => {
    const [uz, en] = hazillar[Math.floor(Math.random() * hazillar.length)];
    return [["t-out", T(uz, en)]];
  },
  sana: () => [["t-out", new Date().toLocaleString(T("uz-UZ", "en-GB"))]],
  salom: () => [["t-ok", salomlashish() + T(" Saytimga xush kelibsiz!", " Welcome to my site!")]],
  tozalash: () => { termOutput.innerHTML = ""; return []; },
  til: () => { tilniAlmashtir(); return []; },
  futbol: () => {
    setTimeout(() => (location.href = "loyihalar/jonli-futbol.html"), 700);
    return [["t-ok", T("⚽ Jonli futbol ochilyapti…", "⚽ Opening live football…")]];
  },
  penalti: () => {
    document.getElementById("lab")?.scrollIntoView({ behavior: harakatKam ? "auto" : "smooth" });
    return [["t-ok", T("⚽ Penalti o‘yini ochildi — 5 ta zarbadan 3 ta gol uring!", "⚽ Penalty game opened — score 3 goals from 5 kicks!")]];
  },

  // --- Yashirin buyruqlar (yordam ro'yxatida yo'q) 🤫 ---
  sir: () => [
    ["t-dim", T("🤫 Sir: bu saytda yashirin “kosmik rejim” bor.", "🤫 Secret: this site has a hidden “space mode”.")],
    ["t-dim", T("Uni ochish uchun ikki yo‘l bor:", "There are two ways to open it:")],
    ["t-out", T("  1) klaviaturada:  ↑ ↑ ↓ ↓ ← → ← → B A", "  1) on the keyboard:  ↑ ↑ ↓ ↓ ← → ← → B A")],
    ["t-out", T("  2) yoki shu yerga yozing:  kosmos", "  2) or type here:  space")],
  ],
  kosmos: () => { kosmikRejim(); return [["t-ok", T("🚀 3… 2… 1… Uchdik!", "🚀 3… 2… 1… Lift-off!")]]; },
  sudo: () => [["t-err", T("Ruxsat yo‘q 😄 Bu saytning egasi — Sunnatjon.", "Permission denied 😄 This site belongs to Sunnatjon.")]],
};

// Inglizcha nomlar ham ishlaydi (dasturchilar odatlanib qolgan buyruqlar)
Object.assign(buyruqlar, {
  help: buyruqlar.yordam, about: buyruqlar.haqimda, whoami: buyruqlar.haqimda,
  projects: buyruqlar.loyihalar, interests: buyruqlar.qiziqishlar, path: buyruqlar.yol, roadmap: buyruqlar.yol,
  diary: buyruqlar.kundalik, contact: buyruqlar.aloqa, site: buyruqlar.sayt, joke: buyruqlar.hazil,
  date: buyruqlar.sana, hello: buyruqlar.salom, hi: buyruqlar.salom, clear: buyruqlar.tozalash, cls: buyruqlar.tozalash,
  lang: buyruqlar.til, language: buyruqlar.til, penalty: buyruqlar.penalti, football: buyruqlar.futbol,
  scores: buyruqlar.futbol, natijalar: buyruqlar.futbol, secret: buyruqlar.sir, space: buyruqlar.kosmos,
});

// Terminalga bitta qator chiqarish
function chiqar(klass, matn, htmlBormi = false) {
  const p = document.createElement("p");
  p.className = klass;
  if (htmlBormi) p.innerHTML = matn; else p.textContent = matn;
  termOutput.appendChild(p);
}

function bajar(kirish) {
  const buyruq = kirish.trim().toLowerCase();
  // Yozilgan buyruqni ko'rsatamiz
  const qator = document.createElement("p");
  qator.className = "t-cmd";
  qator.innerHTML = '<span class="t-prompt">sunnatjon@profil:~$</span> ';
  qator.append(document.createTextNode(kirish));
  termOutput.appendChild(qator);

  if (buyruq !== "") {
    tarix.push(kirish);
    tarixJoy = tarix.length;

    // "sudo rm ..." kabi buyruqlarda birinchi so'z bo'yicha ham qidiramiz
    // Faqat o'zimiz yozgan buyruqlarni qidiramiz ("constructor", "__proto__" kabi JavaScript'ning ichki nomlarini emas)
    const topish = (nom) => (Object.prototype.hasOwnProperty.call(buyruqlar, nom) ? buyruqlar[nom] : null);
    const funksiya = topish(buyruq) || topish(buyruq.split(/\s+/)[0]);
    if (funksiya) {
      funksiya().forEach(([klass, matn, h]) => chiqar(klass, matn, h));
    } else {
      chiqar("t-err", T(`Bunday buyruq yo‘q: ${buyruq}`, `Command not found: ${buyruq}`));
      chiqar("t-dim", T("“yordam” deb yozib ko‘ring.", "Try typing “help”."));
    }
  }
  termBody.scrollTop = termBody.scrollHeight;    // pastga tushiramiz
}

// Xush kelibsiz xabari
chiqar("t-ok", T("Sunnatjon terminaliga xush kelibsiz! 💻", "Welcome to Sunnatjon’s terminal! 💻"));
chiqar("t-dim", T("Buyruqlar ro‘yxati uchun “yordam” deb yozing.", "Type “help” to see the list of commands."));

termForm.addEventListener("submit", (e) => {
  e.preventDefault();
  bajar(termInput.value);
  termInput.value = "";
});

// ↑ va ↓ tugmalari bilan oldingi buyruqlarni chaqirish
termInput.addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp" && tarixJoy > 0) {
    tarixJoy--;
    termInput.value = tarix[tarixJoy];
    e.preventDefault();
  } else if (e.key === "ArrowDown") {
    tarixJoy = Math.min(tarixJoy + 1, tarix.length);
    termInput.value = tarix[tarixJoy] || "";
    e.preventDefault();
  }
});

// Terminalning bo'sh joyiga bosilsa — yozish joyiga o'tadi
termBody.addEventListener("click", (e) => {
  if (e.target.tagName !== "A" && !window.getSelection().toString()) termInput.focus({ preventScroll: true });
});

// Tezkor tugmalar: data-cmd (o'zbekcha) yoki data-cmd-en (inglizcha)
document.querySelectorAll("[data-cmd]").forEach((tugma) => {
  tugma.addEventListener("click", () => bajar(T(tugma.dataset.cmd, tugma.dataset.cmdEn || tugma.dataset.cmd)));
});

// Til almashganda terminal buni aytadi
document.addEventListener("til:almashdi", () => {
  chiqar("t-ok", T("🌐 Til: o‘zbekcha. “yordam” deb yozing.", "🌐 Language: English. Type “help”."));
  termBody.scrollTop = termBody.scrollHeight;
});
