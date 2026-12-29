/* ==========================================================================
   SUNLESS INTRO FILM ENGINE v1.3 — "Sola, Luna & Stella"
   Vintage 35mm Celluloid Propaganda / Archive Opening Sequence for /start
   - Pure black-and-white diagonal jagged analog interference intro
   - Italicized bedtime-story narration by the mother
   - Upright dialogue for the two children & mother's final answer
   - Closing 35mm Public Morale Propaganda title card
   - Small corner SOUND ON/OFF toggle (no film reset on toggle)
   - Smart seamless loop for short 6-7s projector clips: loops the clean
     middle whir during playback, then releases the loop at the end so the
     clip's natural projector shut-off click plays once and stops cleanly
     (or fades out smoothly if no tail exists).
   ========================================================================== */
(function () {
  var currentScriptSrc = (document.currentScript && document.currentScript.src) || "";
  var scriptBase = currentScriptSrc ? currentScriptSrc.replace(/[^/]*$/, "") : "";
  var root = document.getElementById("sunless-intro-root");
  if (!root) return;

  var cfg = window.SUNLESS_INTRO || {};
  var defaultSlides = [
    { text: "Mother of Everything gave birth to three children:\nSola, Luna, and Stella.", dur: 4300, italic: true },
    { text: "Sola, for the Sun.", dur: 2550, italic: true },
    { text: "Luna, for the Moon.", dur: 2550, italic: true },
    { text: "And Stella, for the Stars.", dur: 2750, italic: true },
    { text: "The Sun told the days.\nThe Moon told the months.\nThe Stars told the years.", dur: 4700, italic: true },
    { text: "Together, they guided all living creatures.", dur: 3450, italic: true },
    { text: "One day, they were struck\nby the Void of Nothingness.", dur: 3900, italic: true, dark: true },
    { text: "Mother of Everything sacrificed herself\nto save her beloved children.", dur: 4100, italic: true },
    { text: "Yet Sola sank deep into the ocean.\nThe world was left with no light, no warmth,\nstripped of day and night.", dur: 5300, italic: true, dark: true },
    { text: "Luna dived into the depths in search of Sola,\nand never came back.", dur: 4350, italic: true },
    { text: "Stella shattered into thousands of pieces,\ncasting a dim light across the dark,\nforever searching for their siblings.", dur: 5200, italic: true },
    { text: "Long story short,\nthat is how we were left with no sun, and no moon.", dur: 4450, italic: true },
    { text: "\u201cIs it real, Mom?\nWas there really a time when everything was so bright\nwe could see things from far away?\u201d", dur: 5400 },
    { text: "\u201cSilly, it\u2019s just a fairytale.\u201d", dur: 3300 },
    { text: "\u201cNo,\u201d Mom said.", dur: 2450 },
    { text: "\u201cIt\u2019s not a fairytale.\nIt\u2019s history.\u201d", dur: 4400, emphasis: true },
    {
      text: "THE SUN IS NOT GONE.\nIT IS ONLY WAITING BELOW.\n\n\u2014 PUBLIC MORALE ARCHIVE // REEL 04 \u2014",
      dur: 6000,
      hold: true,
      dark: true,
      propaganda: true
    }
  ];

  var slides = Array.isArray(cfg.slides) && cfg.slides.length ? cfg.slides : defaultSlides;
  var audioUrl = cfg.audioUrl || (scriptBase ? (scriptBase + "filmreel.mp3") : "");
  var fallbackAudioUrl = (!cfg.audioUrl && scriptBase)
    ? (scriptBase + "audio/filmreel.mp3")
    : (audioUrl && audioUrl.indexOf("/audio/") === -1 && /filmreel\.mp3$/i.test(audioUrl)
        ? audioUrl.replace(/filmreel\.mp3$/i, "audio/filmreel.mp3")
        : "");
  var cfgLoopStart = typeof cfg.audioLoopStart === "number" ? Math.max(0, cfg.audioLoopStart) : 0.18;
  var cfgLoopEnd = typeof cfg.audioLoopEnd === "number" ? cfg.audioLoopEnd : null;
  var targetVol = typeof cfg.volume === "number" ? Math.max(0.05, Math.min(1, cfg.volume)) : 0.34;
  var uid = "sfilm-" + Math.random().toString(36).slice(2, 8);

  var styleEl = document.createElement("style");
  styleEl.textContent = [
    "#" + uid + " { position:relative; width:100%; max-width:560px; margin:10px auto; aspect-ratio:16/9; background:#090807; border:1px solid #26221e; border-radius:8px; overflow:hidden; box-shadow:0 16px 40px rgba(0,0,0,0.88); user-select:none; cursor:pointer; }",
    "#" + uid + " canvas.sf-canvas { position:absolute; inset:0; width:100%; height:100%; display:block; }",
    "#" + uid + " .sf-text-layer { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; padding:8% 15%; text-align:center; pointer-events:none; z-index:4; }",
    "#" + uid + " .sf-line { font-family:'Georgia','Times New Roman',serif; color:#1d1915; font-size:clamp(13px, 3vw, 19px); line-height:1.6; letter-spacing:0.03em; white-space:pre-line; opacity:0; transition:opacity 0.65s ease, transform 0.65s ease; transform:translateY(2px); text-shadow:0 0 1px rgba(29,25,21,0.38); }",
    "#" + uid + " .sf-line.show { opacity:0.92; transform:translateY(0); }",
    "#" + uid + " .sf-line.is-italic { font-style:italic; }",
    "#" + uid + " .sf-line.is-emph { font-weight:700; font-size:clamp(15px, 3.4vw, 22px); letter-spacing:0.05em; color:#120f0c; }",
    "#" + uid + " .sf-line.on-dark { color:#d8ceb8; text-shadow:0 1px 12px rgba(0,0,0,0.9); }",
    "#" + uid + " .sf-line.is-prop { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:clamp(11px, 2.3vw, 14px); letter-spacing:0.15em; line-height:1.85; color:#d4cbb8; border-top:1px solid rgba(212,203,184,0.32); border-bottom:1px solid rgba(212,203,184,0.32); padding:14px 12px; }",
    "#" + uid + " .sf-sound-btn { position:absolute; top:10px; right:12.5%; z-index:8; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:9px; letter-spacing:0.14em; text-transform:uppercase; padding:3px 7px; border-radius:3px; background:rgba(15,12,10,0.42); color:rgba(240,232,216,0.82); border:1px solid rgba(240,232,216,0.26); cursor:pointer; transition:background 0.2s ease, color 0.2s ease, border-color 0.2s ease; }",
    "#" + uid + " .sf-sound-btn:hover { background:rgba(15,12,10,0.72); color:#fff; border-color:rgba(240,232,216,0.52); }",
    "#" + uid + " .sf-sound-btn.on { background:rgba(28,23,18,0.75); color:#f3e5c3; border-color:rgba(243,229,195,0.55); }",
    "#" + uid + " .sf-meta { position:absolute; bottom:7px; right:14%; z-index:6; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:9px; letter-spacing:0.14em; color:rgba(40,34,27,0.52); pointer-events:none; text-transform:uppercase; }",
    "#" + uid + " .sf-meta.on-dark { color:rgba(216,206,184,0.45); }",
    "#" + uid + " .sf-replay { position:absolute; bottom:10px; left:50%; transform:translateX(-50%); z-index:7; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:9.5px; letter-spacing:0.16em; color:rgba(216,206,184,0.55); opacity:0; transition:opacity 0.6s ease; pointer-events:none; text-transform:uppercase; }",
    "#" + uid + " .sf-replay.visible { opacity:1; }"
  ].join("\n");

  root.innerHTML = "";
  root.appendChild(styleEl);

  var soundBtnHtml = audioUrl
    ? '<span class="sf-sound-btn" role="button" tabindex="0" title="Bật / Tắt tiếng máy chiếu">SOUND: OFF</span>'
    : "";

  var wrap = document.createElement("div");
  wrap.id = uid;
  wrap.title = "Chạm để phát lại thước phim";
  wrap.innerHTML =
    '<canvas class="sf-canvas"></canvas>' +
    soundBtnHtml +
    '<div class="sf-text-layer"><div class="sf-line"></div></div>' +
    '<div class="sf-meta">REEL 04 // CIVIC ARCHIVE</div>' +
    '<div class="sf-replay">[ TAP TO REPLAY ]</div>';
  root.appendChild(wrap);

  var canvas = wrap.querySelector("canvas.sf-canvas");
  var ctx = canvas.getContext("2d");
  var lineEl = wrap.querySelector(".sf-line");
  var metaEl = wrap.querySelector(".sf-meta");
  var replayEl = wrap.querySelector(".sf-replay");
  var soundBtn = wrap.querySelector(".sf-sound-btn");

  // =========================================================================
  // SMART PROJECTOR AUDIO CONTROLLER (Web Audio Seamless Loop + HTML5 Fallback)
  // =========================================================================
  var audioState = {
    enabled: false,
    playing: false,
    ending: false,
    mode: "none", // "webaudio" | "html5"
    actx: null,
    buffer: null,
    source: null,
    gain: null,
    htmlAudio: null,
    loopStart: cfgLoopStart,
    loopEnd: null,
    hasTailClick: false,
    loading: false
  };

  function computeLoopWindow(dur) {
    var ls = Math.min(cfgLoopStart, Math.max(0, dur - 1.5));
    var le;
    if (cfgLoopEnd !== null && cfgLoopEnd > ls + 0.5 && cfgLoopEnd <= dur) {
      le = cfgLoopEnd;
    } else if (dur <= 12) {
      // Short 6-7s clip with trailing shut-off click: loop clean body only
      le = Math.max(ls + 1.2, dur - 1.45);
    } else {
      le = Math.max(ls + 1.2, dur - 0.15);
    }
    audioState.loopStart = ls;
    audioState.loopEnd = le;
    audioState.hasTailClick = (dur - le) >= 0.45;
  }

  function updateSoundLabel() {
    if (!soundBtn) return;
    if (audioState.enabled) {
      soundBtn.textContent = "SOUND: ON";
      soundBtn.classList.add("on");
    } else {
      soundBtn.textContent = "SOUND: OFF";
      soundBtn.classList.remove("on");
    }
  }

  function stopAudioImmediate() {
    audioState.playing = false;
    audioState.ending = false;
    if (audioState.source) {
      try { audioState.source.onended = null; audioState.source.stop(); } catch (e) {}
      audioState.source = null;
    }
    if (audioState.htmlAudio) {
      try { audioState.htmlAudio.pause(); } catch (e) {}
    }
  }

  function startWebAudioLoop() {
    if (!audioState.actx || !audioState.buffer) return;
    stopAudioImmediate();
    if (audioState.actx.state === "suspended") {
      audioState.actx.resume().catch(function () {});
    }
    var src = audioState.actx.createBufferSource();
    src.buffer = audioState.buffer;
    src.loop = true;
    src.loopStart = audioState.loopStart;
    src.loopEnd = audioState.loopEnd;

    var gain = audioState.actx.createGain();
    var nowT = audioState.actx.currentTime;
    gain.gain.setValueAtTime(0.001, nowT);
    gain.gain.linearRampToValueAtTime(targetVol, nowT + 0.35);

    src.connect(gain);
    gain.connect(audioState.actx.destination);
    src.start(0, audioState.loopStart);

    src.onended = function () {
      if (audioState.source === src) {
        audioState.playing = false;
        audioState.source = null;
      }
    };

    audioState.source = src;
    audioState.gain = gain;
    audioState.playing = true;
    audioState.ending = false;
  }

  function startHtmlAudioLoop() {
    if (!audioState.htmlAudio) {
      var a = new Audio(audioUrl);
      a.preload = "auto";
      a.volume = targetVol;
      a.addEventListener("loadedmetadata", function () {
        if (a.duration && isFinite(a.duration)) {
          computeLoopWindow(a.duration);
        }
      });
      a.addEventListener("error", function () {
        if (fallbackAudioUrl && a.src !== fallbackAudioUrl) {
          audioUrl = fallbackAudioUrl;
          a.src = fallbackAudioUrl;
          if (audioState.enabled && !finished) {
            a.play().then(function () {
              audioState.playing = true;
              audioState.ending = false;
            }).catch(function () {});
          }
        }
      });
      a.addEventListener("ended", function () {
        audioState.playing = false;
      });
      audioState.htmlAudio = a;
    }
    var el = audioState.htmlAudio;
    el.loop = false;
    el.volume = targetVol;
    if (el.duration && isFinite(el.duration)) {
      computeLoopWindow(el.duration);
    }
    try { el.currentTime = audioState.loopStart; } catch (e) {}
    el.play().then(function () {
      audioState.playing = true;
      audioState.ending = false;
    }).catch(function () {});
  }

  function startAudioIfAllowed() {
    if (!audioUrl || !audioState.enabled || finished) return;
    if (audioState.mode === "webaudio" && audioState.buffer) {
      startWebAudioLoop();
      return;
    }
    if (audioState.mode === "html5") {
      startHtmlAudioLoop();
      return;
    }
    if (audioState.loading) return;
    audioState.loading = true;

    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC && typeof fetch === "function") {
      try {
        if (!audioState.actx) audioState.actx = new AC();
        if (audioState.actx.state === "suspended") {
          audioState.actx.resume().catch(function () {});
        }
        function fetchWithFallback(primary, backup) {
          return fetch(primary).then(function (r) {
            if (r.ok) return r.arrayBuffer();
            if (backup && backup !== primary) {
              audioUrl = backup;
              return fetch(backup).then(function (r2) {
                if (!r2.ok) throw new Error("HTTP " + r2.status);
                return r2.arrayBuffer();
              });
            }
            throw new Error("HTTP " + r.status);
          });
        }
        fetchWithFallback(audioUrl, fallbackAudioUrl)
          .then(function (ab) {
            return audioState.actx.decodeAudioData(ab);
          })
          .then(function (buf) {
            audioState.buffer = buf;
            audioState.mode = "webaudio";
            audioState.loading = false;
            computeLoopWindow(buf.duration);
            if (audioState.enabled && !finished) {
              startWebAudioLoop();
            }
          })
          .catch(function () {
            audioState.mode = "html5";
            audioState.loading = false;
            if (audioState.enabled && !finished) {
              startHtmlAudioLoop();
            }
          });
      } catch (err) {
        audioState.mode = "html5";
        audioState.loading = false;
        if (audioState.enabled && !finished) {
          startHtmlAudioLoop();
        }
      }
    } else {
      audioState.mode = "html5";
      audioState.loading = false;
      if (audioState.enabled && !finished) {
        startHtmlAudioLoop();
      }
    }
  }

  function finishProjectorAudio() {
    if (!audioState.playing || audioState.ending) return;
    audioState.ending = true;

    if (audioState.mode === "webaudio" && audioState.source && audioState.actx && audioState.gain) {
      if (audioState.hasTailClick) {
        // Release the loop so the clip naturally plays through its projector shut-off click and stops!
        audioState.source.loop = false;
      } else {
        var nowT = audioState.actx.currentTime;
        audioState.gain.gain.cancelScheduledValues(nowT);
        audioState.gain.gain.setValueAtTime(audioState.gain.gain.value, nowT);
        audioState.gain.gain.linearRampToValueAtTime(0.0001, nowT + 1.1);
        setTimeout(function () {
          if (audioState.ending) stopAudioImmediate();
        }, 1200);
      }
    } else if (audioState.mode === "html5" && audioState.htmlAudio) {
      if (!audioState.hasTailClick) {
        var el = audioState.htmlAudio;
        var fadeIv = setInterval(function () {
          if (!audioState.ending || el.paused) { clearInterval(fadeIv); return; }
          if (el.volume > 0.03) {
            el.volume = Math.max(0, el.volume - 0.03);
          } else {
            clearInterval(fadeIv);
            stopAudioImmediate();
          }
        }, 90);
      }
      // If hasTailClick, tickHtmlLoop stops jumping at loopEnd so it plays naturally to the shut-off click & ends
    }
  }

  function tickHtmlAudioLoop() {
    if (audioState.mode === "html5" && audioState.htmlAudio && audioState.playing && !audioState.ending) {
      var el = audioState.htmlAudio;
      if (audioState.loopEnd && el.currentTime >= audioState.loopEnd) {
        el.currentTime = audioState.loopStart;
      }
    }
  }

  if (soundBtn) {
    var toggleSound = function (e) {
      e.stopPropagation();
      audioState.enabled = !audioState.enabled;
      updateSoundLabel();
      if (audioState.enabled) {
        if (finished) {
          // If film already ended, replay film with sound on
          resetTimeline();
        } else {
          startAudioIfAllowed();
        }
      } else {
        stopAudioImmediate();
      }
    };
    soundBtn.addEventListener("click", toggleSound);
    soundBtn.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleSound(e);
      }
    });
  }

  // =========================================================================
  // CANVAS & VINTAGE 35MM RENDERER
  // =========================================================================
  var W = 560, H = 315;
  function resize() {
    var rect = wrap.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      W = rect.width;
      H = rect.height;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }
  resize();

  var grainCanvas = document.createElement("canvas");
  grainCanvas.width = 160;
  grainCanvas.height = 160;
  var gctx = grainCanvas.getContext("2d");
  var gimg = gctx.createImageData(160, 160);
  for (var i = 0; i < gimg.data.length; i += 4) {
    var v = 110 + Math.floor(Math.random() * 90);
    gimg.data[i] = v;
    gimg.data[i + 1] = v - 6;
    gimg.data[i + 2] = v - 16;
    gimg.data[i + 3] = 28;
  }
  gctx.putImageData(gimg, 0, 0);

  var STATIC_DUR = 1850;
  var startTime = performance.now();
  var activeSlideIdx = -1;
  var finished = false;
  var darkTint = 0;
  var blackBar = { active: false, y: -60, speed: 5.5, height: 22, nextAt: 3000 };

  function resetTimeline() {
    startTime = performance.now();
    activeSlideIdx = -1;
    finished = false;
    darkTint = 0;
    blackBar = { active: false, y: -60, speed: 5.5, height: 22, nextAt: 2800 + Math.random() * 2200 };
    lineEl.className = "sf-line";
    lineEl.textContent = "";
    metaEl.className = "sf-meta";
    replayEl.className = "sf-replay";
    if (audioState.enabled) {
      startAudioIfAllowed();
    }
  }

  wrap.addEventListener("click", function () {
    resetTimeline();
  });

  function drawJaggedStatic(t, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#484848";
    ctx.fillRect(0, 0, W, H);

    var numBands = 4;
    var step = W / 2.2;
    var shift = (t * 0.085) % step;

    for (var b = -1; b <= numBands; b++) {
      var baseX = b * step + shift;
      ctx.beginPath();
      ctx.moveTo(baseX + W * 0.45, -10);
      var segs = 22;
      for (var s = 0; s <= segs; s++) {
        var py = (s / segs) * (H + 20) - 10;
        var diagX = baseX + (1 - s / segs) * (W * 0.45);
        var jag = Math.sin(s * 1.9 + b * 2.1 + t * 0.024) * 14 + Math.cos(s * 4.3 + t * 0.04) * 6;
        ctx.lineTo(diagX + jag, py);
      }
      ctx.lineTo(baseX - step * 0.42, H + 10);
      for (var s2 = segs; s2 >= 0; s2--) {
        var py2 = (s2 / segs) * (H + 20) - 10;
        var diagX2 = baseX - step * 0.42 + (1 - s2 / segs) * (W * 0.45);
        var jag2 = Math.sin(s2 * 2.1 + b * 1.7 + t * 0.021) * 12;
        ctx.lineTo(diagX2 + jag2, py2);
      }
      ctx.closePath();
      ctx.fillStyle = (b % 2 === 0) ? "#1f1f1f" : "#6c6c6c";
      ctx.fill();

      ctx.beginPath();
      for (var s3 = 0; s3 <= segs; s3++) {
        var py3 = (s3 / segs) * (H + 20) - 10;
        var diagX3 = baseX + (1 - s3 / segs) * (W * 0.45);
        var jag3 = Math.sin(s3 * 1.9 + b * 2.1 + t * 0.024) * 14 + Math.cos(s3 * 4.3 + t * 0.04) * 6;
        if (s3 === 0) ctx.moveTo(diagX3 + jag3, py3);
        else ctx.lineTo(diagX3 + jag3, py3);
      }
      ctx.strokeStyle = "rgba(232, 232, 232, 0.82)";
      ctx.lineWidth = 3.0;
      ctx.stroke();
    }

    for (var n = 0; n < 48; n++) {
      ctx.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.28)";
      ctx.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 6, 1.5);
    }
    ctx.restore();
  }

  function drawVintageFilm(elapsed) {
    var jitterX = (Math.random() - 0.5) * 1.15;
    var jitterY = (Math.random() - 0.5) * 1.4;

    ctx.fillStyle = "#0b0a09";
    ctx.fillRect(0, 0, W, H);

    var stripW = Math.max(30, W * 0.095);
    var frameX = stripW + jitterX;
    var frameY = H * 0.055 + jitterY;
    var frameW = W - stripW * 2;
    var frameH = H - H * 0.11;

    var flick = (Math.random() - 0.5) * 9;
    var rBase = Math.round(212 - darkTint * 184 + flick);
    var gBase = Math.round(199 - darkTint * 174 + flick);
    var bBase = Math.round(176 - darkTint * 152 + flick);

    ctx.save();
    var rad = 14;
    ctx.beginPath();
    ctx.moveTo(frameX + rad, frameY);
    ctx.lineTo(frameX + frameW - rad, frameY);
    ctx.quadraticCurveTo(frameX + frameW, frameY, frameX + frameW, frameY + rad);
    ctx.lineTo(frameX + frameW, frameY + frameH - rad);
    ctx.quadraticCurveTo(frameX + frameW, frameY + frameH, frameX + frameW - rad, frameY + frameH);
    ctx.lineTo(frameX + rad, frameY + frameH);
    ctx.quadraticCurveTo(frameX, frameY + frameH, frameX, frameY + frameH - rad);
    ctx.lineTo(frameX, frameY + rad);
    ctx.quadraticCurveTo(frameX, frameY, frameX + rad, frameY);
    ctx.closePath();
    ctx.clip();

    ctx.fillStyle = "rgb(" + rBase + "," + gBase + "," + bBase + ")";
    ctx.fillRect(frameX, frameY, frameW, frameH);

    var gx = -Math.floor(Math.random() * 80);
    var gy = -Math.floor(Math.random() * 80);
    for (var tx = gx; tx < W; tx += 160) {
      for (var ty = gy; ty < H; ty += 160) {
        ctx.drawImage(grainCanvas, tx, ty);
      }
    }

    ctx.strokeStyle = "rgba(38, 32, 24, 0.24)";
    ctx.lineWidth = 0.9;
    var s1 = frameX + frameW * 0.23 + Math.sin(elapsed * 0.008) * 1.1;
    var s2 = frameX + frameW * 0.265 + Math.cos(elapsed * 0.011) * 0.8;
    ctx.beginPath();
    ctx.moveTo(s1, frameY); ctx.lineTo(s1, frameY + frameH);
    ctx.moveTo(s2, frameY); ctx.lineTo(s2, frameY + frameH);
    ctx.stroke();

    if (Math.random() < 0.28) {
      var rx = frameX + Math.random() * frameW;
      ctx.strokeStyle = Math.random() > 0.4 ? "rgba(25,20,16,0.22)" : "rgba(245,238,220,0.22)";
      ctx.lineWidth = 0.6 + Math.random() * 0.8;
      ctx.beginPath();
      ctx.moveTo(rx, frameY);
      ctx.lineTo(rx + (Math.random() - 0.5) * 3, frameY + frameH);
      ctx.stroke();
    }

    for (var d = 0; d < 6; d++) {
      if (Math.random() < 0.45) {
        ctx.fillStyle = "rgba(24, 20, 16, " + (0.2 + Math.random() * 0.35).toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(frameX + Math.random() * frameW, frameY + Math.random() * frameH, 0.7 + Math.random() * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (!blackBar.active && elapsed >= blackBar.nextAt) {
      blackBar.active = true;
      blackBar.y = frameY - 40;
      blackBar.height = 14 + Math.random() * 24;
      blackBar.speed = 3.0 + Math.random() * 5.0;
    }
    if (blackBar.active) {
      var barGrad = ctx.createLinearGradient(0, blackBar.y - 6, 0, blackBar.y + blackBar.height + 6);
      barGrad.addColorStop(0, "rgba(10,8,6,0)");
      barGrad.addColorStop(0.2, "rgba(10,8,6,0.88)");
      barGrad.addColorStop(0.8, "rgba(10,8,6,0.92)");
      barGrad.addColorStop(1, "rgba(10,8,6,0)");
      ctx.fillStyle = barGrad;
      ctx.fillRect(frameX, blackBar.y - 6, frameW, blackBar.height + 12);
      blackBar.y += blackBar.speed;
      if (blackBar.y > frameY + frameH + 35) {
        blackBar.active = false;
        blackBar.nextAt = elapsed + 2800 + Math.random() * 3800;
      }
    }

    var vig = ctx.createRadialGradient(W * 0.5, H * 0.5, frameW * 0.24, W * 0.5, H * 0.5, frameW * 0.68);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(18,14,10,0.52)");
    ctx.fillStyle = vig;
    ctx.fillRect(frameX, frameY, frameW, frameH);
    ctx.restore();

    var holeW = stripW * 0.54;
    var holeH = H * 0.105;
    var holeGap = H * 0.165;
    var scrollY = (elapsed * 0.022) % holeGap;
    ctx.fillStyle = "#544c43";
    for (var y = -holeGap + scrollY; y < H + holeGap; y += holeGap) {
      drawRoundRect(ctx, stripW * 0.18, y, holeW, holeH, 5);
      ctx.fill();
      drawRoundRect(ctx, W - stripW * 0.18 - holeW, y, holeW, holeH, 5);
      ctx.fill();
    }
  }

  function drawRoundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  function updateSlide(elapsed) {
    if (elapsed < STATIC_DUR) return;
    var t = elapsed - STATIC_DUR;
    var acc = 0;
    var idx = slides.length - 1;
    var slideLocalT = 0;

    for (var i = 0; i < slides.length; i++) {
      var d = slides[i].dur || 3600;
      if (t < acc + d || i === slides.length - 1) {
        idx = i;
        slideLocalT = t - acc;
        break;
      }
      acc += d;
    }

    var slide = slides[idx];
    var targetDark = slide.dark ? 0.86 : 0;
    darkTint += (targetDark - darkTint) * 0.06;

    if (idx !== activeSlideIdx) {
      activeSlideIdx = idx;
      if (slide.dark || slide.emphasis || slide.propaganda) {
        blackBar.active = true;
        blackBar.y = -20;
        blackBar.height = 28;
        blackBar.speed = 7.2;
      }
      lineEl.className = "sf-line" +
        (slide.italic ? " is-italic" : "") +
        (slide.emphasis ? " is-emph" : "") +
        (slide.dark ? " on-dark" : "") +
        (slide.propaganda ? " is-prop" : "");
      metaEl.className = "sf-meta" + (slide.dark ? " on-dark" : "");
      lineEl.textContent = slide.text;
      requestAnimationFrame(function () {
        lineEl.classList.add("show");
      });
    }

    var curDur = slide.dur || 3600;
    if (!slide.hold && slideLocalT > curDur - 600) {
      lineEl.classList.remove("show");
    }
    if (slide.hold && slideLocalT > 1800 && !finished) {
      finished = true;
      replayEl.classList.add("visible");
      finishProjectorAudio();
    }
  }

  function frame(now) {
    var elapsed = now - startTime;
    tickHtmlAudioLoop();
    drawVintageFilm(elapsed);

    if (elapsed < STATIC_DUR) {
      var fadeOut = elapsed > STATIC_DUR - 450 ? Math.max(0, (STATIC_DUR - elapsed) / 450) : 1;
      drawJaggedStatic(elapsed, fadeOut);
    } else {
      updateSlide(elapsed);
    }

    if (document.body.contains(wrap)) {
      requestAnimationFrame(frame);
    } else {
      stopAudioImmediate();
    }
  }

  requestAnimationFrame(frame);
})();
