(function () {
  "use strict";

  var TOTAL = 10;
  var ALTS = [
    "第1頁：生命與環境　健康的生活方式",
    "第2頁：操場突發小狀況",
    "第3頁：急救知識課堂",
    "第4頁：今天我會學到什麼",
    "第5頁：活動一　急救用品大配對",
    "第6頁：活動二　情景大挑戰",
    "第7頁：活動三　急救包大搜查",
    "第8頁：點算清單與小組匯報",
    "第9頁：課堂總結",
    "第10頁：放學前小任務"
  ];

  var image = document.getElementById("slide-image");
  var indicator = document.getElementById("page-indicator");
  var prevBtn = document.getElementById("prev-btn");
  var nextBtn = document.getElementById("next-btn");
  var overlayPages = document.querySelectorAll(".overlays [data-page]");
  var videos = document.querySelectorAll("video");

  var current = 1;
  var ready = [];

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function pageSrc(n) {
    return "assets/pages/page-" + pad(n) + ".png";
  }

  function clamp(n) {
    n = Number(n) || 1;
    if (n < 1) return 1;
    if (n > TOTAL) return TOTAL;
    return n;
  }

  function parseHash() {
    var h = (location.hash || "").replace(/^#/, "");
    var m = h.match(/^(?:p=)?(\d+)$/);
    return m ? clamp(m[1]) : 1;
  }

  function setHash(n) {
    var next = "#" + n;
    if (location.hash !== next) {
      history.replaceState(null, "", next);
    }
  }

  function preload(n) {
    if (n < 1 || n > TOTAL || ready[n]) return;
    var img = new Image();
    img.src = pageSrc(n);
    ready[n] = img;
  }

  function pauseVideos() {
    videos.forEach(function (v) {
      v.pause();
      var slot = v.closest(".video-slot");
      var btn = slot && slot.querySelector(".play-btn");
      if (btn) btn.hidden = false;
    });
  }

  function showOverlays(n) {
    overlayPages.forEach(function (el) {
      if (Number(el.getAttribute("data-page")) === n) {
        el.classList.add("is-on");
      } else {
        el.classList.remove("is-on");
      }
    });
  }

  function go(n, fromHash) {
    n = clamp(n);
    if (n !== current) pauseVideos();
    current = n;
    image.src = pageSrc(n);
    image.alt = ALTS[n - 1];
    indicator.textContent = n + " / " + TOTAL;
    prevBtn.disabled = n <= 1;
    nextBtn.disabled = n >= TOTAL;
    showOverlays(n);
    if (!fromHash) setHash(n);
    preload(n - 1);
    preload(n + 1);
  }

  prevBtn.addEventListener("click", function () { go(current - 1); });
  nextBtn.addEventListener("click", function () { go(current + 1); });

  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "ArrowRight" || e.key === "PageDown") {
      e.preventDefault();
      go(current + 1);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      go(current - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      go(1);
    } else if (e.key === "End") {
      e.preventDefault();
      go(TOTAL);
    }
  });

  window.addEventListener("hashchange", function () {
    go(parseHash(), true);
  });

  videos.forEach(function (video) {
    var slot = video.closest(".video-slot");
    var btn = slot && slot.querySelector(".play-btn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var play = video.play();
      if (play && play.catch) play.catch(function () {});
    });
    video.addEventListener("click", function () {
      if (video.hasAttribute("controls")) return;
      if (video.paused) {
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        video.pause();
      }
    });
    video.addEventListener("play", function () { btn.hidden = true; });
    video.addEventListener("pause", function () {
      if (video.ended) return;
      btn.hidden = false;
    });
    video.addEventListener("ended", function () { btn.hidden = false; });
  });

  var touchStartX = 0;
  var touchStartY = 0;
  var touchOnControl = false;

  document.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) return;
    var t = e.touches[0];
    touchStartX = t.clientX;
    touchStartY = t.clientY;
    var el = e.target;
    touchOnControl = !!(el.closest && (el.closest("video") || el.closest(".hotspot") || el.closest(".play-btn") || el.closest(".chrome")));
  }, { passive: true });

  document.addEventListener("touchend", function (e) {
    if (touchOnControl || e.changedTouches.length !== 1) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - touchStartX;
    var dy = t.clientY - touchStartY;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (dx < 0) go(current + 1);
    else go(current - 1);
  }, { passive: true });

  preload(1);
  preload(2);
  go(parseHash(), true);
})();
