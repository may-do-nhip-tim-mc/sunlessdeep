/* ==========================================================================
   ABYSS DESCENT ENGINE v2.0 — The Sunless Deep (Sola, Luna & Stella)
   Pure Read-Only Diegetic Telemetry + Turn-Based Sinking Animation
   - Exact 5 Vietnamese ocean zones + 10.3m/ATM realistic pressure
   - Zero ship-control buttons — 100% synced to RP via window.ABYSS_HUD
   - Optional ambient audio (cfg.audioUrl or cfg.audioBase) with tap-to-unmute
     and automatic playbackRate slowing below 4,000m
   ========================================================================== */
(function () {
  var root = document.getElementById("abyss-hud-root");
  if (!root) return;

  var cfg = window.ABYSS_HUD || {};
  var prevDepth = typeof cfg.prevDepth === "number" ? Math.max(0, cfg.prevDepth) : 0;
  var targetDepth = typeof cfg.depth === "number" ? Math.max(0, cfg.depth) : prevDepth;
  var lightMode = (cfg.lightMode || "red").toLowerCase(); // "red" | "white" | "off"
  var hull = typeof cfg.hull === "number" ? Math.max(0, Math.min(100, cfg.hull)) : 100;
  var o2 = typeof cfg.o2 === "number" ? Math.max(0, Math.min(100, cfg.o2)) : 100;
  var tempStr = cfg.temp || (targetDepth < 4000 ? "3.2°C" : "11.8°C");
  var clockStr = cfg.clock || "00:00:00";
  var gravStr = cfg.grav || "1.00 G";
  var vesselName = cfg.vessel || "CẦU LẶN TI-04";
  var sonarNote = cfg.sonarNote || "SONAR: Không phản hồi.";
  var crackForce = Boolean(cfg.crack) || hull < 65;

  function getZoneInfo(d) {
    if (d < 200) return { key: "surface", name: "EPIPELAGIC ZONE", sub: "Đai thấu quang (Tối vĩnh viễn)", bgTop: "#06101c", bgBot: "#02060c" };
    if (d < 1000) return { key: "twilight", name: "MESOPELAGIC ZONE", sub: "Đai trung tầng", bgTop: "#040c16", bgBot: "#010308" };
    if (d < 4000) return { key: "midnight", name: "BATHYPELAGIC ZONE", sub: "Đai bán thâm hải", bgTop: "#020408", bgBot: "#000000" };
    if (d < 6000) return { key: "abyssal", name: "ABYSSOPELAGIC ZONE", sub: "Đai thâm hải", bgTop: "#010103", bgBot: "#000000" };
    return { key: "hadal", name: "HADOPELAGIC ZONE", sub: "Đai siêu sâu", bgTop: "#000000", bgBot: "#000000" };
  }

  function formatDepth(num) {
    return Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function calcAtm(d) {
    return (1 + d / 10.3).toFixed(1) + " ATM";
  }

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var zone = getZoneInfo(targetDepth);
  var uid = "abyss-" + Math.random().toString(36).slice(2, 8);

  // Resolve optional audio URL (either explicit audioUrl or audioBase + zone key)
  var resolvedAudio = cfg.audioUrl || (cfg.audioBase ? (cfg.audioBase.replace(/\/+$/, "") + "/" + zone.key + ".mp3") : "");

  var lightSpec = {
    red: { label: "RED LAMP", dot: "#dc2626", beam1: "rgba(220,38,38,0.28)", beam2: "rgba(153,27,27,0.0)", porthole: "#ef4444" },
    white: { label: "WHITE BEAM", dot: "#e2e8f0", beam1: "rgba(226,232,240,0.34)", beam2: "rgba(148,163,184,0.0)", porthole: "#f8fafc" },
    off: { label: "DARK / OFF", dot: "#475569", beam1: "rgba(0,0,0,0)", beam2: "rgba(0,0,0,0)", porthole: "#334155" }
  }[lightMode] || { label: "RED LAMP", dot: "#dc2626", beam1: "rgba(220,38,38,0.28)", beam2: "rgba(153,27,27,0.0)", porthole: "#ef4444" };

  var hullColor = hull >= 65 ? "#94a3b8" : (hull >= 35 ? "#f59e0b" : "#ef4444");
  var o2Color = o2 >= 50 ? "#38bdf8" : (o2 >= 25 ? "#f59e0b" : "#ef4444");

  function getTimeFactor(d) {
    if (d < 3800) return 1.0;
    if (d < 6500) return Math.max(0.22, 1.0 - ((d - 3800) / 2700) * 0.78);
    if (d < 9000) return Math.max(0.035, 0.22 - ((d - 6500) / 2500) * 0.185);
    return 0.015;
  }

  var styleEl = document.createElement("style");
  styleEl.textContent = [
    "#" + uid + " { box-sizing:border-box; width:100%; max-width:520px; margin:8px auto; background:#000; border:1px solid #1e293b; border-radius:10px; overflow:hidden; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,monospace; color:#e2e8f0; box-shadow:0 12px 32px rgba(0,0,0,0.85); user-select:none; }",
    "#" + uid + " * { box-sizing:border-box; }",
    "#" + uid + " .ab-stage { position:relative; width:100%; height:268px; overflow:hidden; background:linear-gradient(180deg," + zone.bgTop + " 0%," + zone.bgBot + " 100%); }",
    "#" + uid + " canvas.ab-canvas { position:absolute; inset:0; width:100%; height:100%; display:block; }",
    "#" + uid + " .ab-vignette { position:absolute; inset:0; pointer-events:none; background:radial-gradient(circle at 50% 48%, rgba(0,0,0,0) 32%, rgba(0,0,0,0.82) 100%); }",
    "#" + uid + " .ab-top { position:absolute; top:10px; left:14px; right:14px; display:flex; justify-content:space-between; align-items:center; font-size:10px; letter-spacing:0.12em; color:#64748b; text-transform:uppercase; z-index:4; }",
    "#" + uid + " .ab-top-right { display:inline-flex; align-items:center; gap:6px; }",
    "#" + uid + " .ab-light-pill { display:inline-flex; align-items:center; gap:5px; padding:2px 7px; border:1px solid rgba(148,163,184,0.22); border-radius:999px; background:rgba(2,6,12,0.72); color:#cbd5e1; font-size:9.5px; letter-spacing:0.08em; }",
    "#" + uid + " .ab-audio-tag { display:inline-flex; align-items:center; padding:2px 6px; border:1px solid rgba(148,163,184,0.2); border-radius:999px; background:rgba(2,6,12,0.72); color:#94a3b8; font-size:9.5px; cursor:pointer; }",
    "#" + uid + " .ab-audio-tag.on { color:#e9b8ff; border-color:rgba(233,184,255,0.45); }",
    "#" + uid + " .ab-dot { width:6px; height:6px; border-radius:50%; background:" + lightSpec.dot + "; box-shadow:0 0 8px " + lightSpec.dot + "; }",
    "#" + uid + " .ab-zone-wrap { position:absolute; top:34px; left:0; right:0; text-align:center; z-index:4; pointer-events:none; }",
    "#" + uid + " .ab-zone-title { font-size:15px; font-weight:800; letter-spacing:0.16em; color:#e9b8ff; text-shadow:0 0 18px rgba(233,184,255,0.28); }",
    "#" + uid + " .ab-zone-sub { font-size:10px; letter-spacing:0.1em; color:#64748b; margin-top:2px; }",
    "#" + uid + " .ab-depth-wrap { position:absolute; bottom:12px; left:0; right:0; text-align:center; z-index:4; pointer-events:none; }",
    "#" + uid + " .ab-depth-num { font-size:19px; font-weight:800; letter-spacing:0.08em; color:#f8fafc; font-variant-numeric:tabular-nums; text-shadow:0 2px 10px rgba(0,0,0,0.95); }",
    "#" + uid + " .ab-depth-delta { font-size:10px; color:#64748b; letter-spacing:0.09em; margin-top:2px; }",
    "#" + uid + " .ab-ruler { position:absolute; left:8px; top:34px; bottom:34px; width:28px; border-left:1px solid rgba(148,163,184,0.18); overflow:hidden; z-index:3; pointer-events:none; }",
    "#" + uid + " .ab-ruler-track { position:absolute; left:0; right:0; top:0; }",
    "#" + uid + " .ab-tick { height:20px; border-top:1px solid rgba(148,163,184,0.2); width:8px; }",
    "#" + uid + " .ab-tick.major { width:15px; border-top-color:rgba(226,232,240,0.36); }",
    "#" + uid + " .ab-sub-wrap { position:absolute; left:50%; top:50%; width:144px; height:96px; margin-left:-72px; margin-top:-36px; z-index:3; pointer-events:none; will-change:transform; }",
    "#" + uid + " .ab-crack { position:absolute; top:0; right:0; width:130px; height:120px; pointer-events:none; z-index:5; opacity:0.65; }",
    "#" + uid + " .ab-panel { background:#04070c; border-top:1px solid #162032; padding:10px 14px 12px; display:flex; flex-direction:column; gap:8px; }",
    "#" + uid + " .ab-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:6px; }",
    "#" + uid + " .ab-cell { background:rgba(15,23,42,0.52); border:1px solid rgba(51,65,85,0.45); border-radius:6px; padding:6px 7px; }",
    "#" + uid + " .ab-k { font-size:9px; letter-spacing:0.1em; color:#64748b; text-transform:uppercase; }",
    "#" + uid + " .ab-v { font-size:12px; font-weight:700; color:#e2e8f0; margin-top:2px; font-variant-numeric:tabular-nums; white-space:nowrap; }",
    "#" + uid + " .ab-bars { display:grid; grid-template-columns:1fr 1fr; gap:8px; }",
    "#" + uid + " .ab-bar-head { display:flex; justify-content:space-between; font-size:9.5px; letter-spacing:0.08em; color:#94a3b8; margin-bottom:3px; }",
    "#" + uid + " .ab-bar-bg { height:5px; border-radius:999px; background:#0f172a; overflow:hidden; }",
    "#" + uid + " .ab-bar-fill { height:100%; border-radius:999px; transition:width 0.8s ease; }",
    "#" + uid + " .ab-sonar { font-size:11px; line-height:1.45; color:#94a3b8; border-top:1px dashed rgba(51,65,85,0.65); padding-top:7px; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; }",
    "@media (max-width:420px){ #" + uid + " .ab-grid { grid-template-columns:repeat(2,1fr); } }"
  ].join("\n");

  var rulerTicks = "";
  for (var t = 0; t < 24; t++) {
    rulerTicks += '<div class="ab-tick' + (t % 4 === 0 ? " major" : "") + '"></div>';
  }

  var crackSvg = crackForce ? (
    '<svg class="ab-crack" viewBox="0 0 130 120" fill="none">' +
      '<path d="M130 6 L104 24 L95 42 L74 52 L61 73" stroke="rgba(226,232,240,0.48)" stroke-width="1.1"/>' +
      '<path d="M104 24 L118 46 L112 63" stroke="rgba(226,232,240,0.32)" stroke-width="0.8"/>' +
      '<path d="M95 42 L82 36" stroke="rgba(226,232,240,0.28)" stroke-width="0.7"/>' +
    '</svg>'
  ) : "";

  var subSvg =
    '<svg viewBox="0 0 160 110" width="144" height="96" fill="none">' +
      '<defs>' +
        '<linearGradient id="' + uid + '-beam" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="' + lightSpec.beam1 + '"/>' +
          '<stop offset="100%" stop-color="' + lightSpec.beam2 + '"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<polygon points="74,60 86,60 138,110 22,110" fill="url(#' + uid + '-beam)"/>' +
      '<rect x="34" y="24" width="92" height="22" rx="11" fill="#111827" stroke="#475569" stroke-width="1.4"/>' +
      '<rect x="66" y="16" width="28" height="9" rx="3" fill="#0f172a" stroke="#475569" stroke-width="1.2"/>' +
      '<line x1="48" y1="35" x2="112" y2="35" stroke="#334155" stroke-width="1"/>' +
      '<circle cx="80" cy="54" r="11" fill="#0b1220" stroke="#64748b" stroke-width="1.4"/>' +
      '<circle cx="80" cy="56" r="3.4" fill="' + lightSpec.porthole + '"/>' +
      '<circle cx="80" cy="56" r="6.5" fill="' + lightSpec.beam1 + '"/>' +
    '</svg>';

  var delta = targetDepth - prevDepth;
  var deltaText = delta > 0
    ? ("DESCENDING +" + formatDepth(delta) + "M")
    : (delta < 0 ? ("ASCENDING " + formatDepth(delta) + "M") : "HOLDING DEPTH");

  var audioPillHtml = resolvedAudio ? '<span class="ab-audio-tag" title="Nghe âm thanh thủy âm">HYDROPHONE</span>' : "";

  root.innerHTML = "";
  root.appendChild(styleEl);

  var wrap = document.createElement("div");
  wrap.id = uid;
  wrap.innerHTML =
    '<div class="ab-stage">' +
      '<canvas class="ab-canvas"></canvas>' +
      '<div class="ab-vignette"></div>' +
      crackSvg +
      '<div class="ab-top">' +
        '<span>' + escHtml(vesselName) + '</span>' +
        '<span class="ab-top-right">' +
          audioPillHtml +
          '<span class="ab-light-pill"><i class="ab-dot"></i>' + lightSpec.label + '</span>' +
        '</span>' +
      '</div>' +
      '<div class="ab-zone-wrap">' +
        '<div class="ab-zone-title">' + zone.name + '</div>' +
        '<div class="ab-zone-sub">' + zone.sub + '</div>' +
      '</div>' +
      '<div class="ab-ruler"><div class="ab-ruler-track">' + rulerTicks + '</div></div>' +
      '<div class="ab-sub-wrap">' + subSvg + '</div>' +
      '<div class="ab-depth-wrap">' +
        '<div class="ab-depth-num">' + formatDepth(prevDepth) + ' METERS DEEP</div>' +
        '<div class="ab-depth-delta">' + deltaText + '</div>' +
      '</div>' +
    '</div>' +
    '<div class="ab-panel">' +
      '<div class="ab-grid">' +
        '<div class="ab-cell"><div class="ab-k">Áp suất</div><div class="ab-v ab-atm">' + calcAtm(prevDepth) + '</div></div>' +
        '<div class="ab-cell"><div class="ab-k">Nhiệt độ</div><div class="ab-v">' + escHtml(tempStr) + '</div></div>' +
        '<div class="ab-cell"><div class="ab-k">Tải trọng (G)</div><div class="ab-v">' + escHtml(gravStr) + '</div></div>' +
        '<div class="ab-cell"><div class="ab-k">Đồng hồ tàu</div><div class="ab-v ab-clk">' + escHtml(clockStr) + '</div></div>' +
      '</div>' +
      '<div class="ab-bars">' +
        '<div>' +
          '<div class="ab-bar-head"><span>VỎ ÁP SUẤT (HULL)</span><span>' + hull + '%</span></div>' +
          '<div class="ab-bar-bg"><div class="ab-bar-fill" style="width:' + hull + '%;background:' + hullColor + ';"></div></div>' +
        '</div>' +
        '<div>' +
          '<div class="ab-bar-head"><span>OXY TÁI TẠO (O2)</span><span>' + o2 + '%</span></div>' +
          '<div class="ab-bar-bg"><div class="ab-bar-fill" style="width:' + o2 + '%;background:' + o2Color + ';"></div></div>' +
        '</div>' +
      '</div>' +
      '<div class="ab-sonar">' + escHtml(sonarNote) + '</div>' +
    '</div>';

  root.appendChild(wrap);

  // Optional Hydrophone audio playback (slows playbackRate eerily past 4,000m)
  if (resolvedAudio) {
    var audioTag = wrap.querySelector(".ab-audio-tag");
    var hydroAudio = new Audio(resolvedAudio);
    hydroAudio.loop = true;
    hydroAudio.volume = 0.32;
    hydroAudio.playbackRate = targetDepth < 4000 ? 1.0 : (targetDepth < 7000 ? 0.82 : 0.62);
    var playing = false;
    if (audioTag) {
      audioTag.addEventListener("click", function () {
        if (!playing) {
          hydroAudio.play().then(function () {
            playing = true;
            audioTag.classList.add("on");
            audioTag.textContent = "HYDROPHONE ON";
          }).catch(function () {});
        } else {
          hydroAudio.pause();
          playing = false;
          audioTag.classList.remove("on");
          audioTag.textContent = "HYDROPHONE";
        }
      });
    }
  }

  var canvas = wrap.querySelector("canvas.ab-canvas");
  var ctx = canvas.getContext("2d");
  var depthEl = wrap.querySelector(".ab-depth-num");
  var deltaEl = wrap.querySelector(".ab-depth-delta");
  var atmEl = wrap.querySelector(".ab-atm");
  var zoneTitleEl = wrap.querySelector(".ab-zone-title");
  var zoneSubEl = wrap.querySelector(".ab-zone-sub");
  var subWrap = wrap.querySelector(".ab-sub-wrap");
  var rulerTrack = wrap.querySelector(".ab-ruler-track");

  var W = 520, H = 268;
  function resize() {
    var rect = canvas.getBoundingClientRect();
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

  var snow = [];
  for (var i = 0; i < 68; i++) {
    snow.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 0.6 + Math.random() * 1.5,
      a: 0.14 + Math.random() * 0.48,
      vy: 0.12 + Math.random() * 0.32,
      vx: (Math.random() - 0.5) * 0.12
    });
  }
  var bubbles = [];
  for (var b = 0; b < 10; b++) {
    bubbles.push({
      x: W * 0.5 + (Math.random() - 0.5) * 54,
      y: H * 0.48 + Math.random() * 40,
      r: 1.0 + Math.random() * 1.8,
      a: 0.18 + Math.random() * 0.25,
      vy: 0.6 + Math.random() * 0.9
    });
  }

  var startTime = performance.now();
  var animDur = delta === 0 ? 0 : Math.min(3400, Math.max(1500, Math.abs(delta) * 2.2));
  var rulerOffset = 0;

  function easeInOutCubic(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function frame(now) {
    var elapsed = now - startTime;
    var prog = animDur > 0 ? Math.min(1, elapsed / animDur) : 1;
    var eased = easeInOutCubic(prog);
    var curDepth = prevDepth + (targetDepth - prevDepth) * eased;
    var moving = prog < 1;

    var dir = delta > 0 ? 1 : (delta < 0 ? -1 : 0);
    var bell = moving ? Math.sin(prog * Math.PI) : 0;
    var timeFactor = getTimeFactor(curDepth);

    depthEl.textContent = formatDepth(curDepth) + " METERS DEEP";
    atmEl.textContent = calcAtm(curDepth);
    var curZone = getZoneInfo(curDepth);
    if (zoneTitleEl.textContent !== curZone.name) {
      zoneTitleEl.textContent = curZone.name;
      zoneSubEl.textContent = curZone.sub;
    }
    if (!moving && delta !== 0) {
      deltaEl.textContent = "DEPTH LOCKED";
    }

    if (moving && dir !== 0) {
      rulerOffset = (rulerOffset + dir * bell * 2.8 + 80) % 80;
    } else {
      rulerOffset = (rulerOffset + 0.04 * timeFactor + 80) % 80;
    }
    rulerTrack.style.transform = "translateY(" + (-rulerOffset).toFixed(2) + "px)";

    var sinkY = moving ? (-18 * dir + (22 * dir) * eased) : (4 * dir);
    var swayY = Math.sin(elapsed * 0.0014 * Math.max(0.15, timeFactor)) * (3.2 * Math.max(0.25, timeFactor));
    var tilt = moving ? (dir * bell * 3.5) : (Math.sin(elapsed * 0.0009 * Math.max(0.15, timeFactor)) * 0.9);
    subWrap.style.transform = "translate3d(0," + (sinkY + swayY).toFixed(2) + "px,0) rotate(" + tilt.toFixed(2) + "deg)";

    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < snow.length; i++) {
      var p = snow[i];
      var speedY = moving
        ? (-dir * (1.2 + p.vy * 4.2) * bell * Math.max(0.18, timeFactor) - p.vy * 0.25 * timeFactor)
        : (p.vy * 0.22 * timeFactor);
      var shearX = (curDepth >= 4000 && curDepth < 7000) ? ((Math.random() - 0.5) * 0.35) : 0;
      p.y += speedY;
      p.x += p.vx * timeFactor + shearX;

      if (p.y < -4) p.y = H + 4;
      if (p.y > H + 4) p.y = -4;
      if (p.x < -4) p.x = W + 4;
      if (p.x > W + 4) p.x = -4;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(226,232,240," + p.a.toFixed(2) + ")";
      ctx.fill();
    }

    if (moving && dir > 0 && timeFactor > 0.08) {
      for (var b = 0; b < bubbles.length; b++) {
        var bb = bubbles[b];
        bb.y -= bb.vy * (0.6 + bell * 1.4) * timeFactor;
        if (bb.y < 16) {
          bb.y = H * 0.52 + (Math.random() * 14);
          bb.x = W * 0.5 + (Math.random() - 0.5) * 58;
        }
        ctx.beginPath();
        ctx.arc(bb.x, bb.y, bb.r, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(186,230,253," + (bb.a * bell).toFixed(2) + ")";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    if (document.body.contains(wrap)) {
      requestAnimationFrame(frame);
    }
  }

  requestAnimationFrame(frame);
})();
