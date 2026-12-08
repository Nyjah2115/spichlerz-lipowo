// Spichlerz Lipowo — wolne soboty, pasek rezerwacji na filmie i kalendarz (dane przykładowe, takie same przy każdym wejściu)
(() => {
  const MIES = ["Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec", "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"];
  const MIES_D = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
  const DNI = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];
  const MENU = [
    { n: "Klasyczne", c: 290 },
    { n: "Staropolskie", c: 340 },
    { n: "Degustacyjne", c: 390 },
  ];
  const GOSCIE_MIN = 60, GOSCIE_MAX = 160;

  // zajętość: [szansa, że sobota jest zajęta] dla miesięcy 0–11
  const ZAJETOSC = {
    2026: Array(12).fill(.92),
    2027: [.25, .3, .35, .55, .9, .88, .92, .9, .85, .7, .3, .45],
    2028: [.08, .1, .12, .25, .4, .5, .55, .5, .42, .3, .1, .15],
  };
  const WYMUSZ = { "2027-06-12": "wolna", "2027-08-21": "wolna", "2027-09-18": "wstepna", "2027-05-15": "zajeta", "2027-05-22": "zajeta", "2027-05-08": "zajeta", "2027-05-29": "zajeta", "2027-05-01": "zajeta" };

  const klucz = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const zKlucza = k => { const [r, m, d] = k.split("-").map(Number); return new Date(r, m - 1, d); };
  const ladnie = d => `${d.getDate()} ${MIES_D[d.getMonth()]} ${d.getFullYear()}`;
  const wielka = t => t.replace(/^./, c => c.toUpperCase());
  const dlugo = k => { const d = zKlucza(k); return `${DNI[d.getDay()]}, ${ladnie(d)}`; };
  const zl = n => n.toLocaleString("pl-PL") + " zł";

  function los(ziarno) { // mulberry32
    return () => { ziarno |= 0; ziarno = ziarno + 0x6D2B79F5 | 0; let t = Math.imul(ziarno ^ ziarno >>> 15, 1 | ziarno); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  const stany = {}; // "2027-06-12" -> wolna | zajeta | wstepna
  const dzis = new Date(); dzis.setHours(0, 0, 0, 0);
  for (const rok of [2026, 2027, 2028]) {
    const r = los(rok * 7919);
    const d = new Date(rok, 0, 1);
    while (d.getDay() !== 6) d.setDate(d.getDate() + 1);
    for (; d.getFullYear() === rok; d.setDate(d.getDate() + 7)) {
      const k = klucz(d), p = ZAJETOSC[rok][d.getMonth()], x = r();
      stany[k] = WYMUSZ[k] || (x < p ? "zajeta" : x < p + .07 ? "wstepna" : "wolna");
    }
  }

  // wspólny stan paska na filmie i panelu w sekcji terminów
  const pierwszy = new Date(dzis.getFullYear(), dzis.getMonth(), 1);
  const ostatni = new Date(2028, 10, 1);                                   // ostatnia para: listopad i grudzień 2028
  const sezon = dzis.getMonth() >= 9 ? new Date(dzis.getFullYear() + 1, 4, 1) : dzis.getMonth() < 4 ? new Date(dzis.getFullYear(), 4, 1) : new Date(pierwszy);
  const stan = { data: null, goscie: 100, menu: 0, twoj: null, imie: "", krok: "wybor", miesiac: new Date(sezon), miesiacHero: new Date(sezon) };

  const zima = k => { const m = zKlucza(k).getMonth(); return m >= 10 || m <= 2; };
  const cenaOs = (i = stan.menu) => stan.data && zima(stan.data) ? Math.round(MENU[i].c * .8) : MENU[i].c;
  const cena = () => stan.goscie * cenaOs();
  const przytnij = m => +m < +pierwszy ? new Date(pierwszy) : +m > +ostatni ? new Date(ostatni) : m;
  const miesiacZ = k => { const d = zKlucza(k); return przytnij(new Date(d.getFullYear(), d.getMonth(), 1)); };

  const $ = s => document.querySelector(s);
  const hero = $(".hero"), pasek = $("#rezerwacja"), siatki = $("#siatki"), siatkiHero = $("#siatkiHero");
  const wyborData = $("#wyborData"), wyborGoscie = $("#wyborGoscie"), wyborMenu = $("#wyborMenu"), wynik = $("#wynik");
  const panel = $("#pobyt"), wolneSezon = $("#wolneSezon");

  // ---------- kalendarz: dwa miesiące, do kliknięcia tylko wolne soboty ----------
  function rysujSiatke(el, miesiac) {
    let html = "";
    for (let m = 0; m < 2; m++) {
      const p = new Date(miesiac.getFullYear(), miesiac.getMonth() + m, 1);
      html += `<div class="mies"><p class="mies-nazwa">${MIES[p.getMonth()]} ${p.getFullYear()}</p><div class="mies-dni">`;
      html += ["pn", "wt", "śr", "cz", "pt", "sb", "nd"].map((t, i) => `<span class="mies-tyg${i === 5 ? " sb" : ""}">${t}</span>`).join("");
      html += "<span></span>".repeat((p.getDay() + 6) % 7);
      const ile = new Date(p.getFullYear(), p.getMonth() + 1, 0).getDate();
      for (let n = 1; n <= ile; n++) {
        const d = new Date(p.getFullYear(), p.getMonth(), n), k = klucz(d), opis = `Sobota ${n} ${MIES_D[p.getMonth()]}`;
        if (d < dzis) html += `<span class="dzien dzien-przeszly">${n}</span>`;
        else if (d.getDay() !== 6) html += `<span class="dzien${+d === +dzis ? " dzien-dzis" : ""}">${n}</span>`;
        else if (k === stan.data || k === stan.twoj) html += `<button type="button" class="dzien dzien-wybrany" data-d="${k}" aria-label="${opis}, Wasz termin">${n}</button>`;
        else if (stany[k] === "wolna") html += `<button type="button" class="dzien dzien-wolna" data-d="${k}" aria-label="${opis}, wolna">${n}</button>`;
        else if (stany[k] === "wstepna") html += `<span class="dzien dzien-wstepna" title="Wstępna rezerwacja">${n}</span>`;
        else html += `<span class="dzien dzien-zajeta" title="Zajęta">${n}</span>`;
      }
      html += "</div></div>";
    }
    el.innerHTML = html;
  }
  function rysujKalendarze() {
    rysujSiatke(siatki, stan.miesiac);
    rysujSiatke(siatkiHero, stan.miesiacHero);
    for (const [sel, m] of [["[data-krok]", stan.miesiac], ["[data-krok-hero]", stan.miesiacHero]]) {
      const [wstecz, dalej] = document.querySelectorAll(sel);
      wstecz.disabled = +m <= +pierwszy;
      dalej.disabled = +m >= +ostatni;
    }
  }

  // najbliższe wolne soboty w sezonie (maj–wrzesień)
  const wolneWSezonie = () => Object.keys(stany).filter(k => stany[k] === "wolna" && zKlucza(k) >= dzis && +k.slice(5, 7) >= 5 && +k.slice(5, 7) <= 9).sort();
  function rysujWolne() {
    wolneSezon.innerHTML = wolneWSezonie().slice(0, 6).map(k => `<button type="button" class="chip${k === stan.data ? " on" : ""}" data-d="${k}">${ladnie(zKlucza(k))}</button>`).join("");
  }

  function rysujPasek() {
    const wart = s => pasek.querySelector(`[data-wart="${s}"]`);
    wart("data").textContent = stan.data ? ladnie(zKlucza(stan.data)) : "Wybierzcie sobotę";
    wart("data").classList.toggle("rez-pusta", !stan.data);
    wart("goscie").textContent = `${stan.goscie} osób`;
    wart("menu").textContent = `${MENU[stan.menu].n}, ${cenaOs()} zł`;
    wyborGoscie.querySelector("[data-ile]").textContent = stan.goscie;
    wyborGoscie.querySelector('[data-g="-10"]').disabled = stan.goscie <= GOSCIE_MIN;
    wyborGoscie.querySelector('[data-g="10"]').disabled = stan.goscie >= GOSCIE_MAX;
    wyborMenu.querySelectorAll(".menu-opcja").forEach((b, i) => {
      b.classList.toggle("on", i === stan.menu);
      b.querySelector("span").textContent = `${cenaOs(i)} zł / os.`;
    });
  }

  // ---------- formularz i potwierdzenie (panel i okno) ----------
  const formularzHtml = () => `<form class="form-termin" novalidate>
      <div class="pola">
        <label>Imię i nazwisko<input name="imie" autocomplete="off"></label>
        <label>Telefon<input name="tel" type="tel" inputmode="tel" autocomplete="off"></label>
      </div>
      <p class="pole-blad" hidden>Podajcie imię i numer telefonu.</p>
      <button class="btn btn-braz btn-pelny" type="submit">Przytrzymajcie termin</button>
    </form>`;
  function poprawny(f) {
    const okImie = f.imie.value.trim().length > 1, okTel = f.tel.value.replace(/\D/g, "").length >= 9;
    f.imie.classList.toggle("blad", !okImie);
    f.tel.classList.toggle("blad", !okTel);
    f.querySelector(".pole-blad").hidden = okImie && okTel;
    if (!okImie) f.imie.focus(); else if (!okTel) f.tel.focus();
    return okImie && okTel;
  }
  function gotoweTekst() {
    const do7 = new Date(dzis); do7.setDate(do7.getDate() + 7);
    return `Dziękujemy${stan.imie ? ", " + stan.imie : ""}. Sobotę ${ladnie(zKlucza(stan.twoj))} trzymamy dla Was do ${do7.getDate()} ${MIES_D[do7.getMonth()]}. Ewa zadzwoni jeszcze dziś, żeby umówić oglądanie sali.`;
  }
  function przytrzymaj(f) {
    stan.imie = (f.imie.value.trim().split(/\s+/)[0] || "").replace(/^./, c => c.toUpperCase());
    stan.twoj = stan.data;
    stany[stan.data] = "wstepna";
    stan.krok = "gotowe";
    najblizsza();
    rysuj();
  }

  // ---------- panel „Wasze wesele” obok kalendarza ----------
  function rysujPanel() {
    if (stan.krok === "gotowe") {
      panel.innerHTML = `<p class="ok-napis">✓ Termin przytrzymany</p>
        <p class="pobyt-tyt">Termin czeka na Was</p>
        <div class="pobyt-wiersz"><span>Data</span><b>${wielka(dlugo(stan.twoj))}</b></div>
        <div class="pobyt-wiersz"><span>Szacunkowo</span><b>${zl(cena())}</b></div>
        <p class="pobyt-info">${gotoweTekst()}</p>
        <button class="pobyt-wstecz" type="button" data-akcja="od-nowa">Sprawdźcie inny termin</button>`;
      return;
    }
    if (stan.krok === "dane") {
      panel.innerHTML = `<p class="pobyt-tyt">Przytrzymajcie termin</p>
        <div class="pobyt-wiersz"><span>${wielka(dlugo(stan.data))}</span><b>${zl(cena())}</b></div>
        ${formularzHtml()}
        <p class="pobyt-info">Bez zaliczki. Trzymamy termin 7 dni, w tym czasie umawiamy oglądanie sali.</p>
        <button class="pobyt-wstecz" type="button" data-akcja="wstecz">← Zmień termin</button>`;
      return;
    }
    panel.innerHTML = `<p class="pobyt-tyt">Wasze wesele</p>
      <div class="pobyt-wiersz"><span>Data</span><b>${stan.data ? wielka(dlugo(stan.data)) : "—"}</b></div>
      <div class="pobyt-wiersz"><span>Goście</span><span class="licznik-g"><button type="button" data-akcja="mniej" aria-label="Mniej gości"${stan.goscie <= GOSCIE_MIN ? " disabled" : ""}>−</button><b>${stan.goscie}</b><button type="button" data-akcja="wiecej" aria-label="Więcej gości"${stan.goscie >= GOSCIE_MAX ? " disabled" : ""}>+</button></span></div>
      <div class="pobyt-wiersz"><span>Menu</span><select data-akcja="menu" aria-label="Menu">${MENU.map((m, i) => `<option value="${i}"${i === stan.menu ? " selected" : ""}>${m.n}, ${cenaOs(i)} zł</option>`).join("")}</select></div>
      ${stan.data
        ? `<div class="pobyt-suma"><span>Szacunkowo</span><b>${zl(cena())}</b></div>
           <p class="pobyt-info">${stan.goscie} × ${cenaOs()} zł za menu i salę na wyłączność${zima(stan.data) ? ", z rabatem 20% poza sezonem" : ""}. Noclegi 180 zł za osobę ze śniadaniem.</p>`
        : `<p class="pobyt-info">Wybierzcie wolną sobotę w kalendarzu, a od razu policzymy koszt wesela.</p>`}
      <button class="btn btn-braz btn-pelny" type="button" data-akcja="trzymaj"${stan.data ? "" : " disabled"}>Przytrzymajcie termin</button>`;
  }
  panel.addEventListener("click", e => {
    const a = e.target.closest("[data-akcja]")?.dataset.akcja;
    if (a === "mniej" || a === "wiecej") stan.goscie = Math.min(GOSCIE_MAX, Math.max(GOSCIE_MIN, stan.goscie + (a === "wiecej" ? 10 : -10)));
    else if (a === "trzymaj") { stan.krok = "dane"; rysujPanel(); panel.querySelector("input").focus({ preventScroll: true }); return; }
    else if (a === "wstecz") stan.krok = "wybor";
    else if (a === "od-nowa") { stan.krok = "wybor"; stan.data = null; }
    else return;
    rysuj();
  });
  panel.addEventListener("change", e => { if (e.target.dataset.akcja === "menu") { stan.menu = +e.target.value; rysuj(); } });
  panel.addEventListener("submit", e => { e.preventDefault(); if (poprawny(e.target)) przytrzymaj(e.target); });

  function rysuj() { rysujKalendarze(); rysujWolne(); rysujPasek(); rysujPanel(); }

  // wybór soboty: z kalendarza, z listy wolnych albo z paska na górze
  function wybierz(k) {
    stan.data = k; stan.krok = "wybor";
    const m = miesiacZ(k);
    if (+m < +stan.miesiac || +m > +new Date(stan.miesiac.getFullYear(), stan.miesiac.getMonth() + 1, 1)) stan.miesiac = m;
    rysuj();
  }
  siatki.addEventListener("click", e => { const b = e.target.closest(".dzien-wolna"); if (b) wybierz(b.dataset.d); });
  wolneSezon.addEventListener("click", e => { const b = e.target.closest(".chip"); if (b) { stan.miesiac = miesiacZ(b.dataset.d); wybierz(b.dataset.d); } });
  document.querySelectorAll("[data-krok]").forEach(b => b.addEventListener("click", () => {
    stan.miesiac = przytnij(new Date(stan.miesiac.getFullYear(), stan.miesiac.getMonth() + +b.dataset.krok, 1));
    rysujKalendarze();
  }));

  // ---------- pasek rezerwacji na filmie: okienka nad paskiem ----------
  const wybory = { data: wyborData, goscie: wyborGoscie, menu: wyborMenu };
  function zamknijWybory() {
    for (const w of [wyborData, wyborGoscie, wyborMenu, wynik]) w.hidden = true;
    pasek.querySelectorAll(".aktywne").forEach(p => p.classList.remove("aktywne"));
  }
  function pokazNadPaskiem(w, pole) {
    zamknijWybory();
    w.hidden = false;
    const h = hero.getBoundingClientRect(), p = pasek.getBoundingClientRect(), o = (pole || pasek).getBoundingClientRect();
    w.style.left = Math.min(Math.max(14, o.left - h.left), h.width - w.offsetWidth - 14) + "px";
    // nad paskiem; na niskim ekranie okienko może nachodzić na pasek, ale nie wychodzi nad ekran
    const gora = Math.max(8, h.top + 8);
    w.style.bottom = Math.min(h.bottom - p.top + 10, h.bottom - gora - w.offsetHeight) + "px";
    if (pole) pole.classList.add("aktywne");
  }
  function otworzKalendarzHero() {
    if (stan.data) stan.miesiacHero = miesiacZ(stan.data);
    rysujKalendarze();
    pokazNadPaskiem(wyborData, pasek.querySelector('[data-pole="data"]'));
  }
  pasek.addEventListener("click", e => {
    const pole = e.target.closest("[data-pole]");
    if (!pole) return;
    e.stopPropagation();
    const w = wybory[pole.dataset.pole];
    if (!w.hidden) { zamknijWybory(); return; }
    if (w === wyborData) otworzKalendarzHero(); else pokazNadPaskiem(w, pole);
  });
  // kliknięcia w okienkach nie zamykają ich (treść jest przerysowywana)
  for (const w of [wyborData, wyborGoscie, wyborMenu, wynik]) w.addEventListener("click", e => e.stopPropagation());

  siatkiHero.addEventListener("click", e => {
    const b = e.target.closest(".dzien-wolna, .dzien-wybrany");
    if (!b) return;
    wybierz(b.dataset.d);
    setTimeout(zamknijWybory, 260);                                  // po wybraniu soboty kalendarz się chowa
  });
  document.querySelectorAll("[data-krok-hero]").forEach(b => b.addEventListener("click", () => {
    stan.miesiacHero = przytnij(new Date(stan.miesiacHero.getFullYear(), stan.miesiacHero.getMonth() + +b.dataset.krokHero, 1));
    rysujKalendarze();
  }));
  wyborData.querySelector(".wybor-wyczysc").addEventListener("click", () => { stan.data = null; stan.krok = "wybor"; rysuj(); });
  wyborGoscie.addEventListener("click", e => {
    const b = e.target.closest("[data-g]");
    if (b) { stan.goscie = Math.min(GOSCIE_MAX, Math.max(GOSCIE_MIN, stan.goscie + +b.dataset.g)); rysuj(); }
    if (e.target.closest(".wybor-gotowe")) zamknijWybory();
  });
  wyborMenu.addEventListener("click", e => {
    const b = e.target.closest(".menu-opcja");
    if (!b) return;
    stan.menu = +b.dataset.menu; rysuj();
    setTimeout(zamknijWybory, 200);
  });

  // „Sprawdź termin”: bez daty otwiera kalendarz, z datą pokazuje wynik nad paskiem
  pasek.addEventListener("submit", e => {
    e.preventDefault(); e.stopPropagation();
    if (!stan.data) { otworzKalendarzHero(); return; }
    const twoj = stan.data === stan.twoj;
    wynik.innerHTML = `<button class="wybor-x" type="button" aria-label="Zamknij">×</button>
      <p class="wynik-tyt"><i>✓</i>${twoj ? "Ten termin już trzymamy dla Was" : `${wielka(dlugo(stan.data))} jest wolna`}</p>
      ${twoj ? `<div class="wynik-wiersz"><span>Data</span><b>${wielka(dlugo(stan.data))}</b></div>` : ""}
      <div class="wynik-wiersz"><span>Goście</span><b>${stan.goscie} osób</b></div>
      <div class="wynik-wiersz"><span>Menu</span><b>${MENU[stan.menu].n}, ${cenaOs()} zł / os.</b></div>
      <div class="wynik-dol"><p class="wynik-cena"><b>${zl(cena())}</b><small>szacunkowo, menu i sala na wyłączność</small></p>
        ${twoj ? `<button class="btn btn-obrys" type="button" data-w="zmien">Inny termin</button>` : `<button class="btn btn-braz" type="button" data-w="trzymaj">Przytrzymajcie termin</button>`}</div>
      <p class="wynik-info">${twoj ? "Ewa zadzwoni, żeby umówić oglądanie sali." : "Bez zaliczki trzymamy termin 7 dni. W tym czasie umówimy oglądanie sali."}</p>`;
    pokazNadPaskiem(wynik);
  });
  wynik.addEventListener("click", e => {
    if (e.target.closest(".wybor-x")) zamknijWybory();
    const a = e.target.closest("[data-w]")?.dataset.w;
    if (a === "trzymaj") { zamknijWybory(); otworzOkno(); }
    if (a === "zmien") otworzKalendarzHero();
  });
  document.addEventListener("click", e => { if (!e.target.closest(".wybor, .rezerwacja")) zamknijWybory(); });
  let szer = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== szer) { szer = innerWidth; zamknijWybory(); } });

  // ---------- okno z formularzem (z paska na filmie) ----------
  const okno = $("#okno"), oknoTresc = $("#oknoTresc");
  function otworzOkno() {
    oknoTresc.innerHTML = `<p class="okno-et">Wolny termin</p>
      <h3 class="okno-tyt" id="oknoTyt">${wielka(dlugo(stan.data))}</h3>
      <dl class="okno-fakty">
        <div><dt>Goście</dt><dd>${stan.goscie} osób</dd></div>
        <div><dt>Menu</dt><dd>${MENU[stan.menu].n}, ${cenaOs()} zł / os.</dd></div>
        <div><dt>Szacunkowo</dt><dd>${zl(cena())}</dd></div>
      </dl>
      ${formularzHtml()}
      <p class="okno-maly">Bez zaliczki. Trzymamy termin 7 dni, w tym czasie umawiamy oglądanie sali.</p>`;
    okno.hidden = false;
    document.body.style.overflow = "hidden";
    if (matchMedia("(min-width: 861px)").matches) setTimeout(() => oknoTresc.querySelector("input").focus(), 250);
  }
  function zamknijOkno() { okno.hidden = true; document.body.style.overflow = ""; }
  okno.addEventListener("click", e => { if (e.target.closest("[data-zamknij]")) zamknijOkno(); });
  okno.addEventListener("submit", e => {
    e.preventDefault();
    if (!poprawny(e.target)) return;
    przytrzymaj(e.target);
    oknoTresc.innerHTML = `<p class="ok-napis">✓ Termin przytrzymany</p>
      <h3 class="okno-tyt" id="oknoTyt">Termin czeka na Was</h3>
      <p class="okno-tekst">${gotoweTekst()}</p>
      <button class="btn btn-braz btn-pelny" data-zamknij type="button">Zamknij</button>`;
  });
  addEventListener("keydown", e => { if (e.key === "Escape") { zamknijWybory(); if (!okno.hidden) zamknijOkno(); } });

  // ---------- najbliższa wolna sobota w pasku na górze ----------
  let najb = null;
  function najblizsza() {
    najb = wolneWSezonie()[0];
    $("#najblizszaData").textContent = najb ? ladnie(zKlucza(najb)) : "zapytajcie o 2029";
  }
  $("#najblizsza").addEventListener("click", () => {
    if (najb) { stan.miesiac = miesiacZ(najb); wybierz(najb); }
    $("#terminy").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });

  // ---------- nagłówek: na filmie przezroczysty, niżej biały ----------
  const nag = $("#nag"), menu = $("#menu");
  const naScroll = () => nag.classList.toggle("nag--staly", scrollY > hero.offsetHeight - 110 || menu.classList.contains("otwarte"));
  addEventListener("scroll", naScroll, { passive: true });
  $("#menuBtn").addEventListener("click", () => { menu.classList.toggle("otwarte"); naScroll(); });
  menu.addEventListener("click", e => { if (e.target.closest("a")) { menu.classList.remove("otwarte"); naScroll(); } });

  // galeria w powiększeniu
  const lupa = $("#lupa");
  $("#gal").addEventListener("click", e => { const g = e.target.closest(".g"); if (!g) return; lupa.querySelector("img").src = g.dataset.src; lupa.querySelector("img").alt = g.querySelector("img").alt; lupa.hidden = false; document.body.style.overflow = "hidden"; });
  lupa.addEventListener("click", () => { lupa.hidden = true; document.body.style.overflow = ""; });
  addEventListener("keydown", e => { if (e.key === "Escape" && !lupa.hidden) { lupa.hidden = true; document.body.style.overflow = ""; } });

  // pasek na dole telefonu: po zjechaniu z filmu, ale nie przy kalendarzu
  const dol = $(".dol-pasek");
  let przyTerminach = false;
  const naDole = () => dol.classList.toggle("widoczny", scrollY > innerHeight * .8 && !przyTerminach);
  if ("IntersectionObserver" in window) new IntersectionObserver(([w]) => { przyTerminach = w.isIntersecting; naDole(); }).observe($("#terminy"));
  addEventListener("scroll", naDole, { passive: true });

  najblizsza();
  rysuj();
  naScroll();
})();
