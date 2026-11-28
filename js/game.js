/* 急救小先鋒：遊戲①配對用途，遊戲②按情景選用品。用品名稱依教案。 */

const STRINGS = {
  safety: "本課只學習處理輕微受傷或不適；情況嚴重，立刻告訴老師，必要時打999。",
  correct: "選對了！記住：先告訴老師，不要自行處理同學的傷口。",
  tip: "酒精用來清潔器具，不是直接倒在傷口。處理傷口前要先戴膠手套。",
  prompt: "這個情況，應該選哪些用品？（可選一件或兩件）",
};

const ITEMS = [
  { id: "gloves", name: "膠手套", use: "保護雙手，避免直接碰到傷口", image: "assets/items/item-gloves.png" },
  { id: "mask", name: "口罩", use: "遮住口鼻", image: "assets/items/item-mask.png" },
  { id: "gauze", name: "消毒敷料／紗布", use: "覆蓋或保護傷口", image: "assets/items/item-gauze.png" },
  { id: "elastic", name: "彈性繃帶", use: "包紮或承托扭傷的部位", image: "assets/items/item-elastic.png" },
  { id: "triangular", name: "三角繃帶", use: "承托手臂或固定包紮", image: "assets/items/item-triangular.png" },
  { id: "plaster", name: "膠布", use: "覆蓋小傷口", image: "assets/items/item-plaster.png" },
  { id: "swab", name: "棉棒", use: "清潔細小的地方", image: "assets/items/item-swab.png" },
  { id: "scissors", name: "圓頭安全剪刀", use: "剪開紗布或繃帶", image: "assets/items/item-scissors.png" },
  { id: "coldpack", name: "冷敷墊", use: "減輕腫痛", image: "assets/items/item-coldpack.png" },
  { id: "thermometer", name: "電子體温計", use: "量體溫", image: "assets/items/item-thermometer.png" },
  { id: "saline", name: "密封生理鹽水或蒸餾水", use: "清潔傷處", image: "assets/items/item-saline.png" },
  { id: "emergency-card", name: "緊急求助資料卡", use: "記下求救電話", image: "assets/items/item-emergency-card.png" },
];

const ITEM_BY_ID = Object.fromEntries(ITEMS.map((item) => [item.id, item]));

const BASIC_IDS = ["gloves", "mask", "gauze", "plaster", "swab", "thermometer"];

const INTROS = {
  scrape: {
    video: "assets/video/intro-scrape.mp4",
    poster: "assets/scenes/scene-scrape.png",
    label: "天天在操場擦傷了膝蓋",
    caption: "天天在操場擦傷了膝蓋。",
    button: "天天：擦傷膝蓋",
  },
  sprain: {
    video: "assets/video/intro-sprain.mp4",
    poster: "assets/scenes/scene-sprain.png",
    label: "樂樂在操場扭到腳踝",
    caption: "樂樂在操場扭到腳踝。",
    button: "樂樂：扭到腳踝",
  },
};

const QUESTIONS = [
  {
    id: "scrape",
    stem: "擦傷",
    blurb: "天天在操場擦傷了膝蓋。",
    label: "天天在操場擦傷了膝蓋",
    video: "assets/video/intro-scrape.mp4",
    poster: "assets/scenes/scene-scrape.png",
    correct: ["gauze", "saline"],
    options: ["gauze", "saline", "coldpack", "thermometer"],
  },
  {
    id: "sprain",
    stem: "輕微扭傷",
    blurb: "樂樂在操場扭到腳踝。",
    label: "樂樂在操場扭到腳踝",
    video: "assets/video/intro-sprain.mp4",
    poster: "assets/scenes/scene-sprain.png",
    correct: ["coldpack", "elastic"],
    options: ["coldpack", "elastic", "plaster", "thermometer"],
  },
  {
    id: "temperature",
    stem: "量體溫",
    blurb: "樂樂在課室感到不適。",
    label: "樂樂在課室感到不適",
    video: "assets/video/scene-temperature.mp4",
    poster: "assets/scenes/scene-temperature.png",
    correct: ["thermometer"],
    options: ["thermometer", "triangular", "plaster", "scissors"],
  },
  {
    id: "cover",
    stem: "小傷口要覆蓋",
    blurb: "天天在課室，手指有一個小小的傷口。",
    label: "天天在課室，手指有一個小小的傷口",
    video: "assets/video/scene-cover-wound.mp4",
    poster: "assets/scenes/scene-cover-wound.png",
    correct: ["plaster"],
    options: ["plaster", "coldpack", "emergency-card", "elastic"],
  },
];

