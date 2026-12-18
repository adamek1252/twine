/* TWINE – drobný skript bez frameworku: přehrávač spotu a formulář žádosti. */
(function () {
  "use strict";

  /* ---------- Přehrávač spotu ---------- */
  var player = document.querySelector("[data-player]");
  var video = document.getElementById("spot-video");
  var fallback = document.querySelector("[data-fallback]");

  function formatTime(s) {
    if (!isFinite(s) || s < 0) s = 0;
    var m = Math.floor(s / 60);
    var sec = Math.floor(s % 60);
    return m + ":" + (sec < 10 ? "0" : "") + sec;
  }

  if (player && video) {
    var overlay = player.querySelector("[data-play-overlay]");
    var controls = player.querySelector("[data-controls]");
    var toggle = player.querySelector("[data-toggle]");
    var toggleIco = toggle.querySelector(".ico");
    var progress = player.querySelector("[data-progress]");
    var timeEl = player.querySelector("[data-time]");
    var muteBtn = player.querySelector("[data-mute]");
    var fsBtn = player.querySelector("[data-fullscreen]");
    var source = video.querySelector("source");
    var src = source ? source.getAttribute("src") : "";
    var failed = false;

    // Když spot nejde přehrát, ukáže se poster a záběry příběhu místo rozbitého přehrávače.
    function showFallback() {
      if (failed) return;
      failed = true;
      try { video.pause(); } catch (e) {}
      video.removeAttribute("src");
      if (source) source.remove();
      player.hidden = true;
      fallback.hidden = false;
    }

    if (!video.canPlayType || !video.canPlayType("video/mp4")) {
      showFallback();
    } else if (/^https?:$/.test(location.protocol) && src) {
      // Ověří jen existenci souboru (HEAD), video se nestahuje – preload="none" platí dál.
      fetch(src, { method: "HEAD" }).then(function (r) {
        if (!r.ok) showFallback();
      }).catch(function () { /* síť nedostupná: rozhodne až pokus o přehrání */ });
    }

    if (source) source.addEventListener("error", showFallback);
    video.addEventListener("error", showFallback);

    function setPlayingUi(playing) {
      toggle.setAttribute("aria-label", playing ? "Pozastavit" : "Přehrát");
      toggleIco.className = "ico " + (playing ? "ico-pause" : "ico-play");
    }

    function start() {
      var p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(function (err) {
          if (err && err.name === "NotAllowedError") return;
          showFallback();
        });
      }
    }

    overlay.addEventListener("click", start);
    video.addEventListener("click", function () {
      if (video.paused) video.play(); else video.pause();
    });
    toggle.addEventListener("click", function () {
      if (video.paused) video.play(); else video.pause();
    });

    video.addEventListener("play", function () {
      var hadFocus = document.activeElement === overlay;
      overlay.hidden = true;
      controls.hidden = false;
      setPlayingUi(true);
      if (hadFocus) toggle.focus();
    });
    video.addEventListener("pause", function () { setPlayingUi(false); });
    video.addEventListener("ended", function () {
      setPlayingUi(false);
      controls.hidden = true;
      overlay.hidden = false;
      overlay.setAttribute("aria-label", "Přehrát spot znovu");
      video.currentTime = 0;
      overlay.focus();
    });

    function updateProgress() {
      var d = video.duration || 0;
      var t = video.currentTime || 0;
      progress.value = d ? (t / d) * 100 : 0;
      progress.setAttribute("aria-valuetext", formatTime(t) + " z " + formatTime(d));
      timeEl.textContent = formatTime(t);
    }
    video.addEventListener("timeupdate", updateProgress);
    video.addEventListener("loadedmetadata", updateProgress);
    progress.addEventListener("input", function () {
      if (video.duration) video.currentTime = (progress.value / 100) * video.duration;
    });

    muteBtn.setAttribute("aria-label", "Ztlumit zvuk");
    muteBtn.addEventListener("click", function () {
      video.muted = !video.muted;
      muteBtn.setAttribute("aria-pressed", String(video.muted));
    });

    var canFs = player.requestFullscreen || player.webkitRequestFullscreen || video.webkitEnterFullscreen;
    if (!canFs) {
      fsBtn.hidden = true;
    } else {
      fsBtn.addEventListener("click", function () {
        var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
        var r;
        if (fsEl) {
          r = (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        } else if (player.requestFullscreen) {
          r = player.requestFullscreen();
        } else if (player.webkitRequestFullscreen) {
          player.webkitRequestFullscreen();
        } else {
          video.webkitEnterFullscreen(); // iOS Safari
        }
        if (r && typeof r.catch === "function") r.catch(function () {}); // prohlížeč celou obrazovku odmítl
      });
    }
  }

  /* ---------- Formulář žádosti ---------- */
  var form = document.getElementById("rezervace-form");
  if (!form) return;

  var endpoint = (form.getAttribute("data-endpoint") || "").trim();
  var isDemo = endpoint === "";
  var submitBtn = form.querySelector("[data-submit]");
  var statusEl = form.querySelector("[data-status]");
  var banner = form.querySelector("[data-demo-banner]");
  var submitLabel = submitBtn.textContent;

  submitBtn.disabled = false;
  if (!isDemo) banner.hidden = true; // upozornění na demo jen bez napojené služby

  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setError(input, show) {
    var err = form.querySelector('[data-error-for="' + input.id + '"]');
    if (show) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
    if (err) err.hidden = !show;
  }

  function validate() {
    var name = form.elements.jmeno;
    var email = form.elements.email;
    var nameBad = name.value.trim() === "";
    var emailBad = !emailRe.test(email.value.trim());
    setError(name, nameBad);
    setError(email, emailBad);
    if (nameBad) { name.focus(); return false; }
    if (emailBad) { email.focus(); return false; }
    return true;
  }

  ["jmeno", "email"].forEach(function (n) {
    form.elements[n].addEventListener("input", function (e) {
      if (e.target.getAttribute("aria-invalid") === "true") {
        var ok = n === "email" ? emailRe.test(e.target.value.trim()) : e.target.value.trim() !== "";
        if (ok) setError(e.target, false);
      }
    });
  });

  function showStatus(kind, lines) {
    statusEl.className = "status status-" + kind;
    statusEl.innerHTML = "";
    lines.forEach(function (t) {
      var p = document.createElement("p");
      p.textContent = t;
      statusEl.appendChild(p);
    });
    statusEl.hidden = false;
    statusEl.focus();
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    statusEl.hidden = true;
    if (!validate()) return;

    // Past na roboty: vyplněné skryté pole = nic neodesílat.
    if (form.elements._gotcha && form.elements._gotcha.value) return;

    if (isDemo) {
      // Demo režim: žádná data se nikam neposílají ani neukládají.
      showStatus("info", [
        "Formulář je vyplněný správně. Zadané údaje se ale neuložily ani neodeslaly.",
        "Jde o demonstrační verzi: žádost nikdo neobdrží a nikdo se vám neozve."
      ]);
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Odesílám…";

    var ctrl = "AbortController" in window ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;

    fetch(endpoint, {
      method: "POST",
      body: new FormData(form),
      headers: { "Accept": "application/json" },
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      // Potvrzení až po skutečném přijetí žádosti službou (odpověď 2xx).
      form.reset();
      showStatus("ok", [
        "Děkujeme, vaši žádost jsme přijali.",
        "Ozveme se vám a společně domluvíme termín."
      ]);
    }).catch(function () {
      showStatus("error", [
        "Žádost se nepodařilo odeslat.",
        "Zkuste to prosím za chvíli znovu."
      ]);
    }).then(function () {
      if (timer) clearTimeout(timer);
      submitBtn.disabled = false;
      submitBtn.textContent = submitLabel;
    });
  });
})();
