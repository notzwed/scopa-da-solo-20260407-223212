(function () {
  "use strict";

  const logic = window.ScopaLogic;

  if (!logic) {
    return;
  }

  const STORAGE_KEY = "scopa-solo-best-scope";
  const CLASSIC_RATIO = "680 / 980";
  const FACE_ASSET_BASE = "assets/classic";
  const DISPLAY_RANK = {
    1: "A",
    8: "J",
    9: "Q",
    10: "K"
  };
  const SUIT_THEME = {
    bastoni: {
      css: "clubs",
      color: "#111111",
      accent: "#28426b",
      light: "#eef3ff"
    },
    coppe: {
      css: "hearts",
      color: "#c81e34",
      accent: "#a01727",
      light: "#fde8ed"
    },
    denari: {
      css: "diamonds",
      color: "#d64923",
      accent: "#bd6a12",
      light: "#fff0db"
    },
    spade: {
      css: "spades",
      color: "#111111",
      accent: "#3a495e",
      light: "#eef1f6"
    }
  };
  const FACE_PALETTES = {
    J: {
      robe: "#f2d34e",
      trim: "#d7263d",
      band: "#111111",
      hair: "#f1d389",
      line: "#111111",
      accent: "#2f65b8"
    },
    Q: {
      robe: "#d62839",
      trim: "#f2d34e",
      band: "#111111",
      hair: "#f0c865",
      line: "#111111",
      accent: "#2f65b8"
    },
    K: {
      robe: "#2f65b8",
      trim: "#f2d34e",
      band: "#d7263d",
      hair: "#f1d389",
      line: "#111111",
      accent: "#d62839"
    }
  };
  const PIP_LAYOUTS = {
    1: [{ x: 50, y: 50, size: 58 }],
    2: [
      { x: 50, y: 24, size: 52 },
      { x: 50, y: 76, size: 52, flip: true }
    ],
    3: [
      { x: 50, y: 22, size: 50 },
      { x: 50, y: 50, size: 54 },
      { x: 50, y: 78, size: 50, flip: true }
    ],
    4: [
      { x: 31, y: 24, size: 46 },
      { x: 69, y: 24, size: 46 },
      { x: 31, y: 76, size: 46, flip: true },
      { x: 69, y: 76, size: 46, flip: true }
    ],
    5: [
      { x: 31, y: 24, size: 44 },
      { x: 69, y: 24, size: 44 },
      { x: 50, y: 50, size: 52 },
      { x: 31, y: 76, size: 44, flip: true },
      { x: 69, y: 76, size: 44, flip: true }
    ],
    6: [
      { x: 31, y: 22, size: 42 },
      { x: 69, y: 22, size: 42 },
      { x: 31, y: 50, size: 42 },
      { x: 69, y: 50, size: 42 },
      { x: 31, y: 78, size: 42, flip: true },
      { x: 69, y: 78, size: 42, flip: true }
    ],
    7: [
      { x: 50, y: 15, size: 38 },
      { x: 31, y: 30, size: 40 },
      { x: 69, y: 30, size: 40 },
      { x: 31, y: 50, size: 40 },
      { x: 69, y: 50, size: 40 },
      { x: 31, y: 72, size: 40, flip: true },
      { x: 69, y: 72, size: 40, flip: true }
    ]
  };

  const initialGame = logic.createInitialState();

  const state = {
    game: initialGame,
    bestScope: loadBestScope(),
    hasStarted: false,
    animating: false,
    dealAnimationQueued: false,
    drag: null,
    displayCounts: {
      deck: initialGame.deck.length,
      captured: initialGame.captured.length
    },
    dealIds: {
      hand: [],
      table: []
    }
  };

  const refs = {
    handZone: document.getElementById("hand-zone"),
    tableZone: document.getElementById("table-zone"),
    moveTargets: document.getElementById("move-targets"),
    feltBoard: document.getElementById("felt-board"),
    deckStack: document.getElementById("deck-stack"),
    capturePile: document.getElementById("capture-pile"),
    startScreen: document.getElementById("start-screen"),
    startGameButton: document.getElementById("start-game-btn"),
    newGameButton: document.getElementById("new-game-btn"),
    resetBestButton: document.getElementById("reset-best-btn"),
    playAgainButton: document.getElementById("play-again-btn"),
    startBestScope: document.getElementById("start-best-scope"),
    tableCount: document.getElementById("table-count"),
    handCount: document.getElementById("hand-count"),
    turnCount: document.getElementById("turn-count"),
    tableLeftCount: document.getElementById("table-left-count"),
    deckLeftCount: document.getElementById("deck-left-count"),
    gameOverBanner: document.getElementById("game-over-banner"),
    gameOverKicker: document.getElementById("game-over-kicker"),
    gameOverTitle: document.getElementById("game-over-title"),
    gameOverDetail: document.getElementById("game-over-detail")
  };

  document.documentElement.style.setProperty("--card-ratio", CLASSIC_RATIO);

  function loadBestScope() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = Number(raw);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    } catch (error) {
      return 0;
    }
  }

  function saveBestScope(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(value));
    } catch (error) {
      return;
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function suitTheme(card) {
    return SUIT_THEME[card.suit];
  }

  function displayRank(card) {
    return DISPLAY_RANK[card.value] || String(card.value);
  }

  function formatCardName(card) {
    return card.rankLabel + " di " + card.suitLabel;
  }

  function formatScopeCount(count) {
    return count + " " + (count === 1 ? "scopa" : "scope");
  }

  function totalCardCount(game) {
    return game.deck.length + game.hand.length + game.table.length + game.captured.length;
  }

  function cardAssetSrc(card) {
    return FACE_ASSET_BASE + "/" + card.suit + "-" + card.value + ".png";
  }

  function handTilt(index, total) {
    if (window.innerWidth < 780 || total <= 1) {
      return "0deg";
    }

    const spread = Math.min(4, total * 1.25);
    const offset = index - (total - 1) / 2;
    return offset * spread + "deg";
  }

  function tableTilt(index) {
    const tilts = ["-0.8deg", "0.9deg", "-0.4deg", "0.55deg", "-0.55deg", "0.35deg"];
    return tilts[index % tilts.length];
  }

  function stackCardStyle(index, total, kind) {
    if (total <= 1) {
      return "--stack-x:0px;--stack-y:0px;--stack-rot:0deg;z-index:1;";
    }

    const progress = index / (total - 1);
    const spreadX = Math.min(9, (total - 1) * 0.24) * (kind === "deck" ? -1 : 1);
    const spreadY = Math.min(14, (total - 1) * 0.38);
    const rotation = (progress - 0.5) * (kind === "deck" ? -2.8 : 2.8);

    return (
      "--stack-x:" +
      (spreadX * progress).toFixed(2) +
      "px;--stack-y:" +
      (-spreadY * progress).toFixed(2) +
      "px;--stack-rot:" +
      rotation.toFixed(2) +
      "deg;z-index:" +
      (index + 1) +
      ";"
    );
  }

  function buildBackMarkup(index, total, kind) {
    return (
      '<span class="card-back stack-card" aria-hidden="true" style="' +
      stackCardStyle(index, total, kind) +
      '"></span>'
    );
  }

  function renderBackStack(element, count, kind) {
    const safeCount = Math.max(0, count);
    element.classList.toggle("is-empty", safeCount === 0);
    element.innerHTML = Array.from({ length: safeCount })
      .map(function (_, index) {
        return buildBackMarkup(index, safeCount, kind);
      })
      .join("");
  }

  function buildSuitDefs() {
    return (
      '<symbol id="pip-hearts" viewBox="0 0 100 100">' +
      '<path d="M50 88C22 64 10 49 10 30C10 16 20 8 33 8C42 8 48 13 50 20C52 13 58 8 67 8C80 8 90 16 90 30C90 49 78 64 50 88Z" />' +
      "</symbol>" +
      '<symbol id="pip-diamonds" viewBox="0 0 100 100">' +
      '<path d="M50 4L88 50L50 96L12 50Z" />' +
      "</symbol>" +
      '<symbol id="pip-clubs" viewBox="0 0 100 100">' +
      '<circle cx="50" cy="28" r="18" />' +
      '<circle cx="31" cy="52" r="18" />' +
      '<circle cx="69" cy="52" r="18" />' +
      '<path d="M44 56H56V86H64V96H36V86H44Z" />' +
      "</symbol>" +
      '<symbol id="pip-spades" viewBox="0 0 100 100">' +
      '<path d="M50 6C58 17 90 33 90 60C90 76 79 88 65 88C57 88 52 84 50 78C48 84 43 88 35 88C21 88 10 76 10 60C10 33 42 17 50 6Z" />' +
      '<path d="M44 72H56V88H65V96H35V88H44Z" />' +
      "</symbol>"
    );
  }

  function suitUse(theme, x, y, size, rotation) {
    const left = x - size / 2;
    const top = y - size / 2;
    const transform = rotation ? ' transform="rotate(' + rotation + " " + x + " " + y + ')"' : "";
    return (
      '<use href="#pip-' +
      theme.css +
      '" x="' +
      left +
      '" y="' +
      top +
      '" width="' +
      size +
      '" height="' +
      size +
      '" fill="' +
      theme.color +
      '"' +
      transform +
      " />"
    );
  }

  function buildSvgCorner(rank, theme, x, y, rotation) {
    return (
      '<g transform="translate(' +
      x +
      " " +
      y +
      ") rotate(" +
      rotation +
      ')">' +
      '<text x="0" y="0" text-anchor="middle" font-size="31" font-weight="700" font-family="Arial, Trebuchet MS, Segoe UI, sans-serif" fill="' +
      theme.color +
      '">' +
      rank +
      "</text>" +
      suitUse(theme, 0, 26, 22, 0) +
      "</g>"
    );
  }

  function buildSvgPips(value, theme) {
    const layout = PIP_LAYOUTS[value] || [];
    return layout
      .map(function (pip) {
        return (
          '<g transform="translate(' +
          (240 * pip.x) / 100 +
          " " +
          (336 * pip.y) / 100 +
          ") " +
          (pip.flip ? "rotate(180)" : "") +
          '">' +
          '<use href="#pip-' +
          theme.css +
          '" x="' +
          (-pip.size / 2) +
          '" y="' +
          (-pip.size / 2) +
          '" width="' +
          pip.size +
          '" height="' +
          pip.size +
          '" fill="' +
          theme.color +
          '" />' +
          "</g>"
        );
      })
      .join("");
  }

  function buildFacePortrait(theme, palette, rank, offsetY, upsideDown) {
    const transform =
      "translate(120 " +
      offsetY +
      ")" +
      (upsideDown ? " rotate(180)" : "");

    return (
      '<g transform="' +
      transform +
      '">' +
      '<rect x="-56" y="-70" width="112" height="140" rx="18" fill="#fffdfa" opacity="0.95" />' +
      '<path d="M-56 26L-26 2L0 20L26 2L56 26L56 70L-56 70Z" fill="' +
      palette.robe +
      '" stroke="' +
      palette.line +
      '" stroke-width="2.4" />' +
      '<path d="M-20 10L0 30L20 10L10 -4L0 0L-10 -4Z" fill="' +
      palette.trim +
      '" stroke="' +
      palette.line +
      '" stroke-width="1.8" />' +
      '<path d="M-52 16L-30 2L-16 20L-44 38Z" fill="' +
      palette.band +
      '" opacity="0.94" />' +
      '<path d="M52 16L30 2L16 20L44 38Z" fill="' +
      palette.band +
      '" opacity="0.94" />' +
      '<circle cx="0" cy="-18" r="24" fill="#f3d6b5" stroke="' +
      palette.line +
      '" stroke-width="2.2" />' +
      '<path d="M-28 -24Q-18 -60 0 -66Q18 -60 28 -24L20 -2Q0 -12 -20 -2Z" fill="' +
      palette.hair +
      '" />' +
      '<path d="M-32 -56L0 -82L32 -56L22 -38L0 -48L-22 -38Z" fill="' +
      palette.trim +
      '" stroke="' +
      palette.line +
      '" stroke-width="2.2" />' +
      '<rect x="-46" y="-50" width="92" height="8" rx="4" fill="' +
      palette.accent +
      '" opacity="0.92" />' +
      '<path d="M-34 -2Q0 18 34 -2L34 14Q0 30 -34 14Z" fill="#ffffff" stroke="' +
      palette.line +
      '" stroke-width="1.6" />' +
      '<circle cx="0" cy="30" r="15" fill="#ffffff" stroke="' +
      palette.line +
      '" stroke-width="1.8" />' +
      suitUse(theme, 0, 30, 18, 0) +
      '<path d="M-18 48L0 40L18 48L14 66L0 60L-14 66Z" fill="' +
      palette.trim +
      '" stroke="' +
      palette.line +
      '" stroke-width="1.8" />' +
      '<text x="0" y="0" text-anchor="middle" font-size="16" font-weight="700" font-family="Arial, Trebuchet MS, Segoe UI, sans-serif" fill="' +
      palette.line +
      '" opacity="0.78">' +
      rank +
      "</text>" +
      "</g>"
    );
  }

  function buildFacePattern(card, rank) {
    const theme = suitTheme(card);
    const palette = FACE_PALETTES[rank];

    return (
      '<rect x="58" y="50" width="124" height="236" rx="18" fill="#fffefa" stroke="#111111" stroke-width="2.3" />' +
      '<rect x="66" y="58" width="108" height="220" rx="14" fill="' +
      theme.light +
      '" stroke="#111111" stroke-opacity="0.12" stroke-width="1.4" />' +
      '<path d="M120 60L166 108L120 158L74 108Z" fill="' +
      palette.accent +
      '" opacity="0.15" />' +
      '<path d="M120 176L166 226L120 276L74 226Z" fill="' +
      palette.accent +
      '" opacity="0.15" />' +
      buildFacePortrait(theme, palette, rank, 114, false) +
      buildFacePortrait(theme, palette, rank, 222, true) +
      '<circle cx="120" cy="168" r="22" fill="#ffffff" stroke="' +
      palette.line +
      '" stroke-width="2" />' +
      suitUse(theme, 120, 168, 28, 0) +
      '<rect x="72" y="153" width="96" height="30" rx="15" fill="#ffffff" fill-opacity="0.9" stroke="#111111" stroke-opacity="0.15" stroke-width="1.2" />' +
      '<text x="120" y="173" text-anchor="middle" font-size="18" font-weight="700" font-family="Arial, Trebuchet MS, Segoe UI, sans-serif" fill="' +
      palette.line +
      '">' +
      rank +
      "</text>"
    );
  }

  function buildCardSvg(card) {
    const rank = displayRank(card);
    const theme = suitTheme(card);
    const centerMarkup =
      card.value <= 7
        ? buildSvgPips(card.value, theme)
        : buildFacePattern(card, rank);

    return (
      '<svg viewBox="0 0 240 336" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' +
      escapeHtml(formatCardName(card)) +
      '">' +
      "<defs>" +
      buildSuitDefs() +
      '<linearGradient id="paper" x1="0" x2="0" y1="0" y2="1">' +
      '<stop offset="0%" stop-color="#ffffff" />' +
      '<stop offset="62%" stop-color="#fdfcf9" />' +
      '<stop offset="100%" stop-color="#f2efe8" />' +
      "</linearGradient>" +
      '<linearGradient id="sheen" x1="0" x2="1" y1="0" y2="1">' +
      '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.78" />' +
      '<stop offset="50%" stop-color="#ffffff" stop-opacity="0" />' +
      '<stop offset="100%" stop-color="#ffffff" stop-opacity="0.14" />' +
      "</linearGradient>" +
      "</defs>" +
      '<rect x="2" y="2" width="236" height="332" rx="19" fill="url(#paper)" stroke="#cbcbc9" stroke-width="3" />' +
      '<rect x="8" y="8" width="224" height="320" rx="15" fill="none" stroke="#ffffff" stroke-opacity="0.88" stroke-width="2" />' +
      '<rect x="14" y="14" width="212" height="308" rx="13" fill="none" stroke="#111111" stroke-opacity="0.10" stroke-width="1.4" />' +
      '<path d="M20 18H220V96Q160 80 20 128Z" fill="url(#sheen)" opacity="0.34" />' +
      buildSvgCorner(rank, theme, 30, 38, 0) +
      buildSvgCorner(rank, theme, 210, 298, 180) +
      centerMarkup +
      "</svg>"
    );
  }

  function buildCardMarkup(card, options) {
    const classes = ["play-card", options.zone === "hand" ? "hand-card" : "table-card"];

    if (options.highlighted) {
      classes.push("is-highlighted");
    }

    if (options.armed) {
      classes.push("is-armed");
    }

    if (options.hiddenOrigin) {
      classes.push("is-hidden-origin");
    }

    if (options.pendingDeal) {
      classes.push("is-pending-deal");
    }

    return (
      '<div class="' +
      classes.join(" ") +
      '" data-' +
      options.zone +
      '-id="' +
      card.id +
      '" style="--card-tilt:' +
      options.tilt +
      ';" aria-label="' +
      escapeHtml(formatCardName(card)) +
      '">' +
      '<span class="card-face">' +
      '<img src="' +
      cardAssetSrc(card) +
      '" alt="' +
      escapeHtml(formatCardName(card)) +
      '" draggable="false">' +
      "</span>" +
      "</div>"
    );
  }

  function renderHud() {
    refs.tableCount.textContent = state.displayCounts.captured;
    refs.handCount.textContent = state.game.hand.length;
    refs.turnCount.textContent = state.game.turnCount;
    refs.tableLeftCount.textContent = state.game.table.length;
    refs.deckLeftCount.textContent = state.displayCounts.deck;
    refs.startBestScope.textContent = formatScopeCount(state.bestScope);
  }

  function renderDeckStack() {
    refs.deckLeftCount.textContent = state.displayCounts.deck;
    refs.tableCount.textContent = state.displayCounts.captured;
    renderBackStack(refs.deckStack, state.displayCounts.deck, "deck");
    renderBackStack(refs.capturePile, state.displayCounts.captured, "capture");
  }

  function highlightedTableIds() {
    if (!state.drag || !state.drag.activeTarget) {
      return [];
    }

    return state.drag.activeTarget.selectedIds.slice();
  }

  function renderTable() {
    const highlighted = highlightedTableIds();
    const discardOnly =
      state.drag &&
      state.drag.targets.length === 1 &&
      state.drag.targets[0].selectedIds.length === 0;
    const pendingTableIds = new Set(state.dealIds.table);

    refs.tableZone.classList.toggle("is-discard-zone", Boolean(discardOnly));
    refs.tableZone.innerHTML =
      state.game.table.length === 0
        ? '<div class="empty-state">Tavolo vuoto. La prossima presa completa vale una nuova scopa.</div>'
        : state.game.table
            .map(function (card, index) {
              return buildCardMarkup(card, {
                zone: "table",
                tilt: tableTilt(index),
                highlighted: highlighted.includes(card.id),
                armed: false,
                hiddenOrigin: false,
                pendingDeal: pendingTableIds.has(card.id)
              });
            })
            .join("");
  }

  function renderHand() {
    const armedId = state.drag ? state.drag.handCardId : null;
    const pendingHandIds = new Set(state.dealIds.hand);

    refs.handZone.innerHTML = state.game.hand
      .map(function (card, index) {
        return buildCardMarkup(card, {
          zone: "hand",
          tilt: handTilt(index, state.game.hand.length),
          highlighted: false,
          armed: armedId === card.id,
          hiddenOrigin: armedId === card.id,
          pendingDeal: pendingHandIds.has(card.id)
        });
      })
      .join("");
  }

  function renderMoveTargets() {
    refs.moveTargets.innerHTML = "";
  }

  function renderStartScreen() {
    refs.startScreen.classList.toggle("visible", !state.hasStarted);
  }

  function renderGameOver() {
    const visible = state.game.gameOver;
    refs.gameOverBanner.classList.toggle("hidden", !visible);

    if (!visible) {
      return;
    }

    const hasWon = state.game.table.length === 0;
    const scopaLabel = formatScopeCount(state.game.scopeCount);

    refs.gameOverKicker.textContent = hasWon ? "Vittoria" : "Partita finita";
    refs.gameOverTitle.textContent = hasWon ? "Tavolo pulito" : "Tavolo non chiuso";
    refs.gameOverDetail.textContent = hasWon
      ? "Hai chiuso la partita con il tavolo vuoto, " +
        scopaLabel +
        " e " +
        state.game.captured.length +
        " carte prese."
      : "Sono rimaste " +
        state.game.table.length +
        " carte sul tavolo. Totale: " +
        scopaLabel +
        " e " +
        state.game.captured.length +
        " carte prese.";
  }

  function render() {
    renderHud();
    renderDeckStack();
    renderTable();
    renderHand();
    renderMoveTargets();
    renderStartScreen();
    renderGameOver();
    scheduleDealAnimations();
  }

  function hasPendingDeals() {
    return state.dealIds.hand.length > 0 || state.dealIds.table.length > 0;
  }

  function scheduleDealAnimations() {
    if (!hasPendingDeals() || state.dealAnimationQueued) {
      return;
    }

    state.dealAnimationQueued = true;
    window.requestAnimationFrame(function () {
      playDealAnimations();
    });
  }

  function collectDealEntries() {
    const entries = [];
    const pendingTableIds = new Set(state.dealIds.table);
    const pendingHandIds = new Set(state.dealIds.hand);

    state.game.table.forEach(function (card) {
      if (!pendingTableIds.has(card.id)) {
        return;
      }

      const element = refs.tableZone.querySelector('[data-table-id="' + card.id + '"]');
      if (element) {
        entries.push({ element, zone: "table" });
      }
    });

    state.game.hand.forEach(function (card) {
      if (!pendingHandIds.has(card.id)) {
        return;
      }

      const element = refs.handZone.querySelector('[data-hand-id="' + card.id + '"]');
      if (element) {
        entries.push({ element, zone: "hand" });
      }
    });

    return entries;
  }

  function deckOriginRect() {
    const topCard = refs.deckStack.querySelector(".card-back:last-child");
    return (topCard || refs.deckStack).getBoundingClientRect();
  }

  function wait(ms) {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, ms);
    });
  }

  async function playDealAnimations() {
    const entries = collectDealEntries();

    if (entries.length === 0) {
      state.displayCounts.deck = state.game.deck.length;
      state.displayCounts.captured = state.game.captured.length;
      renderDeckStack();
      state.dealIds = { hand: [], table: [] };
      state.dealAnimationQueued = false;
      state.animating = false;
      return;
    }

    const originRect = deckOriginRect();
    const promises = entries.map(function (entry, index) {
      const rect = entry.element.getBoundingClientRect();
      const clone = entry.element.cloneNode(true);
      const tilt =
        window.getComputedStyle(entry.element).getPropertyValue("--card-tilt").trim() || "0deg";
      const startLeft = originRect.left + originRect.width * 0.5 - rect.width * 0.5 + index * 1.5;
      const startTop = originRect.top + originRect.height * 0.18 - rect.height * 0.5 - index * 0.8;

      clone.classList.remove("is-pending-deal");
      clone.classList.add("deal-shot");
      clone.style.left = startLeft + "px";
      clone.style.top = startTop + "px";
      clone.style.width = rect.width + "px";
      clone.style.height = rect.height + "px";
      clone.style.margin = "0";
      clone.style.transform = "scale(0.78) rotate(-10deg)";
      clone.style.opacity = "0.2";
      document.body.appendChild(clone);

      return animateNode(
        clone,
        [
          {
            left: startLeft + "px",
            top: startTop + "px",
            transform: "scale(0.78) rotate(-10deg)",
            opacity: 0.22
          },
          {
            left: rect.left + "px",
            top: rect.top + "px",
            transform: "scale(1) rotate(" + tilt + ")",
            opacity: 1
          }
        ],
        {
          duration: entry.zone === "table" ? 420 : 460,
          delay: index * 78,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "forwards"
        }
      )
        .then(function () {
          entry.element.classList.remove("is-pending-deal");
          return animateNode(
            entry.element,
            [
              { transform: "translateY(-4px) rotate(" + tilt + ") scale(0.985)" },
              { transform: "translateY(0px) rotate(" + tilt + ") scale(1)" }
            ],
            {
              duration: 140,
              easing: "ease-out",
              fill: "both"
            }
          );
        })
        .then(function () {
          state.displayCounts.deck = Math.max(state.game.deck.length, state.displayCounts.deck - 1);
          renderDeckStack();
        })
        .finally(function () {
          clone.remove();
        });
    });

    await Promise.all(promises);
    await wait(40);
    state.displayCounts.deck = state.game.deck.length;
    state.dealIds = { hand: [], table: [] };
    state.dealAnimationQueued = false;
    state.animating = false;
    renderDeckStack();
  }

  function computeDealIds(previousGame, nextGame) {
    const prevHandIds = new Set(
      previousGame.hand.map(function (card) {
        return card.id;
      })
    );
    const prevTableIds = new Set(
      previousGame.table.map(function (card) {
        return card.id;
      })
    );

    return {
      hand: nextGame.hand
        .filter(function (card) {
          return !prevHandIds.has(card.id);
        })
        .map(function (card) {
          return card.id;
        }),
      table: nextGame.table
        .filter(function (card) {
          return !prevTableIds.has(card.id) && !prevHandIds.has(card.id);
        })
        .map(function (card) {
          return card.id;
        })
    };
  }

  function targetCentroid(selectedIds) {
    if (!selectedIds || selectedIds.length === 0) {
      const tableRect = refs.tableZone.getBoundingClientRect();
      return {
        x: tableRect.left + tableRect.width * 0.5,
        y: tableRect.top + tableRect.height * 0.48
      };
    }

    const rects = selectedIds
      .map(function (id) {
        return refs.tableZone.querySelector('[data-table-id="' + id + '"]');
      })
      .filter(Boolean)
      .map(function (element) {
        return element.getBoundingClientRect();
      });

    if (rects.length === 0) {
      return targetCentroid([]);
    }

    const center = rects.reduce(
      function (accumulator, rect) {
        accumulator.x += rect.left + rect.width / 2;
        accumulator.y += rect.top + rect.height / 2;
        return accumulator;
      },
      { x: 0, y: 0 }
    );

    return {
      x: center.x / rects.length,
      y: center.y / rects.length
    };
  }

  function createTargetsForCard(handCardId) {
    const handCard = state.game.hand.find(function (card) {
      return card.id === handCardId;
    });

    if (!handCard) {
      return [];
    }

    const moves = logic.getValidMovesForCard(handCard, state.game.table);
    if (moves.length === 0) {
      const centroid = targetCentroid([]);
      return [
        {
          id: "discard",
          selectedIds: [],
          clientX: centroid.x,
          clientY: centroid.y
        }
      ];
    }

    return moves.map(function (move, index) {
      const centroid = targetCentroid(move.selectedIds);
      return {
        id: "move-" + index,
        selectedIds: move.selectedIds.slice(),
        handCardId: move.handCardId,
        clientX: centroid.x,
        clientY: centroid.y
      };
    });
  }

  function pickTarget(targets, clientX, clientY) {
    let best = null;
    let bestDistance = Infinity;
    const activationRadius = window.innerWidth < 760 ? 136 : 168;

    targets.forEach(function (target) {
      const dx = clientX - target.clientX;
      const dy = clientY - target.clientY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < activationRadius && distance < bestDistance) {
        best = target;
        bestDistance = distance;
      }
    });

    return best;
  }

  function createGhostFromElement(element) {
    const rect = element.getBoundingClientRect();
    const ghost = element.cloneNode(true);
    ghost.classList.add("drag-ghost");
    ghost.style.left = rect.left + "px";
    ghost.style.top = rect.top + "px";
    ghost.style.width = rect.width + "px";
    ghost.style.height = rect.height + "px";
    ghost.style.margin = "0";
    ghost.style.transform = "translate(0px, 0px) rotate(0deg)";
    document.body.appendChild(ghost);
    return { ghost, rect };
  }

  function animateNode(node, keyframes, options) {
    const animation = node.animate(keyframes, options);
    return animation.finished.catch(function () {
      return undefined;
    });
  }

  function createShotClone(element) {
    const rect = element.getBoundingClientRect();
    const clone = element.cloneNode(true);
    clone.classList.add("floating-shot");
    clone.style.left = rect.left + "px";
    clone.style.top = rect.top + "px";
    clone.style.width = rect.width + "px";
    clone.style.height = rect.height + "px";
    clone.style.margin = "0";
    document.body.appendChild(clone);
    return { clone, rect };
  }

  function updateBestScopeIfNeeded() {
    if (state.game.scopeCount > state.bestScope) {
      state.bestScope = state.game.scopeCount;
      saveBestScope(state.bestScope);
    }
  }

  function clearTransientShots() {
    document.querySelectorAll(".deal-shot, .floating-shot, .drag-ghost").forEach(function (node) {
      node.remove();
    });
  }

  function startNewGame() {
    clearTransientShots();
    state.game = logic.createInitialState();
    state.hasStarted = true;
    state.animating = true;
    state.dealAnimationQueued = false;
    state.drag = null;
    state.displayCounts = {
      deck: totalCardCount(state.game),
      captured: 0
    };
    state.dealIds = {
      hand: state.game.hand.map(function (card) {
        return card.id;
      }),
      table: state.game.table.map(function (card) {
        return card.id;
      })
    };
    render();
  }

  function resetBestScope() {
    state.bestScope = 0;
    saveBestScope(0);
    render();
  }

  function moveGhost(clientX, clientY) {
    if (!state.drag) {
      return;
    }

    state.drag.ghost.style.left = clientX - state.drag.pointerOffsetX + "px";
    state.drag.ghost.style.top = clientY - state.drag.pointerOffsetY + "px";
  }

  function refreshDragState(clientX, clientY) {
    if (!state.drag) {
      return;
    }

    const nextTarget = pickTarget(state.drag.targets, clientX, clientY);
    const previousId = state.drag.activeTarget ? state.drag.activeTarget.id : null;
    const nextId = nextTarget ? nextTarget.id : null;

    state.drag.activeTarget = nextTarget;

    if (previousId !== nextId) {
      renderTable();
    }
  }

  async function animateGhostTo(ghost, fromLeft, fromTop, toLeft, toTop, scale, duration) {
    await animateNode(
      ghost,
      [
        { left: fromLeft + "px", top: fromTop + "px", transform: "scale(1)", opacity: 1 },
        {
          left: toLeft + "px",
          top: toTop + "px",
          transform: "scale(" + scale + ")",
          opacity: 1
        }
      ],
      {
        duration: duration,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "forwards"
      }
    );

    ghost.style.left = toLeft + "px";
    ghost.style.top = toTop + "px";
  }

  async function animateReturnToHand() {
    const drag = state.drag;
    if (!drag) {
      return;
    }

    const fromLeft = parseFloat(drag.ghost.style.left);
    const fromTop = parseFloat(drag.ghost.style.top);

    await animateGhostTo(
      drag.ghost,
      fromLeft,
      fromTop,
      drag.originRect.left,
      drag.originRect.top,
      1,
      180
    );
  }

  async function animateCaptureToPile(selectedIds) {
    const pileRect = refs.capturePile.getBoundingClientRect();
    const shots = selectedIds
      .map(function (id) {
        return refs.tableZone.querySelector('[data-table-id="' + id + '"]');
      })
      .filter(Boolean)
      .map(function (element) {
        return createShotClone(element);
      });

    const promises = shots.map(function (shot, index) {
      return animateNode(
        shot.clone,
        [
          {
            left: shot.rect.left + "px",
            top: shot.rect.top + "px",
            transform: "scale(1)",
            opacity: 1
          },
          {
            left: pileRect.left + index * 2 + "px",
            top: pileRect.top - index * 2 + "px",
            transform: "scale(0.35) rotate(-8deg)",
            opacity: 0.92
          }
        ],
        {
          duration: 300,
          delay: 18 + index * 24,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards"
        }
      )
        .then(function () {
          state.displayCounts.captured += 1;
          renderDeckStack();
        })
        .finally(function () {
          shot.clone.remove();
        });
    });

    await Promise.all(promises);
  }

  async function commitDraggedMove(target) {
    const drag = state.drag;
    if (!drag) {
      return;
    }

    const result = logic.applyMove(state.game, {
      handCardId: drag.handCardId,
      selectedTableIds: target.selectedIds
    });

    if (!result.ok) {
      await animateReturnToHand();
      drag.ghost.remove();
      state.drag = null;
      state.animating = false;
      render();
      return;
    }

    const currentLeft = parseFloat(drag.ghost.style.left);
    const currentTop = parseFloat(drag.ghost.style.top);
    const settleLeft = target.clientX - drag.originRect.width / 2;
    const settleTop = target.clientY - drag.originRect.height / 2;

    await animateGhostTo(drag.ghost, currentLeft, currentTop, settleLeft, settleTop, 0.98, 120);

    if (target.selectedIds.length > 0) {
      const pileRect = refs.capturePile.getBoundingClientRect();
      const handFlight = animateNode(
        drag.ghost,
        [
          {
            left: settleLeft + "px",
            top: settleTop + "px",
            transform: "scale(0.96)",
            opacity: 1
          },
          {
            left: pileRect.left + "px",
            top: pileRect.top + "px",
            transform: "scale(0.35) rotate(-10deg)",
            opacity: 0.92
          }
        ],
        {
          duration: 300,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards"
        }
      ).then(function () {
        state.displayCounts.captured += 1;
        renderDeckStack();
      });

      await Promise.all([handFlight, animateCaptureToPile(target.selectedIds)]);
    } else {
      await animateGhostTo(drag.ghost, settleLeft, settleTop, settleLeft, settleTop, 0.98, 80);
    }

    drag.ghost.remove();
    const previousGame = state.game;
    state.game = result.state;
    state.dealIds = computeDealIds(previousGame, state.game);
    updateBestScopeIfNeeded();
    if (target.selectedIds.length === 0) {
      state.displayCounts.captured = state.game.captured.length;
    }
    state.drag = null;
    state.animating = hasPendingDeals();
    render();
  }

  function beginDrag(event, cardElement, handCardId) {
    if (state.animating || !state.hasStarted || state.game.gameOver) {
      return;
    }

    event.preventDefault();
    const dragGhost = createGhostFromElement(cardElement);
    state.drag = {
      handCardId: handCardId,
      pointerId: event.pointerId,
      ghost: dragGhost.ghost,
      originRect: dragGhost.rect,
      pointerOffsetX: event.clientX - dragGhost.rect.left,
      pointerOffsetY: event.clientY - dragGhost.rect.top,
      targets: createTargetsForCard(handCardId),
      activeTarget: null
    };
    moveGhost(event.clientX, event.clientY);
    refreshDragState(event.clientX, event.clientY);
    render();
  }

  async function finishDrag(clientX, clientY) {
    if (!state.drag) {
      return;
    }

    state.animating = true;
    refreshDragState(clientX, clientY);
    let target = state.drag.activeTarget;

    if (!target) {
      const onlyDiscard =
        state.drag.targets.length === 1 && state.drag.targets[0].selectedIds.length === 0;
      if (onlyDiscard) {
        const tableRect = refs.tableZone.getBoundingClientRect();
        const insideTable =
          clientX >= tableRect.left &&
          clientX <= tableRect.right &&
          clientY >= tableRect.top &&
          clientY <= tableRect.bottom;

        if (insideTable) {
          target = state.drag.targets[0];
        }
      }
    }

    if (target) {
      await commitDraggedMove(target);
      return;
    }

    await animateReturnToHand();
    state.drag.ghost.remove();
    state.drag = null;
    state.animating = false;
    render();
  }

  window.addEventListener("pointermove", function (event) {
    if (!state.drag || state.animating) {
      return;
    }

    moveGhost(event.clientX, event.clientY);
    refreshDragState(event.clientX, event.clientY);
  });

  window.addEventListener("pointerup", function (event) {
    if (!state.drag || state.animating) {
      return;
    }

    finishDrag(event.clientX, event.clientY);
  });

  window.addEventListener("pointercancel", function () {
    if (!state.drag || state.animating) {
      return;
    }

    finishDrag(state.drag.originRect.left, state.drag.originRect.top);
  });

  refs.handZone.addEventListener("pointerdown", function (event) {
    const cardElement = event.target.closest("[data-hand-id]");
    if (!cardElement) {
      return;
    }

    beginDrag(event, cardElement, cardElement.getAttribute("data-hand-id"));
  });

  refs.startGameButton.addEventListener("click", startNewGame);
  refs.newGameButton.addEventListener("click", startNewGame);
  refs.resetBestButton.addEventListener("click", resetBestScope);
  refs.playAgainButton.addEventListener("click", startNewGame);

  render();
})();