const LEVEL_KEY = "firstaid-game1-level";

const state = {
  screen: "home",
  level: "all",
  intro: "scrape",
  narration: false,
  pool: [],
  itemOrder: [],
  useOrder: [],
  matched: new Set(),
  selectedItem: null,
  selectedUse: null,
  qIndex: 0,
  phase: "watch",
  optionOrder: [],
  picked: new Set(),
};

const drag = {
  pointerId: null,
  itemId: null,
  startX: 0,
  startY: 0,
  active: false,
  ghost: null,
};

let suppressClick = false;

function assertData() {
  const ids = new Set(ITEMS.map((item) => item.id));
  if (BASIC_IDS.length !== 6) throw new Error("basic set");
  BASIC_IDS.forEach((id) => {
    if (!ids.has(id)) throw new Error(id);
  });
  QUESTIONS.forEach((question) => {
    if (question.options.length !== 4) throw new Error(question.id);
    question.correct.forEach((id) => {
      if (!question.options.includes(id)) throw new Error(question.id);
    });
    question.options.forEach((id) => {
      if (!ids.has(id)) throw new Error(id);
    });
  });
}

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function shuffle(list) {
  const copy = list.slice();
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    const current = copy[index];
    copy[index] = copy[swap];
    copy[swap] = current;
  }
  return copy;
}

function sameSet(left, right) {
  if (left.length !== right.length) return false;
  const values = new Set(right);
  return left.every((id) => values.has(id));
}

function loadLevel() {
  try {
    const value = localStorage.getItem(LEVEL_KEY);
    if (value === "basic" || value === "all") return value;
  } catch (err) {
    /* private mode */
  }
  return "all";
}

