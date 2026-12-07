// Spichlerz Lipowo — wolne soboty (dane przykładowe, liczone tak samo przy każdym wejściu)
(() => {
  const MIES = ["Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec", "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"];
  const MIES_D = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
  const DNI = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];
  const DNI_K = ["nd.", "pn.", "wt.", "śr.", "czw.", "pt.", "sob."];

  // zajętość: [szansa zajęta, szansa wstępna] dla miesięcy 0–11
  const ZAJETOSC = {
    2027: [.25, .3, .35, .55, .9, .88, .92, .9, .85, .7, .3, .45],
    2028: [.08, .1, .12, .25, .4, .5, .55, .5, .42, .3, .1, .15],
  };
  const WYMUSZ = { "2027-06-12": "wolna", "2027-08-21": "wolna", "2027-09-18": "wstepna", "2027-05-15": "zajeta", "2027-05-22": "zajeta", "2027-05-08": "zajeta", "2027-05-29": "zajeta", "2027-05-01": "zajeta" };

  const klucz = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const ladnie = d => `${d.getDate()} ${MIES_D[d.getMonth()]} ${d.getFullYear()}`;
  const odmiana = (n, a, b, c) => n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? b : c;

  function los(ziarno) { // mulberry32
    return () => { ziarno |= 0; ziarno = ziarno + 0x6D2B79F5 | 0; let t = Math.imul(ziarno ^ ziarno >>> 15, 1 | ziarno); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  const stany = {}; // "2027-06-12" -> wolna | zajeta | wstepna
  const dzis = new Date(); dzis.setHours(0, 0, 0, 0);
  for (const rok of [2027, 2028]) {
    const r = los(rok * 7919);
    const d = new Date(rok, 0, 1);
    while (d.getDay() !== 6) d.setDate(d.getDate() + 1);
    for (; d.getFullYear() === rok; d.setDate(d.getDate() + 7)) {
      const k = klucz(d), p = ZAJETOSC[rok][d.getMonth()], x = r();
      let s = x < p ? "zajeta" : x < p + .07 ? "wstepna" : "wolna";
      if (d < dzis) s = "zajeta";
      stany[k] = WYMUSZ[k] || s;
    }
  }

  const $ = s => document.querySelector(s);
  const miesiace = $("#miesiace");
  let rokTeraz = 2027;

  function rysuj(rok) {
    rokTeraz = rok;
    let html = "", wolnych = 0;
    for (let m = 0; m < 12; m++) {
      const soboty = Object.keys(stany).filter(k => k.startsWith(`${rok}-${String(m + 1).padStart(2, "0")}`));
      const ile = soboty.filter(k => stany[k] === "wolna").length;
      wolnych += ile;
      html += `<div class="mc"><h3 class="mc-nazwa">${MIES[m]}<span class="mc-ile${ile ? " jest" : ""}">${ile ? `${ile} ${odmiana(ile, "wolna", "wolne", "wolnych")}` : "brak wolnych"}</span></h3><div class="soboty">`;
      let i = 0;
      for (const k of soboty) {
        const dzien = +k.slice(8), s = stany[k];
        if (s === "wolna") html += `<button class="sob wolna" data-d="${k}" style="--op:${(i++ * .14).toFixed(2)}s" aria-label="Sobota ${dzien} ${MIES_D[m]} — wolna"><span>${dzien}</span><small>wolna</small></button>`;
        else if (s === "wstepna") html += `<div class="sob wstepna" title="Wstępna rezerwacja"><span>${dzien}</span><small>wstępna</small></div>`;
        else html += `<div class="sob zajeta" title="Zajęta"><span>${dzien}</span></div>`;
      }
      html += `</div></div>`;
    }
    miesiace.innerHTML = html;
    $("#ileWolnych").textContent = wolnych;
    $("#ileWolnychTekst").textContent = odmiana(wolnych, "wolna sobota", "wolne soboty", "wolnych sobót");
    $("#ktoryRok").textContent = rok;
    obserwuj();
  }

  // wolne soboty „zapalają się”, gdy miesiąc wjeżdża na ekran
  let io;
  function obserwuj() {
    if (!("IntersectionObserver" in window)) return;
    io && io.disconnect();
    io = new IntersectionObserver(wpisy => wpisy.forEach(w => {
      if (!w.isIntersecting) return;
      w.target.querySelectorAll(".sob.wolna").forEach(b => b.classList.add("zapal"));
      io.unobserve(w.target);
    }), { threshold: .6 });
    miesiace.querySelectorAll(".mc").forEach(m => io.observe(m));
  }

  document.querySelectorAll(".rok").forEach(b => b.addEventListener("click", () => {
    document.querySelectorAll(".rok").forEach(x => x.setAttribute("aria-selected", x === b));
    rysuj(+b.dataset.rok);
  }));

  // najbliższa wolna sobota w sezonie (maj–wrzesień)
  let sezon = null;
  function najblizsza() {
    sezon = Object.keys(stany).filter(k => stany[k] === "wolna" && +k.slice(5, 7) >= 5 && +k.slice(5, 7) <= 9 && new Date(k) >= dzis).sort()[0];
    $("#najblizszaData").textContent = sezon ? ladnie(new Date(sezon + "T12:00")) : "zapytajcie o 2029";
  }
  najblizsza();
  $("#najblizsza").addEventListener("click", () => sezon ? otworzTermin(sezon) : $("#terminy").scrollIntoView());

  // ---------- okno ----------
  const okno = $("#okno"), fT = $("#formTermin"), fO = $("#formOgladanie"), got = $("#gotowe");
  let wybrany = null;
  function pokaz(krok) {
    [fT, fO, got].forEach(x => x.hidden = x !== krok);
    okno.hidden = false;
    document.body.style.overflow = "hidden";
    const pole = krok.querySelector("input");
    if (pole && matchMedia("(min-width: 861px)").matches) setTimeout(() => pole.focus(), 250);
  }
  function zamknij() { okno.hidden = true; document.body.style.overflow = ""; }
  function otworzTermin(k) {
    wybrany = k;
    const d = new Date(k + "T12:00");
    const lato = d.getMonth() >= 4 && d.getMonth() <= 8;
    $("#oknoEt").textContent = "Wolny termin";
    $("#oknoTyt").textContent = `Sobota, ${ladnie(d)}`;
    fT.querySelector(".okno-fakty dd").textContent = lato ? "od 290 zł / os." : "od 232 zł / os. (−20% zimą)";
    fT.reset();
    pokaz(fT);
  }
  miesiace.addEventListener("click", e => { const b = e.target.closest(".sob.wolna"); if (b) otworzTermin(b.dataset.d); });

  // dni oglądania: najbliższe soboty i niedziele
  const sel = $("#dniOgladania");
  const d0 = new Date(dzis); d0.setDate(d0.getDate() + 1);
  for (let n = 0; sel.options.length < 8 && n < 40; n++, d0.setDate(d0.getDate() + 1)) {
    if (d0.getDay() === 6 || d0.getDay() === 0) sel.add(new Option(`${DNI_K[d0.getDay()]} ${d0.getDate()} ${MIES_D[d0.getMonth()]}, 11:00–16:00`, `${DNI[d0.getDay()]}, ${d0.getDate()} ${MIES_D[d0.getMonth()]}`));
  }
  document.querySelectorAll("[data-ogladanie]").forEach(b => b.addEventListener("click", () => { fO.reset(); pokaz(fO); }));

  const imie = f => (f.imie.value.trim().split(/\s+/)[0] || "").replace(/^./, c => c.toUpperCase());
  fT.addEventListener("submit", e => {
    e.preventDefault();
    const d = new Date(wybrany + "T12:00"), do7 = new Date(dzis); do7.setDate(do7.getDate() + 7);
    $("#gotoweTyt").textContent = "Termin czeka na Was";
    $("#gotoweTekst").textContent = `Dziękujemy${imie(fT) ? ", " + imie(fT) : ""}. Sobotę ${ladnie(d)} trzymamy dla Was do ${do7.getDate()} ${MIES_D[do7.getMonth()]}. Zadzwonimy jeszcze dziś, żeby umówić oglądanie sali.`;
    stany[wybrany] = "wstepna";
    rysuj(+wybrany.slice(0, 4));
    najblizsza();
    pokaz(got);
  });
  fO.addEventListener("submit", e => {
    e.preventDefault();
    $("#gotoweTyt").textContent = "Do zobaczenia w Lipowie";
    $("#gotoweTekst").textContent = `Dziękujemy${imie(fO) ? ", " + imie(fO) : ""}. Czekamy na Was: ${fO.dzien.value}. Dzień wcześniej wyślemy SMS z dojazdem.`;
    pokaz(got);
  });
  okno.addEventListener("click", e => { if (e.target.closest("[data-zamknij]")) zamknij(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && !okno.hidden) zamknij(); });

  // ---------- nagłówek ----------
  const nag = $("#nag");
  const naScroll = () => nag.classList.toggle("przewiniety", scrollY > innerHeight * .6);
  addEventListener("scroll", naScroll, { passive: true }); naScroll();
  $("#menuBtn").addEventListener("click", () => $("#menu").classList.toggle("otwarte"));
  $("#menu").addEventListener("click", e => { if (e.target.closest("a")) $("#menu").classList.remove("otwarte"); });

  // galeria w powiększeniu
  const lupa = $("#lupa");
  $("#gal").addEventListener("click", e => { const g = e.target.closest(".g"); if (!g) return; lupa.querySelector("img").src = g.dataset.src; lupa.querySelector("img").alt = g.querySelector("img").alt; lupa.hidden = false; document.body.style.overflow = "hidden"; });
  lupa.addEventListener("click", () => { lupa.hidden = true; document.body.style.overflow = ""; });
  addEventListener("keydown", e => { if (e.key === "Escape" && !lupa.hidden) { lupa.hidden = true; document.body.style.overflow = ""; } });

  // pasek na dole telefonu po zjechaniu ze zdjęcia
  const dol = document.querySelector(".dol-pasek");
  addEventListener("scroll", () => dol.classList.toggle("widoczny", scrollY > innerHeight * .8), { passive: true });

  // film w hero: stoi przy „ogranicz ruch”, pauzuje poza ekranem
  const film = document.getElementById("heroFilm");
  if (film) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { film.removeAttribute("autoplay"); film.pause(); }
    else new IntersectionObserver(([w]) => { w.isIntersecting ? film.play().catch(() => {}) : film.pause(); }).observe(film);
  }

  rysuj(2027);
})();
