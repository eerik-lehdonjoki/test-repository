(() => {
  "use strict";

  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const dialog = $("#guide");
  const page = $("#page");
  const bookButton = $("#open-book");
  const soundButton = $("#sound");
  const motionButton = $("#motion");
  const screenButton = $("#fullscreen");
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  const touch = matchMedia("(pointer: coarse)");
  const storageKey = "nordic-forest.finds.v1";
  const sound = new ForestSound();
  const scene = new ForestScene($(".stage"));
  let isNight = false;
  let paused = motionPreference.matches;
  let noticeTimer;
  let hintTimer;

  const animals = {
    fox: {
      name: "Kettu", latin: "Vulpes vulpes", type: "Nisäkäs",
      clue: "Rantakallion asukas", hint: "Etsi tuuheaa häntää vasemmalta.",
      description: "Kettu kuulee myyrän liikkeet jopa lumen läpi. Kun se on paikantanut saaliinsa, se loikkaa korkealle ja sukeltaa kuono edellä lumeen.",
      feature: "Valkoinen hännänpää ja mustat korvantaustat"
    },
    swan: {
      name: "Laulujoutsen", latin: "Cygnus cygnus", type: "Lintu",
      clue: "Järven uimari", hint: "Katso, mikä lipuu järven pinnalla.",
      description: "Suomen kansallislinnun trumpettimainen ääni kantaa kauas järven yli. Laulujoutsenpari voi palata samalle pesimälammelle vuodesta toiseen.",
      feature: "Pitkä suora kaula ja keltamusta nokka"
    },
    moose: {
      name: "Hirvi", latin: "Alces alces", type: "Nisäkäs",
      clue: "Metsän jättiläinen", hint: "Tutki oikean rannan metsänreunaa.",
      description: "Hirvi on Suomen suurin maanisäkäs ja taitava uimari. Kesäisin se kahlaa rantaveteen ja voi upottaa koko päänsä veden alle tavoitellessaan vesikasveja.",
      feature: "Korkeat jalat, suuri turpa ja sonnin sarvet"
    },
    owl: {
      name: "Helmipöllö", latin: "Aegolius funereus", type: "Lintu",
      clue: "Yön tarkkailija", hint: "Katso yöllä oikean männyn oksalle.",
      description: "Helmipöllö lähtee saalistamaan hämärässä. Sen tarkka kuulo auttaa paikantamaan myyrän pimeässäkin. Pesäpaikaksi kelpaa usein palokärjen vanha kolo.",
      feature: "Keltaiset silmät ja vaaleat pilkut päälaella"
    }
  };
  const ids = Object.keys(animals);
  const discovered = new Set();
  const icon = id => '<svg class="icon" aria-hidden="true"><use href="#' + id + '"/></svg>';
  const animalButton = id => $('.animal[data-id="' + id + '"]');

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) saved.filter(id => ids.includes(id)).forEach(id => discovered.add(id));
  } catch { /* The book works in memory when local storage is unavailable. */ }

  function notify(message) {
    clearTimeout(noticeTimer);
    $("#message").textContent = message;
    noticeTimer = setTimeout(() => { $("#message").textContent = ""; }, 3400);
  }

  function drawBookCount() {
    const total = discovered.size;
    $("#count").textContent = total + "/" + ids.length;
    bookButton.setAttribute("aria-label", "Eläinkirja " + total + "/" + ids.length + " eläintä löydetty");
    for (const id of ids) {
      const button = animalButton(id);
      const found = discovered.has(id);
      button.classList.toggle("found", found);
      if (found) button.classList.remove("highlight");
      button.querySelector("use").setAttribute("href", found ? "#check" : "#plus");
    }
    const action = touch.matches ? "Napauta" : "Klikkaa";
    let line = action + " eläimiä ja täydennä eläinkirjasi.";
    if (total === 3 && !discovered.has("owl") && !isNight) line = "Viimeinen eläin herää yöllä.";
    if (total === ids.length) line = "Löysit kaikki neljä eläintä!";
    $("#invitation").textContent = line;
  }

  function remember() {
    try {
      localStorage.setItem(storageKey, JSON.stringify([...discovered]));
    } catch { /* Private browsing can block storage. */ }
    drawBookCount();
  }

  function setTime(night) {
    if (isNight === night) return;
    isNight = night;
    root.dataset.time = night ? "night" : "day";
    $('meta[name="theme-color"]').content = night ? "#071638" : "#abd7d3";
    $("#day").setAttribute("aria-pressed", String(!night));
    $("#night").setAttribute("aria-pressed", String(night));
    $(".owl").disabled = !night;
    scene.setNight(night);
    sound.set(sound.on, night);
    drawBookCount();
  }

  function updateButton(button, label, symbol) {
    button.setAttribute("aria-label", label);
    button.querySelector("use").setAttribute("href", "#" + symbol);
  }

  function setPaused(value) {
    paused = value;
    root.dataset.paused = String(paused);
    updateButton(motionButton, paused ? "Jatka animaatioita" : "Pysäytä animaatiot", paused ? "play" : "pause");
    scene.setPaused(paused);
  }

  // Fullscreen is optional in embedded browsers. A distraction-free view also
  // works on phones that do not support fullscreen for arbitrary elements.
  const nativeScreen = document.fullscreenEnabled && root.requestFullscreen;
  function refreshView() {
    const quiet = root.classList.contains("quiet");
    const full = !!document.fullscreenElement;
    for (const id of ids) animalButton(id).inert = quiet;
    const label = quiet ? "Näytä säätimet" : full ? "Poistu koko näytöstä"
      : nativeScreen ? "Koko näyttö" : "Näytä vain maisema";
    updateButton(screenButton, label, quiet || full ? "shrink" : "expand");
  }
  async function toggleScreen() {
    if (root.classList.contains("quiet") || !nativeScreen) {
      root.classList.toggle("quiet");
    } else {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await root.requestFullscreen();
      } catch {
        if (!document.fullscreenElement) root.classList.add("quiet");
      }
    }
    refreshView();
    if (paused) scene.paint();
  }

  function show(content) {
    page.innerHTML = content;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $(".close").focus({preventScroll: true});
  }

  function openBook() {
    const count = discovered.size;
    const entries = ids.map(id => {
      const animal = animals[id];
      const found = discovered.has(id);
      const heading = found ? animal.name : animal.clue;
      const subline = found ? animal.latin : animal.hint;
      return `<button class="entry ${found ? "known" : ""}" type="button"
                data-${found ? "read" : "hint"}="${id}">
          <span class="portrait"><img src="./assets/images/${id}.webp" alt=""></span>
          <span><strong>${heading}</strong><small>${subline}</small></span>
          ${icon(id === "owl" && !found && !isNight ? "moon" : "next")}
        </button>`;
    }).join("");

    show(`<div class="book-page">
        <p class="eyebrow">${icon("book")} Koli, Suomi</p>
        <h2 id="modal-heading">Eläinkirja</h2>
        <div class="progress">
          <span>${count === ids.length ? "Kaikki eläimet löydetty!" : "Löydetty " + count + " / " + ids.length}</span>
          <div class="dots" aria-hidden="true">${ids.map((_, i) => '<i class="' + (i < count ? "filled" : "") + '"></i>').join("")}</div>
        </div>
        <div class="entries">${entries}</div>
        <div class="page-actions">
          ${count ? '<button type="button" class="reset text-button" data-reset>' + icon("restart") + 'Aloita alusta</button>' : ""}
          <button type="button" class="primary" data-close>Takaisin metsään ${icon("arrow")}</button>
        </div>
      </div>`);
  }

  function openAnimal(id) {
    const animal = animals[id];
    const isNew = !discovered.has(id);
    if (isNew) {
      discovered.add(id);
      remember();
    }
    let status = isNew ? "Uusi löytö" : animal.type;
    if (isNew && discovered.size === ids.length) status = "Kaikki löydetty!";
    show(`<article class="species">
        <div class="illustration ${id}-picture">
          <img alt="" src="./assets/images/${id}.webp">
        </div>
        <div class="species-copy">
          <p class="eyebrow">${icon(isNew ? "check" : "paw")} ${status} <span>·</span> ${discovered.size}/${ids.length}</p>
          <h2 id="modal-heading">${animal.name}</h2>
          <p class="latin" lang="la">${animal.latin}</p>
          <p class="description">${animal.description}</p>
          <div class="characteristic"><strong>Tuntomerkit</strong>${animal.feature}</div>
          <div class="page-actions">
            <button type="button" class="text-button" data-book>${icon("book")} Eläinkirja</button>
            <button type="button" class="primary" data-close>Jatka retkeä ${icon("arrow")}</button>
          </div>
        </div>
      </article>`);
  }

  function hint(id) {
    dialog.close();
    if (id === "owl") setTime(true);
    const button = animalButton(id);
    clearTimeout(hintTimer);
    $(".highlight")?.classList.remove("highlight");
    button.classList.add("highlight");
    button.focus({preventScroll: true});
    hintTimer = setTimeout(() => button.classList.remove("highlight"), 5500);
  }

  page.addEventListener("click", event => {
    const action = event.target.closest("button")?.dataset;
    if (!action) return;
    if (action.hint) hint(action.hint);
    else if (action.read) openAnimal(action.read);
    else if ("book" in action) openBook();
    else if ("close" in action) dialog.close();
    else if ("reset" in action) {
      show(`<div class="book-page confirm">
          <p class="eyebrow">${icon("restart")} Eläinkirja</p>
          <h2 id="modal-heading">Aloitetaanko alusta?</h2>
          <p>Kaikki löydöt poistetaan tämän selaimen eläinkirjasta.</p>
          <div class="page-actions">
            <button type="button" class="text-button" data-book>Peruuta</button>
            <button type="button" class="primary" data-clear>Aloita alusta</button>
          </div>
        </div>`);
    } else if ("clear" in action) {
      discovered.clear();
      remember();
      setTime(false);
      dialog.close();
      notify("Eläinkirja on taas tyhjä.");
    }
  });
  $(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  ids.forEach(id => animalButton(id).addEventListener("click", () => openAnimal(id)));
  bookButton.addEventListener("click", openBook);
  $("#day").addEventListener("click", () => setTime(false));
  $("#night").addEventListener("click", () => setTime(true));
  motionButton.addEventListener("click", () => setPaused(!paused));
  motionPreference.addEventListener("change", () => setPaused(motionPreference.matches));
  touch.addEventListener("change", drawBookCount);
  screenButton.addEventListener("click", toggleScreen);
  document.addEventListener("fullscreenchange", refreshView);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && root.classList.contains("quiet") && !dialog.open) toggleScreen();
  });
  soundButton.addEventListener("click", () => {
    sound.set(!sound.on, isNight);
    soundButton.setAttribute("aria-checked", String(sound.on));
  });
  sound.onError = () => {
    soundButton.setAttribute("aria-checked", "false");
    notify("Ääntä ei voitu toistaa. Yritä uudelleen.");
  };
  setPaused(paused);
  refreshView();
  drawBookCount();
})();