function saveLevel(level) {
  try {
    localStorage.setItem(LEVEL_KEY, level);
  } catch (err) {
    /* ignore */
  }
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function announce(text) {
  const feedback = document.getElementById("feedback");
  if (feedback) feedback.textContent = text;
  const live = document.getElementById("live");
  if (!live) return;
  live.textContent = "";
  window.setTimeout(() => {
    live.textContent = text;
  }, 20);
}

function speak(text) {
  if (!state.narration || !text || !window.speechSynthesis) return;
  try {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "zh-HK";
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find((item) => /zh-HK/i.test(item.lang))
      || voices.find((item) => /zh-Hant|zh_TW|zh-TW/i.test(item.lang));
    if (voice) utter.voice = voice;
    utter.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  } catch (err) {
    /* speech is optional */
  }
}

function clipHTML(src, poster, label, stem) {
  const stemAttr = stem ? ' data-stem="1"' : "";
  return `
    <div class="clip"${stemAttr}>
      <div class="video-frame">
        <img src="${esc(poster)}" alt="" width="1280" height="720" draggable="false">
        <video src="${esc(src)}" poster="${esc(poster)}" playsinline preload="metadata" aria-label="${esc(label)}"></video>
      </div>
      <button type="button" class="video-play">播放短片</button>
    </div>`;
}

function itemButton(item, extraClass) {
  return `
    <button type="button" class="${extraClass}" data-item="${esc(item.id)}" data-say="${esc(item.name)}" aria-pressed="false">
      <span class="item-photo"><img src="${esc(item.image)}" alt="" width="1024" height="1024" draggable="false"></span>
      <span class="item-name">${esc(item.name)}</span>
      <span class="badge">已配對</span>
    </button>`;
}

function topbar() {
  const back = state.screen === "home"
    ? ""
    : '<button type="button" class="chip" data-nav="home">返回首頁</button>';
  return `
    <header class="topbar">
      <div class="brand">
        <span class="logo" aria-hidden="true"></span>
        <div>
          <p class="eyebrow">小六科學</p>
          <h1>急救小先鋒</h1>
        </div>
      </div>
      <div class="top-actions">
        <button type="button" class="chip" id="narration" aria-pressed="${state.narration ? "true" : "false"}">朗讀</button>
        ${back}
      </div>
    </header>`;
}

function homeHTML() {
  const intro = INTROS[state.intro];
  return `
    <div class="wrap" data-screen="home">
      ${topbar()}
      <p class="safety">${esc(STRINGS.safety)}</p>
      <div class="home-grid">
        <div>
          <div id="home-clip">
            ${clipHTML(intro.video, intro.poster, intro.label, false)}
          </div>
          <div class="seg" role="group" aria-label="選擇開場短片">
            ${Object.entries(INTROS).map(([key, item]) => `
              <button type="button" data-intro="${esc(key)}" aria-pressed="${state.intro === key ? "true" : "false"}">${esc(item.button)}</button>
            `).join("")}
          </div>
          <p class="caption" id="home-caption">${esc(intro.caption)}</p>
        </div>
        <div class="big-actions">
          <button type="button" class="btn-xl btn-match" data-nav="match">遊戲① 配對用品與用途</button>
          <button type="button" class="btn-xl btn-scenario" data-nav="scenario">遊戲② 按情景選用品</button>
        </div>
      </div>
      <fieldset class="teacher">
        <legend>教師設定</legend>
        <span>遊戲①範圍</span>
        <label><input type="radio" name="level" value="basic"${state.level === "basic" ? " checked" : ""}>基本</label>
        <label><input type="radio" name="level" value="all"${state.level === "all" ? " checked" : ""}>全部</label>
      </fieldset>
    </div>`;
}

function matchHTML() {
  const levelLabel = state.level === "basic" ? "基本" : "全部";
  const items = state.itemOrder.map((id) => itemButton(ITEM_BY_ID[id], "item-card")).join("");
  const uses = state.useOrder.map((id) => {
    const item = ITEM_BY_ID[id];
    return `
      <button type="button" class="use-card" data-use="${esc(item.id)}" data-say="${esc(item.use)}" aria-pressed="false">
        <span class="use-text">${esc(item.use)}</span>
        <span class="badge">已配對</span>
      </button>`;
  }).join("");
  return `
    <div class="wrap" data-screen="match">
      ${topbar()}
      <p class="kicker">遊戲①</p>
      <h2>配對用品與用途</h2>
      <p class="lede">點選一件用品，再點選用途。也可以把用品拖到用途上。</p>
      <div class="toolbar">
        <p class="progress" id="progress">已配對 0／${state.pool.length}</p>
        <span>範圍：${esc(levelLabel)} · ${state.pool.length} 件</span>
        <button type="button" class="btn-small" id="restart-match">重新開始</button>
        <button type="button" class="btn-small" id="toggle-showcase" aria-expanded="false" aria-controls="showcase">看看用品短片</button>
      </div>
      <div class="panel" id="showcase" hidden>
        ${clipHTML("assets/video/items-showcase.mp4", "assets/scenes/scene-items-showcase.png", "急救用品", false)}
      </div>
      <section class="tip-card" id="done-tip" hidden>
        <h3>全部配對好了！</h3>
        <p>${esc(STRINGS.tip)}</p>
        <div class="row-actions">
          <button type="button" class="btn-small" id="restart-match-2">再配對一次</button>
          <button type="button" class="btn-small btn-go" data-nav="scenario">去遊戲②</button>
        </div>
      </section>
      <p id="feedback" class="feedback"></p>
      <div id="pick-bar" class="pick-bar" hidden></div>
      <div class="match-layout">
        <div class="item-grid">${items}</div>
        <div class="use-list">${uses}</div>
      </div>
    </div>`;
}

function scenarioHTML() {
  if (state.phase === "finished") {
    return `
      <div class="wrap" data-screen="scenario" data-phase="finished">
        ${topbar()}
        <p class="kicker">遊戲②</p>
        <h2>四個情景都完成了</h2>
        <img class="full-picture" src="assets/scenes/scene-items-showcase.png" alt="打開的急救箱和各樣用品" width="1280" height="720">
        <div class="correct-banner"><p>${esc(STRINGS.correct)}</p></div>
        <div class="row-actions">
          <button type="button" class="btn-small btn-go" data-nav="scenario">再玩一次</button>
          <button type="button" class="btn-small" data-nav="home">返回首頁</button>
        </div>
      </div>`;
  }

  const question = QUESTIONS[state.qIndex];
  const isLast = state.qIndex === QUESTIONS.length - 1;
  const options = state.optionOrder.map((id) => {
    const item = ITEM_BY_ID[id];
    return `
      <button type="button" class="option-card" data-option="${esc(item.id)}" data-say="${esc(item.name)}" aria-pressed="false">
        <span class="item-photo"><img src="${esc(item.image)}" alt="" width="1024" height="1024" draggable="false"></span>
        <span class="item-name">${esc(item.name)}</span>
        <span class="badge">已選</span>
      </button>`;
  }).join("");

  return `
    <div class="wrap" data-screen="scenario" data-phase="${esc(state.phase)}" data-question="${esc(question.id)}">
      ${topbar()}
      <p class="kicker">遊戲② · 第 ${state.qIndex + 1}／${QUESTIONS.length} 題</p>
      <h2>${esc(question.stem)}</h2>
      <p class="lede">${esc(question.blurb)}</p>
      ${clipHTML(question.video, question.poster, question.label, true)}
      <p id="watch-hint" class="watch-hint">先看短片，看看發生了甚麼事。</p>
      <button type="button" class="btn-small" id="watch-done">看完短片，開始選擇</button>
      <section id="choices" hidden>
        <p class="prompt">${esc(STRINGS.prompt)}</p>
        <div class="option-grid">${options}</div>
        <p id="feedback" class="feedback"></p>
        <div class="confirm-bar" id="confirm-bar">
          <span id="pick-count">已選 0 件</span>
          <button type="button" id="confirm" disabled>確定</button>
        </div>
        <div id="correct-banner" class="correct-banner" hidden>
          <p>${esc(STRINGS.correct)}</p>
          <div class="row-actions">
            <button type="button" class="btn-small btn-go" id="next-q">${isLast ? "完成" : "下一題"}</button>
          </div>
        </div>
      </section>
    </div>`;
}

function render() {
  const titles = {
    home: "急救小先鋒",
    match: "急救小先鋒：配對用品與用途",
    scenario: "急救小先鋒：按情景選用品",
  };
  document.title = titles[state.screen];
  const app = document.getElementById("app");
  if (state.screen === "home") app.innerHTML = homeHTML();
  else if (state.screen === "match") app.innerHTML = matchHTML();
  else app.innerHTML = scenarioHTML();
  bindClips(app);
  window.scrollTo(0, 0);
}

function bindClips(root) {
  root.querySelectorAll(".clip").forEach((clip) => {
    const video = clip.querySelector("video");
    const button = clip.querySelector(".video-play");
    const frame = clip.querySelector(".video-frame");
    const setLabel = () => {
      if (!video.paused && !video.ended) button.textContent = "暫停";
      else if (video.ended) button.textContent = "再看一次";
      else button.textContent = "播放短片";
    };
    video.addEventListener("play", () => {
      frame.classList.add("is-playing");
      setLabel();
    });
    video.addEventListener("pause", setLabel);
    video.addEventListener("ended", () => {
      setLabel();
      if (clip.dataset.stem === "1" && state.screen === "scenario" && state.phase === "watch") {
        revealChoices();
      }
    });
    video.addEventListener("error", () => {
      frame.classList.remove("is-playing");
      button.textContent = "短片播不到";
      if (clip.dataset.stem === "1" && state.screen === "scenario" && state.phase === "watch") {
        revealChoices();
      }
    });
  });
}

function toggleClip(button) {
  const clip = button.closest(".clip");
  const video = clip.querySelector("video");
  const frame = clip.querySelector(".video-frame");
  if (button.textContent === "短片播不到") return;
  if (video.ended) video.currentTime = 0;
  if (video.paused) {
    frame.classList.add("is-playing");
    video.play().catch(() => {
      frame.classList.remove("is-playing");
      button.textContent = "短片播不到";
      if (clip.dataset.stem === "1" && state.phase === "watch") revealChoices();
    });
  } else {
    video.pause();
  }
}

function activeItems() {
  if (state.level === "basic") return BASIC_IDS.map((id) => ITEM_BY_ID[id]);
  return ITEMS.slice();
}

function setupMatch() {
  state.pool = activeItems();
  const ids = state.pool.map((item) => item.id);
  state.itemOrder = shuffle(ids);
  state.useOrder = shuffle(ids);
  let guard = 0;
  while (ids.length > 1 && state.useOrder.every((id, index) => id === state.itemOrder[index]) && guard < 6) {
    state.useOrder = shuffle(ids);
    guard += 1;
  }
  state.matched = new Set();
  state.selectedItem = null;
  state.selectedUse = null;
}

function startScenario() {
  state.screen = "scenario";
  state.qIndex = 0;
  state.phase = "watch";
  state.picked = new Set();
  state.optionOrder = shuffle(QUESTIONS[0].options);
  render();
}

function go(screen) {
  window.speechSynthesis?.cancel();
  clearDrag();
  if (screen === "home") {
    state.screen = "home";
    render();
    return;
  }
  if (screen === "match") {
    state.screen = "match";
    setupMatch();
    render();
    return;
  }
  startScenario();
}

function paintSelection() {
  document.querySelectorAll(".item-card").forEach((card) => {
    const on = card.dataset.item === state.selectedItem;
    card.classList.toggle("is-selected", on);
    card.setAttribute("aria-pressed", String(on));
  });
  document.querySelectorAll(".use-card").forEach((card) => {
    const on = card.dataset.use === state.selectedUse;
    card.classList.toggle("is-selected", on);
    card.setAttribute("aria-pressed", String(on));
  });
  const bar = document.getElementById("pick-bar");
  if (!bar) return;
  if (state.selectedItem) {
    bar.hidden = false;
    bar.textContent = `已選：${ITEM_BY_ID[state.selectedItem].name}。再點選用途。`;
  } else if (state.selectedUse) {
    bar.hidden = false;
    bar.textContent = "已選一個用途。再點選用品。";
  } else {
    bar.hidden = true;
    bar.textContent = "";
  }
}

function updateProgress() {
  const progress = document.getElementById("progress");
  if (progress) progress.textContent = `已配對 ${state.matched.size}／${state.pool.length}`;
}

function resolvePair(itemId, useId) {
  state.selectedItem = null;
  state.selectedUse = null;
  const itemCard = document.querySelector(`.item-card[data-item="${CSS.escape(itemId)}"]`);
  const useCard = document.querySelector(`.use-card[data-use="${CSS.escape(useId)}"]`);
  if (!itemCard || !useCard || itemCard.disabled || useCard.disabled) {
    paintSelection();
    return;
  }
  if (itemId !== useId) {
    itemCard.classList.remove("shake");
    useCard.classList.remove("shake");
    window.requestAnimationFrame(() => {
      itemCard.classList.add("shake");
      useCard.classList.add("shake");
    });
    announce("再試一次。");
    paintSelection();
    return;
  }
  state.matched.add(itemId);
  itemCard.disabled = true;
  useCard.disabled = true;
  itemCard.classList.add("is-matched");
  useCard.classList.add("is-matched");
  itemCard.setAttribute("aria-pressed", "false");
  useCard.setAttribute("aria-pressed", "false");
  const mini = document.createElement("img");
  mini.className = "mini";
  mini.alt = "";
  mini.width = 48;
  mini.height = 48;
  mini.draggable = false;
  mini.src = ITEM_BY_ID[itemId].image;
  useCard.prepend(mini);
  updateProgress();
  paintSelection();
  if (state.matched.size === state.pool.length) {
    const tip = document.getElementById("done-tip");
    tip.hidden = false;
    const feedback = document.getElementById("feedback");
    if (feedback) feedback.textContent = "";
    const live = document.getElementById("live");
    if (live) {
      live.textContent = "";
      window.setTimeout(() => {
        live.textContent = STRINGS.tip;
      }, 20);
    }
    tip.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    return;
  }
  announce("配對了。");
}

function onItemCard(card) {
  if (card.disabled || state.screen !== "match") return;
  const id = card.dataset.item;
  if (state.selectedUse) {
    const useId = state.selectedUse;
    resolvePair(id, useId);
    return;
  }
  state.selectedItem = state.selectedItem === id ? null : id;
  paintSelection();
  if (state.selectedItem) speak(card.dataset.say);
}

function onUseCard(card) {
  if (card.disabled || state.screen !== "match") return;
  const id = card.dataset.use;
  if (state.selectedItem) {
    resolvePair(state.selectedItem, id);
    return;
  }
  state.selectedUse = state.selectedUse === id ? null : id;
  paintSelection();
  if (state.selectedUse) speak(card.dataset.say);
}

function revealChoices() {
  if (state.phase !== "watch") return;
  state.phase = "choose";
  const choices = document.getElementById("choices");
  const hint = document.getElementById("watch-hint");
  const watchDone = document.getElementById("watch-done");
  if (hint) hint.hidden = true;
  if (watchDone) watchDone.hidden = true;
  if (choices) {
    choices.hidden = false;
    choices.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }
  const wrap = document.querySelector(".wrap");
  if (wrap) wrap.dataset.phase = "choose";
  announce("可以選擇用品了。");
}

function toggleOption(card) {
  if (state.phase !== "choose") return;
  const id = card.dataset.option;
  if (state.picked.has(id)) {
    state.picked.delete(id);
  } else if (state.picked.size >= 2) {
    announce("最多選兩件。");
    return;
  } else {
    state.picked.add(id);
  }
  card.classList.toggle("is-selected", state.picked.has(id));
  card.setAttribute("aria-pressed", String(state.picked.has(id)));
  const confirm = document.getElementById("confirm");
  if (confirm) confirm.disabled = state.picked.size === 0;
  const count = document.getElementById("pick-count");
  if (count) count.textContent = `已選 ${state.picked.size} 件`;
  announce("");
  speak(card.dataset.say);
}

function confirmChoices() {
  if (state.phase !== "choose") return;
  const question = QUESTIONS[state.qIndex];
  const chosen = [...state.picked];
  if (chosen.length < 1) {
    announce("請先選一件或兩件用品。");
    return;
  }
  if (!sameSet(chosen, question.correct)) {
    const grid = document.querySelector(".option-grid");
    if (grid) {
      grid.classList.remove("shake");
      window.requestAnimationFrame(() => grid.classList.add("shake"));
    }
    announce("還未選對，再試一次。");
    return;
  }
  state.phase = "correct";
  document.querySelectorAll(".option-card").forEach((card) => {
    card.disabled = true;
  });
  const bar = document.getElementById("confirm-bar");
  if (bar) bar.hidden = true;
  const banner = document.getElementById("correct-banner");
  if (banner) {
    banner.hidden = false;
    banner.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }
  const wrap = document.querySelector(".wrap");
  if (wrap) wrap.dataset.phase = "correct";
  const feedback = document.getElementById("feedback");
  if (feedback) feedback.textContent = "";
  const live = document.getElementById("live");
  if (live) {
    live.textContent = "";
    window.setTimeout(() => {
      live.textContent = STRINGS.correct;
    }, 20);
  }
}

function nextQuestion() {
  if (state.qIndex >= QUESTIONS.length - 1) {
    state.phase = "finished";
    render();
    return;
  }
  state.qIndex += 1;
  state.phase = "watch";
  state.picked = new Set();
  state.optionOrder = shuffle(QUESTIONS[state.qIndex].options);
  render();
}

function clearDrag() {
  if (drag.ghost) drag.ghost.remove();
  drag.pointerId = null;
  drag.itemId = null;
  drag.active = false;
  drag.ghost = null;
  document.body.classList.remove("is-dragging");
  document.querySelectorAll(".is-drop").forEach((node) => node.classList.remove("is-drop"));
}

function onPointerDown(event) {
  if (event.pointerType === "touch") return;
  const card = event.target.closest(".item-card");
  if (!card || card.disabled || state.screen !== "match") return;
  drag.pointerId = event.pointerId;
  drag.itemId = card.dataset.item;
  drag.startX = event.clientX;
  drag.startY = event.clientY;
  drag.active = false;
  drag.card = card;
}

function onPointerMove(event) {
  if (drag.pointerId !== event.pointerId) return;
  const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
  if (!drag.active && distance >= 8) {
    drag.active = true;
    document.body.classList.add("is-dragging");
    drag.card.setPointerCapture(event.pointerId);
    const ghost = drag.card.cloneNode(true);
    ghost.classList.add("drag-ghost");
    ghost.removeAttribute("id");
    ghost.setAttribute("aria-hidden", "true");
    ghost.style.width = `${drag.card.offsetWidth}px`;
    ghost.style.left = `${event.clientX}px`;
    ghost.style.top = `${event.clientY}px`;
    document.body.appendChild(ghost);
    drag.ghost = ghost;
  }
  if (!drag.active || !drag.ghost) return;
  drag.ghost.style.left = `${event.clientX}px`;
  drag.ghost.style.top = `${event.clientY}px`;
  document.querySelectorAll(".is-drop").forEach((node) => node.classList.remove("is-drop"));
  const under = document.elementFromPoint(event.clientX, event.clientY);
  const target = under && under.closest(".use-card:not(:disabled)");
  if (target) target.classList.add("is-drop");
}

function onPointerUp(event) {
  if (drag.pointerId !== event.pointerId) return;
  const wasDrag = drag.active;
  const itemId = drag.itemId;
  const under = document.elementFromPoint(event.clientX, event.clientY);
  clearDrag();
  if (!wasDrag) return;
  suppressClick = true;
  window.setTimeout(() => {
    suppressClick = false;
  }, 400);
  const target = under && under.closest(".use-card:not(:disabled)");
  if (target) resolvePair(itemId, target.dataset.use);
}

function onClick(event) {
  if (suppressClick) {
    suppressClick = false;
    return;
  }
  const narration = event.target.closest("#narration");
  if (narration) {
    state.narration = !state.narration;
    narration.setAttribute("aria-pressed", String(state.narration));
    if (!state.narration) window.speechSynthesis?.cancel();
    return;
  }
  const nav = event.target.closest("[data-nav]");
  if (nav) {
    go(nav.dataset.nav);
    return;
  }
  const intro = event.target.closest("[data-intro]");
  if (intro) {
    applyIntro(intro.dataset.intro);
    return;
  }
  const play = event.target.closest(".video-play");
  if (play) {
    toggleClip(play);
    return;
  }
  const showcase = event.target.closest("#toggle-showcase");
  if (showcase) {
    const panel = document.getElementById("showcase");
    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    showcase.setAttribute("aria-expanded", String(willOpen));
    if (!willOpen) {
      const video = panel.querySelector("video");
      if (video) video.pause();
    }
    return;
  }
  if (event.target.closest("#restart-match, #restart-match-2")) {
    setupMatch();
    render();
    return;
  }
  const itemCard = event.target.closest(".item-card");
  if (itemCard) {
    onItemCard(itemCard);
    return;
  }
  const useCard = event.target.closest(".use-card");
  if (useCard) {
    onUseCard(useCard);
    return;
  }
  if (event.target.closest("#watch-done")) {
    revealChoices();
    return;
  }
  const option = event.target.closest(".option-card");
  if (option) {
    toggleOption(option);
    return;
  }
  if (event.target.closest("#confirm")) {
    confirmChoices();
    return;
  }
  if (event.target.closest("#next-q")) {
    nextQuestion();
    return;
  }
  if (event.target.closest(".safety")) speak(STRINGS.safety);
  const bannerText = event.target.closest("#correct-banner p, .tip-card p");
  if (bannerText) speak(bannerText.textContent);
}

function applyIntro(which) {
  if (!INTROS[which]) return;
  state.intro = which;
  const intro = INTROS[which];
  const clip = document.querySelector("#home-clip .clip");
  if (!clip) return;
  const video = clip.querySelector("video");
  const image = clip.querySelector("img");
  const frame = clip.querySelector(".video-frame");
  video.pause();
  frame.classList.remove("is-playing");
  image.src = intro.poster;
  video.src = intro.video;
  video.poster = intro.poster;
  video.setAttribute("aria-label", intro.label);
  video.load();
  const button = clip.querySelector(".video-play");
  button.textContent = "播放短片";
  document.querySelectorAll("[data-intro]").forEach((node) => {
    node.setAttribute("aria-pressed", String(node.dataset.intro === which));
  });
  const caption = document.getElementById("home-caption");
  if (caption) caption.textContent = intro.caption;
}

function onLevelChange(event) {
  if (event.target.name !== "level") return;
  state.level = event.target.value === "basic" ? "basic" : "all";
  saveLevel(state.level);
}

assertData();
state.level = loadLevel();

document.getElementById("app").addEventListener("click", onClick);
document.addEventListener("change", onLevelChange);
document.addEventListener("pointerdown", onPointerDown);
document.addEventListener("pointermove", onPointerMove);
document.addEventListener("pointerup", onPointerUp);
document.addEventListener("pointercancel", (event) => {
  if (drag.pointerId === event.pointerId) {
    clearDrag();
    suppressClick = true;
  }
});

render();
