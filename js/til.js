// =========================================================
// til.js — ikki til: o'zbekcha ↔ inglizcha
// =========================================================
// Qanday ishlaydi:
//   • HTML'da o'zbekcha matn turadi, inglizchasi esa o'sha elementning data-en="..." atributida.
//   • Atributlar uchun: data-en-placeholder, data-en-aria-label.
//   • JavaScript ichidagi matnlar T("o'zbekcha", "English") orqali yoziladi (js/asosiy.js).
//   • Til almashganda "til:almashdi" hodisasi yuboriladi — boshqa fayllar o'z yozuvlarini yangilaydi.
// Tanlangan til brauzer xotirasida (localStorage) saqlanadi — keyingi safar ham o'sha tilda ochiladi.

const ATRIBUTLAR = ["placeholder", "aria-label", "alt"];

function tilniQoy(til) {
  const html = document.documentElement;
  html.lang = til;

  // 1) Matnlar: birinchi marta o'zbekcha asl nusxani data-uz'ga saqlab qo'yamiz
  document.querySelectorAll("[data-en]").forEach((el) => {
    if (el.dataset.uz === undefined) el.dataset.uz = el.innerHTML;
    const yangi = til === "en" ? el.dataset.en : el.dataset.uz;
    if (el.innerHTML !== yangi) el.innerHTML = yangi;
  });

  // 2) Atributlar (placeholder, aria-label)
  ATRIBUTLAR.forEach((atr) => {
    document.querySelectorAll(`[data-en-${atr}]`).forEach((el) => {
      const saqlash = "data-uz-" + atr;
      if (!el.hasAttribute(saqlash)) el.setAttribute(saqlash, el.getAttribute(atr) || "");
      el.setAttribute(atr, til === "en" ? el.getAttribute("data-en-" + atr) : el.getAttribute(saqlash));
    });
  });

  // 3) Til tugmasi: qaysi tilga O'TISH mumkinligini ko'rsatadi
  const tugma = document.getElementById("til-tugma");
  if (tugma) tugma.querySelector("span").textContent = til === "en" ? "UZ" : "EN";

  try { localStorage.setItem("til", til); } catch (e) {}
  html.classList.remove("til-kutish");
}

function tilniAlmashtir() {
  const yangi = document.documentElement.lang === "en" ? "uz" : "en";
  tilniQoy(yangi);
  document.dispatchEvent(new CustomEvent("til:almashdi", { detail: yangi }));
  // Xabar oynachasi faqat bosh sahifada bor (loyiha sahifalarida — yo'q)
  if (typeof xabar === "function") xabar(yangi === "en" ? "🌐 English" : "🌐 O‘zbekcha");
}

// Sahifa ochilganda: <head>'dagi kichik skript tilni allaqachon qo'ygan bo'lishi mumkin
if (document.documentElement.lang === "en") tilniQoy("en");
document.getElementById("til-tugma")?.addEventListener("click", tilniAlmashtir);
