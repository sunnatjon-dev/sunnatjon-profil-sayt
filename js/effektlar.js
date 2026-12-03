// =========================================================
// effektlar.js — zamonaviy bezaklar: sichqoncha nuri va scroll progress chizig'i.
// Barcha sahifalarda ishlaydi (bosh sahifa va loyiha sahifalari).
// =========================================================

// ----- 1. Sichqoncha nuri (spotlight) -----
// Sichqoncha panel ustida yurganda, uning ortidan binafsha nur ergashadi va ramka yorishadi.
// Nurni CSS chizadi (style.css, 11-bo'lim) — JavaScript faqat sichqoncha qayerdaligini aytib turadi.
// Faqat sichqonchali kompyuterlarda ishlaydi (telefonda barmoq "yurmaydi").
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  document.addEventListener("pointermove", (e) => {
    const panel = e.target.closest?.(".panel");
    if (!panel) return;
    const quti = panel.getBoundingClientRect();
    // Sichqoncha panelning qayerida turibdi → CSS o'zgaruvchilariga yozamiz
    panel.style.setProperty("--mx", e.clientX - quti.left + "px");
    panel.style.setProperty("--my", e.clientY - quti.top + "px");
  }, { passive: true });
}


// ----- 2. Scroll progress: sahifaning qancha qismi o'qildi -----
const scrollChiziq = document.getElementById("scroll-bar");
if (scrollChiziq) {
  let kutyapti = false;
  const yangila = () => {
    const jami = document.documentElement.scrollHeight - window.innerHeight;
    const ulush = jami > 0 ? window.scrollY / jami : 0;          // 0 dan 1 gacha
    scrollChiziq.style.transform = `scaleX(${ulush})`;
    kutyapti = false;
  };
  // requestAnimationFrame — bir kadrda faqat bir marta hisoblaymiz (sayt sekinlashmasin)
  window.addEventListener("scroll", () => {
    if (!kutyapti) { kutyapti = true; requestAnimationFrame(yangila); }
  }, { passive: true });
  yangila();
}


