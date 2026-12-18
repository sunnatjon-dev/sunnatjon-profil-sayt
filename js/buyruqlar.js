// =========================================================
// buyruqlar.js — "Ctrl + K" buyruqlar oynasi (dasturchilar saytlaridagi kabi)
// =========================================================
// Ochish: Ctrl + K (Mac'da ⌘ + K), "/" tugmasi yoki tepadagi "Qidirish" tugmasi.
// Yozgan so'zingiz bo'yicha ro'yxat filtrlanadi; ↑ ↓ bilan tanlab, Enter bosasiz.
(() => {
  const oyna = document.getElementById("kbar");
  const kirish = document.getElementById("kbar-input");
  const royxat = document.getElementById("kbar-list");
  const ochishTugma = document.getElementById("kbar-ochish");
  if (!oyna || !oyna.showModal) return;

  // Bo'limga silliq o'tish va fokusni o'sha yerga qo'yish (klaviatura foydalanuvchilari uchun)
  function bor(selektor) {
    const el = document.querySelector(selektor);
    if (!el) return;
    el.scrollIntoView({ behavior: harakatKam ? "auto" : "smooth", block: "start" });
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
  }

  // ----- Barcha buyruqlar ro'yxati -----
  // nom — ko'rinadigan matn, soz — qidirish uchun qo'shimcha so'zlar, qil — bajariladigan ish.
  // Har bir matn T("o'zbekcha", "English") — sayt tiliga qarab chiqadi.
  const buyruqlar = () => [
    { guruh: T("Bo‘limlar", "Sections"), belgi: "001", nom: T("Loyihalar", "Projects"), soz: "projects loyiha ish", qil: () => bor("#loyihalar") },
    { guruh: T("Bo‘limlar", "Sections"), belgi: "002", nom: T("Men haqimda", "About me"), soz: "about haqimda men kim", qil: () => bor("#haqimda") },
    { guruh: T("Bo‘limlar", "Sections"), belgi: "002", nom: T("Hozir nima qilyapman", "What I’m doing now"), soz: "now hozir", qil: () => bor("#hozir") },
    { guruh: T("Bo‘limlar", "Sections"), belgi: "003", nom: T("Penalti o‘yini ⚽", "Penalty game ⚽"), soz: "lab physics fizika futbol football soccer penalti penalty gol goal o'yin game", qil: () => bor("#penalti") },
    { guruh: T("Bo‘limlar", "Sections"), belgi: "004", nom: T("Yo‘l va ko‘nikmalar", "Path & skills"), soz: "skills yol ko'nikma roadmap", qil: () => bor("#yol") },
    { guruh: T("Bo‘limlar", "Sections"), belgi: "005", nom: T("O‘rganish kundaligi", "Learning diary"), soz: "diary log kundalik", qil: () => bor("#kundalik") },
    { guruh: T("Bo‘limlar", "Sections"), belgi: ">_", nom: T("Terminal", "Terminal"), soz: "terminal bash buyruq command", qil: () => { bor("#terminal"); document.getElementById("term-input")?.focus({ preventScroll: true }); } },
    { guruh: T("Bo‘limlar", "Sections"), belgi: "007", nom: T("Aloqa", "Contact"), soz: "contact aloqa xabar message", qil: () => bor("#aloqa") },

    { guruh: T("Amallar", "Actions"), belgi: "✈", nom: T("Telegram’da yozish", "Message me on Telegram"), soz: "telegram xabar message chat", qil: () => window.open("https://t.me/sunnatjon_dev", "_blank", "noopener") },
    { guruh: T("Amallar", "Actions"), belgi: "@", nom: T("Emailni nusxalash", "Copy email address"), soz: "email gmail pochta copy nusxa", qil: () => nusxala("gulbayevsunnatjon@gmail.com") },
    { guruh: T("Amallar", "Actions"), belgi: "↗", nom: T("GitHub profilini ochish", "Open GitHub profile"), soz: "github profil", qil: () => window.open("https://github.com/sunnatjon-dev", "_blank", "noopener") },
    { guruh: T("Amallar", "Actions"), belgi: "{}", nom: T("Saytning manba kodi", "Site source code"), soz: "kod code source manba repo github", qil: () => window.open("https://github.com/sunnatjon-dev/sunnatjon-profil-sayt", "_blank", "noopener") },
    { guruh: T("Amallar", "Actions"), belgi: "Aa", nom: T("Switch to English", "O‘zbekchaga o‘tish"), soz: "til language english ingliz uzbek o'zbek", korinsin: () => typeof tilniAlmashtir === "function", qil: () => tilniAlmashtir() },
    { guruh: T("Amallar", "Actions"), belgi: "⤓", nom: T("Saytni ilova qilib o‘rnatish", "Install as an app"), soz: "install o'rnatish ilova app pwa", korinsin: () => typeof ornatishMumkin === "function" && ornatishMumkin(), qil: () => ilovaniOrnat() },
    { guruh: T("Amallar", "Actions"), belgi: "😄", nom: T("Dasturchilar hazili", "A programmer joke"), soz: "hazil joke kulgi", qil: () => { bor("#terminal"); bajar(T("hazil", "joke")); } },

    { guruh: T("Loyiha sahifalari", "Project pages"), belgi: "#004", nom: T("Tormoz yo‘li — simulyator", "Braking distance — simulator"), soz: "tormoz mashina avto car braking brake fizika physics simulyator", qil: () => (location.href = "loyihalar/tormoz-yoli.html") },
    { guruh: T("Loyiha sahifalari", "Project pages"), belgi: "#003", nom: T("Jonli futbol — natijalar va jadval", "Live football — results and table"), soz: "futbol football soccer natija scores jadval table bundesliga liga league champions premier api", qil: () => (location.href = "loyihalar/jonli-futbol.html") },
    { guruh: T("Loyiha sahifalari", "Project pages"), belgi: "#002", nom: T("Penalti o‘yini — batafsil", "Penalty game — case study"), soz: "penalti penalty futbol fizika lab batafsil case", qil: () => (location.href = "loyihalar/fizika-laboratoriyasi.html") },
    { guruh: T("Loyiha sahifalari", "Project pages"), belgi: "#001", nom: T("Profil sayti — batafsil", "This website — case study"), soz: "sayt profil batafsil case", qil: () => (location.href = "loyihalar/profil-sayti.html") },

    // Yashirin buyruq — faqat aniq so'z yozilsa chiqadi 🤫
    { guruh: "???", belgi: "🚀", nom: T("Kosmik rejim", "Space mode"), soz: "kosmos space", yashirin: true, qil: () => kosmikRejim() },
  ];

  // Qidirishda harflarni bir xil ko'rinishga keltiramiz: katta-kichik, o‘ / o' / oʻ farqi yo'q
  const tozala = (s) => s.toLowerCase().replace(/[‘’ʻʼ`´]/g, "'").normalize("NFD").replace(/[̀-ͯ]/g, "");

  let topilganlar = [];
  let tanlangan = 0;

  function chiz() {
    const soz = tozala(kirish.value.trim());
    const sozlar = soz.split(/\s+/).filter(Boolean);
    topilganlar = buyruqlar().filter((b) => {
      if (b.korinsin && !b.korinsin()) return false;
      const matn = tozala(b.nom + " " + b.soz);
      if (b.yashirin) return sozlar.length > 0 && sozlar.every((s) => s.length >= 4 && tozala(b.soz).split(" ").some((k) => k.startsWith(s)));
      return sozlar.every((s) => matn.includes(s));
    });
    // Nomi yozilgan so'z bilan boshlanadiganlar — tepada
    if (soz) topilganlar.sort((a, b) => tozala(b.nom).startsWith(soz) - tozala(a.nom).startsWith(soz));
    tanlangan = Math.min(tanlangan, Math.max(0, topilganlar.length - 1));

    royxat.innerHTML = "";
    if (!topilganlar.length) {
      royxat.innerHTML = `<li class="kbar__bosh" role="presentation">${T("Hech narsa topilmadi. Boshqa so‘z bilan urinib ko‘ring.", "Nothing found. Try another word.")}</li>`;
      kirish.removeAttribute("aria-activedescendant");
      return;
    }
    let oldingiGuruh = "";
    topilganlar.forEach((b, i) => {
      if (b.guruh !== oldingiGuruh) {
        royxat.insertAdjacentHTML("beforeend", `<li class="kbar__guruh" role="presentation">${b.guruh}</li>`);
        oldingiGuruh = b.guruh;
      }
      const li = document.createElement("li");
      li.className = "kbar__item";
      li.id = "kbar-" + i;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === tanlangan));
      li.innerHTML = `<span class="kbar__belgi" aria-hidden="true"></span><span class="kbar__nom"></span><span class="kbar__enter" aria-hidden="true">↵</span>`;
      li.querySelector(".kbar__belgi").textContent = b.belgi;
      li.querySelector(".kbar__nom").textContent = b.nom;
      li.addEventListener("click", () => bajarish(i));
      li.addEventListener("pointermove", () => { if (tanlangan !== i) { tanlangan = i; belgila(); } });
      royxat.appendChild(li);
    });
    belgila();
  }

  function belgila() {
    royxat.querySelectorAll(".kbar__item").forEach((li, i) => li.setAttribute("aria-selected", String(i === tanlangan)));
    const faol = document.getElementById("kbar-" + tanlangan);
    if (faol) {
      kirish.setAttribute("aria-activedescendant", faol.id);
      faol.scrollIntoView({ block: "nearest" });
    }
  }

  function bajarish(i) {
    const b = topilganlar[i];
    if (!b) return;
    yop();
    // Oyna yopilib bo'lgach bajaramiz — aks holda fokus oynaga qaytib qoladi
    setTimeout(b.qil, 10);
  }

  function och() {
    if (oyna.open) return;
    kirish.value = "";
    tanlangan = 0;
    chiz();
    oyna.showModal();
    kirish.focus();
  }
  function yop() { if (oyna.open) oyna.close(); }

  // ----- Klaviatura -----
  document.addEventListener("keydown", (e) => {
    const yozyapti = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      oyna.open ? yop() : och();
    } else if (e.key === "/" && !yozyapti && !oyna.open) {
      e.preventDefault();
      och();
    }
  });

  kirish.addEventListener("input", () => { tanlangan = 0; chiz(); });
  kirish.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!topilganlar.length) return;
      const qadam = e.key === "ArrowDown" ? 1 : -1;
      tanlangan = (tanlangan + qadam + topilganlar.length) % topilganlar.length;
      belgila();
    } else if (e.key === "Enter") {
      e.preventDefault();
      bajarish(tanlangan);
    }
  });

  // Oynaning tashqarisiga (qorong'i fonga) bosilsa — yopiladi
  oyna.addEventListener("click", (e) => { if (e.target === oyna) yop(); });
  ochishTugma?.addEventListener("click", och);

  // Til almashsa — ochiq oynadagi yozuvlar ham yangilansin
  document.addEventListener("til:almashdi", () => { if (oyna.open) chiz(); });
})();
