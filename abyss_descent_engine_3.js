/* ==========================================================================
   ABYSS DESCENT ENGINE v3.2 — The Sunless Deep (Sola, Luna & Stella)
   Pure Read-Only Diegetic Telemetry + Sinking Animation + Polar Sonar Radar
   - Zero ship-control buttons — 100% synced to RP via window.ABYSS_HUD
   - Exact 5 Vietnamese ocean zones + Beyond Challenger Deep (> 11,034m)
   - Realistic 10.3m/ATM pressure & "VÙNG BIỂN CHẾT" dead-zone radar static
   - Cinematic Torpedo Lock-On -> Launch -> Impact Shockwave animation
     triggered strictly via cfg.torpedoFire = { angle, dist } on firing turns
   - Optional exterior camera strobe flash via cfg.cameraFlash = true
   - Exact case-sensitive mapping for 7 deep-sea MP3 hydrophone tracks
   ========================================================================== */
(function () {
  var currentScriptSrc = (document.currentScript && document.currentScript.src) || "";
  var scriptBase = currentScriptSrc ? currentScriptSrc.replace(/[^/]*$/, "") : "";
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

  // Radar, Torpedo & Camera configuration
  var radarRange = typeof cfg.radarRange === "number" ? Math.max(0, cfg.radarRange) : 150;
  var radarDead = Boolean(cfg.radarDead) || radarRange === 0;
  var heading = typeof cfg.heading === "number" ? ((cfg.heading % 360) + 360) % 360 : 0;
  var contacts = Array.isArray(cfg.contacts) ? cfg.contacts : [];
  var torpedoes = typeof cfg.torpedoes === "number" ? Math.max(0, cfg.torpedoes) : 2;
  var maxTorpedoes = typeof cfg.maxTorpedoes === "number" ? Math.max(torpedoes, cfg.maxTorpedoes) : 2;
  var torpedoFire = (cfg.torpedoFire && typeof cfg.torpedoFire === "object" && !radarDead)
    ? {
        angle: typeof cfg.torpedoFire.angle === "number" ? cfg.torpedoFire.angle : 0,
        dist: typeof cfg.torpedoFire.dist === "number" ? Math.max(0.18, Math.min(0.92, cfg.torpedoFire.dist)) : 0.52
      }
    : null;
  var cameraFlash = Boolean(cfg.cameraFlash);

  function getZoneInfo(d) {
    if (d < 200) return { key: "surface", name: "EPIPELAGIC ZONE", sub: "Đai thấu quang (Tối vĩnh viễn)", bgTop: "#06101c", bgBot: "#02060c" };
    if (d < 1000) return { key: "twilight", name: "MESOPELAGIC ZONE", sub: "Đai trung tầng", bgTop: "#040c16", bgBot: "#010308" };
    if (d < 4000) return { key: "midnight", name: "BATHYPELAGIC ZONE", sub: "Đai bán thâm hải", bgTop: "#020408", bgBot: "#000000" };
    if (d < 6000) return { key: "abyssal", name: "ABYSSOPELAGIC ZONE", sub: "Đai thâm hải", bgTop: "#010103", bgBot: "#000000" };
    if (d <= 11034) return { key: "hadal", name: "HADOPELAGIC ZONE", sub: "Đai siêu sâu", bgTop: "#000000", bgBot: "#000000" };
    return { key: "uncharted", name: "BEYOND CHALLENGER DEEP", sub: "Vực không đáy (Chưa từng được ghi nhận)", bgTop: "#000000", bgBot: "#000000" };
  }

  // Exact case-sensitive MP3 filenames matching user's GitHub assets
  var SOUND_MAP = {
    weddelseal: "weddelseal.mp3",
    bioduck: "bioduck.mp3",
    thebloop: "thebloop.mp3",
    bloop: "thebloop.mp3",
    julia: "Julia.mp3",
    slowdown: "slowdownsound.mp3",
    slowdownsound: "slowdownsound.mp3",
    biotwang: "Biotwang.mp3",
    upsweep: "upsweep.mp3"
  };

  function pickAudioFilename(d, overrideKey) {
    if (overrideKey) {
      var norm = String(overrideKey).toLowerCase().replace(/\.mp3$/i, "").replace(/[^a-z0-9]/g, "");
      if (SOUND_MAP[norm]) return SOUND_MAP[norm];
    }
    if (d < 200) return "weddelseal.mp3";
    if (d < 1000) return "bioduck.mp3";
    if (d < 3000) return "thebloop.mp3";
    if (d < 4500) return "Julia.mp3";
    if (d < 6500) return "slowdownsound.mp3";
    if (d < 9500) return "Biotwang.mp3";
    return "upsweep.mp3";
  }

  var audioFile = pickAudioFilename(targetDepth, cfg.sound);
  var primaryAudio = "";
  var backupAudio = "";
  if (cfg.audioUrl) {
    primaryAudio = cfg.audioUrl;
  } else {
    var base = cfg.audioBase ? cfg.audioBase.replace(/\/+$/, "") : (scriptBase ? scriptBase.replace(/\/+$/, "") : "");
    if (base) {
      primaryAudio = base + "/" + audioFile;
      if (/\/audio$/i.test(base)) {
        backupAudio = base.replace(/\/audio$/i, "") + "/" + audioFile;
      } else {
        backupAudio = base + "/audio/" + audioFile;
      }
    }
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

  var lightSpec = {
    red: { label: "RED LAMP", dot: "#dc2626", beam1: "rgba(220,38,38,0.28)", beam2: "rgba(153,27,27,0.0)", porthole: "#ef4444" },
    white: { label: "WHITE BEAM", dot: "#e2e8f0", beam1: "rgba(226,232,240,0.34)", beam2: "rgba(148,163,184,0.0)", porthole: "#f8fafc" },
    off: { label: "DARK / OFF", dot: "#475569", beam1: "rgba(0,0,0,0)", beam2: "rgba(0,0,0,0)", porthole: "#334155" }
  }[lightMode] || { label: "RED LAMP", dot: "#dc2626", beam1: "rgba(220,38,38,0.28)", beam2: "rgba(153,27,27,0.0)", porthole: "#ef4444" };

  var hullColor = hull >= 65 ? "#94a3b8" : (hull >= 35 ? "#f59e0b" : "#ef4444");
  var o2Color = o2 >= 50 ? "#38bdf8" : (o2 >= 25 ? "#f59e0b" : "#ef4444");

  function getTimeFactor(d) {
    if (d < 4000) return 1.0;
    if (d < 6500) return Math.max(0.22, 1.0 - ((d - 4000) / 2500) * 0.78);
    if (d < 9000) return Math.max(0.035, 0.22 - ((d - 6500) / 2500) * 0.185);
    return 0.015;
  }

  var styleEl = document.createElement("style");
  styleEl.textContent = [
    "#" + uid + " { box-sizing:border-box; width:100%; max-width:540px; margin:8px auto; background:#000; border:1px solid #1e293b; border-radius:10px; overflow:hidden; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,monospace; color:#e2e8f0; box-shadow:0 12px 32px rgba(0,0,0,0.88); user-select:none; will-change:transform; }",
    "#" + uid + " * { box-sizing:border-box; }",
    "#" + uid + " .ab-stage { position:relative; width:100%; height:240px; overflow:hidden; background:linear-gradient(180deg," + zone.bgTop + " 0%," + zone.bgBot + " 100%); }",
    "#" + uid + " canvas.ab-canvas { position:absolute; inset:0; width:100%; height:100%; display:block; }",
    "#" + uid + " .ab-vignette { position:absolute; inset:0; pointer-events:none; background:radial-gradient(circle at 50% 48%, rgba(0,0,0,0) 32%, rgba(0,0,0,0.82) 100%); }",
    "#" + uid + " .ab-flash { position:absolute; inset:0; pointer-events:none; z-index:6; background:#f8fafc; opacity:0; }",
    "#" + uid + " .ab-top { position:absolute; top:10px; left:14px; right:14px; display:flex; justify-content:space-between; align-items:center; font-size:10px; letter-spacing:0.12em; color:#64748b; text-transform:uppercase; z-index:4; }",
    "#" + uid + " .ab-top-right { display:inline-flex; align-items:center; gap:6px; }",
    "#" + uid + " .ab-light-pill { display:inline-flex; align-items:center; gap:5px; padding:2px 7px; border:1px solid rgba(148,163,184,0.22); border-radius:999px; background:rgba(2,6,12,0.74); color:#cbd5e1; font-size:9.5px; letter-spacing:0.08em; }",
    "#" + uid + " .ab-audio-tag { display:inline-flex; align-items:center; padding:2px 7px; border:1px solid rgba(148,163,184,0.24); border-radius:999px; background:rgba(2,6,12,0.74); color:#94a3b8; font-size:9.5px; cursor:pointer; }",
    "#" + uid + " .ab-audio-tag.on { color:#93c5fd; border-color:rgba(96,165,250,0.55); background:rgba(15,23,42,0.9); }",
    "#" + uid + " .ab-dot { width:6px; height:6px; border-radius:50%; background:" + lightSpec.dot + "; box-shadow:0 0 8px " + lightSpec.dot + "; }",
    "#" + uid + " .ab-zone-wrap { position:absolute; top:32px; left:0; right:0; text-align:center; z-index:4; pointer-events:none; }",
    "#" + uid + " .ab-zone-title { font-size:14.5px; font-weight:800; letter-spacing:0.16em; color:#e9b8ff; text-shadow:0 0 18px rgba(233,184,255,0.28); }",
    "#" + uid + " .ab-zone-sub { font-size:10px; letter-spacing:0.1em; color:#64748b; margin-top:2px; }",
    "#" + uid + " .ab-depth-wrap { position:absolute; bottom:10px; left:0; right:0; text-align:center; z-index:4; pointer-events:none; }",
    "#" + uid + " .ab-depth-num { font-size:18px; font-weight:800; letter-spacing:0.08em; color:#f8fafc; font-variant-numeric:tabular-nums; text-shadow:0 2px 10px rgba(0,0,0,0.95); }",
    "#" + uid + " .ab-depth-delta { font-size:9.5px; color:#64748b; letter-spacing:0.09em; margin-top:2px; }",
    "#" + uid + " .ab-ruler { position:absolute; left:8px; top:32px; bottom:32px; width:26px; border-left:1px solid rgba(148,163,184,0.18); overflow:hidden; z-index:3; pointer-events:none; }",
    "#" + uid + " .ab-ruler-track { position:absolute; left:0; right:0; top:0; }",
    "#" + uid + " .ab-tick { height:18px; border-top:1px solid rgba(148,163,184,0.2); width:8px; }",
    "#" + uid + " .ab-tick.major { width:15px; border-top-color:rgba(226,232,240,0.36); }",
    "#" + uid + " .ab-sub-wrap { position:absolute; left:50%; top:50%; width:136px; height:90px; margin-left:-68px; margin-top:-34px; z-index:3; pointer-events:none; will-change:transform; }",
    "#" + uid + " .ab-crack { position:absolute; top:0; right:0; width:130px; height:120px; pointer-events:none; z-index:5; opacity:0.68; }",
    "#" + uid + " .ab-panel { background:#05080f; border-top:1px solid #162032; padding:10px 12px 12px; display:flex; flex-direction:column; gap:9px; }",
    "#" + uid + " .ab-deck { display:grid; grid-template-columns:158px 1fr; gap:10px; align-items:stretch; }",
    "#" + uid + " .ab-radar-box { position:relative; background:#0b0f17; border:1px solid #1e293b; border-radius:8px; padding:6px; display:flex; flex-direction:column; align-items:center; justify-content:space-between; }",
    "#" + uid + " .ab-radar-head { width:100%; display:flex; justify-content:space-between; font-size:8px; letter-spacing:0.08em; color:#64748b; text-transform:uppercase; margin-bottom:2px; gap:4px; }",
    "#" + uid + " .ab-radar-head span.warn { color:#f87171; font-weight:700; }",
    "#" + uid + " canvas.ab-radar { width:138px; height:138px; display:block; }",
    "#" + uid + " .ab-radar-foot { width:100%; display:flex; justify-content:space-between; font-size:8.5px; color:#64748b; margin-top:2px; font-variant-numeric:tabular-nums; }",
    "#" + uid + " .ab-radar-foot span.lock-txt { color:#f87171; font-weight:700; letter-spacing:0.08em; }",
    "#" + uid + " .ab-right { display:flex; flex-direction:column; justify-content:space-between; gap:7px; }",
    "#" + uid + " .ab-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:6px; }",
    "#" + uid + " .ab-cell { background:rgba(15,23,42,0.55); border:1px solid rgba(51,65,85,0.45); border-radius:6px; padding:5px 7px; }",
    "#" + uid + " .ab-k { font-size:8.5px; letter-spacing:0.1em; color:#64748b; text-transform:uppercase; }",
    "#" + uid + " .ab-v { font-size:11.5px; font-weight:700; color:#e2e8f0; margin-top:1px; font-variant-numeric:tabular-nums; white-space:nowrap; }",
    "#" + uid + " .ab-bars { display:flex; flex-direction:column; gap:6px; }",
    "#" + uid + " .ab-bar-head { display:flex; justify-content:space-between; font-size:9px; letter-spacing:0.08em; color:#94a3b8; margin-bottom:2px; }",
    "#" + uid + " .ab-bar-bg { height:5px; border-radius:999px; background:#0f172a; overflow:hidden; }",
    "#" + uid + " .ab-bar-fill { height:100%; border-radius:999px; transition:width 0.8s ease; }",
    "#" + uid + " .ab-torp-row { display:flex; justify-content:space-between; align-items:center; background:rgba(15,23,42,0.42); border:1px solid rgba(51,65,85,0.4); border-radius:6px; padding:4px 7px; font-size:9.5px; color:#94a3b8; letter-spacing:0.08em; }",
    "#" + uid + " .ab-torp-pips { display:inline-flex; gap:4px; align-items:center; }",
    "#" + uid + " .ab-pip { width:14px; height:5px; border-radius:2px; background:#38bdf8; box-shadow:0 0 6px rgba(56,189,248,0.45); }",
    "#" + uid + " .ab-pip.spent { background:#1e293b; box-shadow:none; }",
    "#" + uid + " .ab-sonar { font-size:10.5px; line-height:1.45; color:#94a3b8; border-top:1px dashed rgba(51,65,85,0.65); padding-top:7px; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; }",
    "#" + uid + " .ab-legend { display:flex; flex-wrap:wrap; gap:8px; margin-top:4px; font-size:9px; color:#64748b; }",
    "#" + uid + " .ab-leg-item { display:inline-flex; align-items:center; gap:4px; }",
    "#" + uid + " .ab-leg-dot { width:6px; height:6px; border-radius:50%; display:inline-block; }",
    "@media (max-width:440px){ #" + uid + " .ab-deck { grid-template-columns:1fr; } #" + uid + " .ab-radar-box { padding:8px; } }"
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
    '<svg viewBox="0 0 160 110" width="136" height="90" fill="none">' +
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

  var torpPips = "";
  for (var tp = 0; tp < maxTorpedoes; tp++) {
    torpPips += '<span class="ab-pip' + (tp >= torpedoes ? " spent" : "") + '"></span>';
  }

  var audioPillHtml = primaryAudio ? '<span class="ab-audio-tag" title="Bật / Tắt thủy âm">HYDROPHONE</span>' : "";
  var rangeLabel = radarDead ? '<span class="warn">VÙNG BIỂN CHẾT</span>' : ('<span>R:' + radarRange + 'M</span>');
  var defaultEchoLabel = radarDead ? "MẤT TÍN HIỆU" : (contacts.length + " ECHO" + (contacts.length === 1 ? "" : "ES"));

  root.innerHTML = "";
  root.appendChild(styleEl);

  var wrap = document.createElement("div");
  wrap.id = uid;
  wrap.innerHTML =
    '<div class="ab-stage">' +
      '<canvas class="ab-canvas"></canvas>' +
      '<div class="ab-vignette"></div>' +
      '<div class="ab-flash"></div>' +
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
      '<div class="ab-deck">' +
        '<div class="ab-radar-box">' +
          '<div class="ab-radar-head"><span>SONAR RADAR</span>' + rangeLabel + '</div>' +
          '<canvas class="ab-radar" width="138" height="138"></canvas>' +
          '<div class="ab-radar-foot"><span>HDG ' + String(Math.round(heading)).padStart(3, "0") + '&deg;</span><span class="ab-rf-stat">' + defaultEchoLabel + '</span></div>' +
        '</div>' +
        '<div class="ab-right">' +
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
          '<div class="ab-torp-row">' +
            '<span>THỦY LÔI (TORPEDO)</span>' +
            '<span class="ab-torp-pips">' + torpPips + ' <b style="color:#cbd5e1;margin-left:3px;">' + torpedoes + '/' + maxTorpedoes + '</b></span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="ab-sonar">' +
        escHtml(sonarNote) +
        '<div class="ab-legend">' +
          '<span class="ab-leg-item"><i class="ab-leg-dot" style="background:#ef4444;"></i>Sinh vật</span>' +
          '<span class="ab-leg-item"><i class="ab-leg-dot" style="background:#38bdf8;"></i>Dòng thủy lưu / Xoáy nước</span>' +
          '<span class="ab-leg-item"><i class="ab-leg-dot" style="background:#f59e0b;"></i>Hẻm vực / Phế tích</span>' +
          '<span class="ab-leg-item"><i class="ab-leg-dot" style="background:#94a3b8;"></i>Xác tàu / Dị vật</span>' +
        '</div>' +
      '</div>' +
    '</div>';

  root.appendChild(wrap);

  // =========================================================================
  // HYDROPHONE AUDIO PLAYER (Exact 7 MP3s + root/audio fallback + slow pitch)
  // =========================================================================
  if (primaryAudio) {
    var audioTag = wrap.querySelector(".ab-audio-tag");
    var hydroAudio = new Audio(primaryAudio);
    hydroAudio.loop = true;
    hydroAudio.volume = 0.34;
    hydroAudio.playbackRate = targetDepth < 4000 ? 1.0 : (targetDepth < 7000 ? 0.85 : 0.68);
    var triedBackup = false;
    var playing = false;

    hydroAudio.addEventListener("error", function () {
      if (backupAudio && !triedBackup) {
        triedBackup = true;
        hydroAudio.src = backupAudio;
        hydroAudio.playbackRate = targetDepth < 4000 ? 1.0 : (targetDepth < 7000 ? 0.85 : 0.68);
        if (playing) {
          hydroAudio.play().catch(function () {});
        }
      }
    });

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

  // =========================================================================
  // CANVASES: OCEAN STAGE + POLAR SONAR RADAR
  // =========================================================================
  var canvas = wrap.querySelector("canvas.ab-canvas");
  var ctx = canvas.getContext("2d");
  var radarCanvas = wrap.querySelector("canvas.ab-radar");
  var rctx = radarCanvas.getContext("2d");

  var depthEl = wrap.querySelector(".ab-depth-num");
  var deltaEl = wrap.querySelector(".ab-depth-delta");
  var atmEl = wrap.querySelector(".ab-atm");
  var zoneTitleEl = wrap.querySelector(".ab-zone-title");
  var zoneSubEl = wrap.querySelector(".ab-zone-sub");
  var subWrap = wrap.querySelector(".ab-sub-wrap");
  var rulerTrack = wrap.querySelector(".ab-ruler-track");
  var radarStatEl = wrap.querySelector(".ab-rf-stat");
  var flashEl = wrap.querySelector(".ab-flash");

  var W = 540, H = 240;
  var RW = 138, RH = 138;
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      W = rect.width;
      H = rect.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    radarCanvas.width = Math.round(RW * dpr);
    radarCanvas.height = Math.round(RH * dpr);
    rctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  var snow = [];
  for (var i = 0; i < 64; i++) {
    snow.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 0.6 + Math.random() * 1.45,
      a: 0.14 + Math.random() * 0.48,
      vy: 0.12 + Math.random() * 0.3,
      vx: (Math.random() - 0.5) * 0.12
    });
  }
  var bubbles = [];
  for (var b = 0; b < 9; b++) {
    bubbles.push({
      x: W * 0.5 + (Math.random() - 0.5) * 52,
      y: H * 0.48 + Math.random() * 36,
      r: 1.0 + Math.random() * 1.7,
      a: 0.18 + Math.random() * 0.25,
      vy: 0.6 + Math.random() * 0.85
    });
  }

  // Torpedo animation timeline (in ms from startTime)
  // 0..1150ms: Target Lock-On | 1150..2150ms: Launch & Streak | 2150..3350ms: Impact & Shockwave
  var T_LOCK_END = 1150;
  var T_FLIGHT_END = 2150;
  var T_BLAST_END = 3350;

  function drawStageTorpedo(elapsed) {
    if (!torpedoFire || elapsed < T_LOCK_END || elapsed > T_BLAST_END) return;
    var sx = W * 0.5;
    var sy = H * 0.56;
    var rad = (torpedoFire.angle - 90) * Math.PI / 180;
    var dirX = Math.cos(rad);
    var dirY = Math.sin(rad);
    // Project outward downward/sideways into the dark stage
    var endX = sx + dirX * (W * 0.34);
    var endY = sy + Math.max(0.28, Math.abs(dirY) * 0.55) * (H * 0.42);

    if (elapsed <= T_FLIGHT_END) {
      var fp = (elapsed - T_LOCK_END) / (T_FLIGHT_END - T_LOCK_END);
      var ease = fp * fp * (3 - 2 * fp);
      var tx = sx + (endX - sx) * ease;
      var ty = sy + (endY - sy) * ease;

      // Glowing cavitation trail
      var tailP = Math.max(0, ease - 0.28);
      var tailX = sx + (endX - sx) * tailP;
      var tailY = sy + (endY - sy) * tailP;
      var trailGrad = ctx.createLinearGradient(tailX, tailY, tx, ty);
      trailGrad.addColorStop(0, "rgba(56,189,248,0)");
      trailGrad.addColorStop(1, "rgba(224,242,254,0.88)");
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(tx, ty);
      ctx.strokeStyle = trailGrad;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Torpedo head glint
      ctx.beginPath();
      ctx.arc(tx, ty, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = "#f8fafc";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tx, ty, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(56,189,248,0.32)";
      ctx.fill();
    } else {
      var bp = (elapsed - T_FLIGHT_END) / (T_BLAST_END - T_FLIGHT_END);
      var alpha = Math.max(0, 1 - bp);
      var ringR = 8 + bp * 86;
      // Distant underwater concussion bloom
      var bGrad = ctx.createRadialGradient(endX, endY, 2, endX, endY, ringR * 0.75);
      bGrad.addColorStop(0, "rgba(248,250,252," + (alpha * 0.78).toFixed(2) + ")");
      bGrad.addColorStop(0.45, "rgba(56,189,248," + (alpha * 0.35).toFixed(2) + ")");
      bGrad.addColorStop(1, "rgba(15,23,42,0)");
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(endX, endY, ringR * 0.75, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(endX, endY, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(186,230,253," + (alpha * 0.65).toFixed(2) + ")";
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  function drawRadar(elapsed, timeFactor) {
    var cx = RW * 0.5;
    var cy = RH * 0.52;
    var maxR = 55;

    rctx.clearRect(0, 0, RW, RH);

    // Subtle dark background grid
    rctx.strokeStyle = "rgba(148,163,184,0.08)";
    rctx.lineWidth = 0.7;
    for (var g = 18; g < RW; g += 24) {
      rctx.beginPath(); rctx.moveTo(g, 0); rctx.lineTo(g, RH); rctx.stroke();
      rctx.beginPath(); rctx.moveTo(0, g); rctx.lineTo(RW, g); rctx.stroke();
    }

    // Concentric range rings
    for (var r = 1; r <= 4; r++) {
      rctx.beginPath();
      rctx.arc(cx, cy, (maxR / 4) * r, 0, Math.PI * 2);
      rctx.strokeStyle = r === 4 ? "rgba(148,163,184,0.34)" : "rgba(148,163,184,0.19)";
      rctx.lineWidth = 0.85;
      rctx.stroke();
    }

    // Radial directional spokes
    var spokeAngles = [-115, -35, 35, 115, 180];
    rctx.strokeStyle = "rgba(148,163,184,0.17)";
    rctx.lineWidth = 0.75;
    for (var sa = 0; sa < spokeAngles.length; sa++) {
      var rad = (spokeAngles[sa] - 90) * Math.PI / 180;
      rctx.beginPath();
      rctx.moveTo(cx, cy);
      rctx.lineTo(cx + Math.cos(rad) * maxR, cy + Math.sin(rad) * maxR);
      rctx.stroke();
    }

    // Sector labels
    rctx.fillStyle = "rgba(148,163,184,0.68)";
    rctx.font = "8px ui-monospace, SFMono-Regular, Menlo, monospace";
    rctx.textAlign = "center";
    rctx.fillText("L", cx - maxR - 5, cy - 14);
    rctx.fillText("R", cx + maxR + 5, cy - 14);
    rctx.fillText("Ls", cx - 34, cy + maxR + 8);
    rctx.fillText("Rs", cx + 34, cy + maxR + 8);

    if (radarDead) {
      for (var n = 0; n < 44; n++) {
        var ang = Math.random() * Math.PI * 2;
        var rr = Math.random() * maxR;
        rctx.fillStyle = Math.random() > 0.5 ? "rgba(239,68,68,0.45)" : "rgba(148,163,184,0.35)";
        rctx.fillRect(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, 2, 1.5);
      }
      rctx.fillStyle = "rgba(248,113,113,0.92)";
      rctx.font = "bold 8.5px ui-monospace, monospace";
      rctx.fillText("MẤT TÍN HIỆU", cx, cy + 3);
      return;
    }

    // Cardioid forward acoustic listening lobe
    rctx.save();
    rctx.translate(cx, cy);
    rctx.beginPath();
    var steps = 64;
    for (var k = 0; k <= steps; k++) {
      var theta = (k / steps) * Math.PI * 2;
      var rel = theta + Math.PI / 2;
      var pulse = 1 + Math.sin(elapsed * 0.002 * Math.max(0.2, timeFactor)) * 0.03;
      var lobeR = maxR * (0.48 + 0.48 * Math.cos(rel)) * pulse;
      if (lobeR < 8) lobeR = 8;
      var lx = Math.cos(theta) * lobeR;
      var ly = Math.sin(theta) * lobeR;
      if (k === 0) rctx.moveTo(lx, ly);
      else rctx.lineTo(lx, ly);
    }
    rctx.closePath();
    var lobeGrad = rctx.createRadialGradient(0, -maxR * 0.35, 4, 0, 0, maxR);
    lobeGrad.addColorStop(0, "rgba(59,130,246,0.34)");
    lobeGrad.addColorStop(1, "rgba(30,64,175,0.12)");
    rctx.fillStyle = lobeGrad;
    rctx.fill();
    rctx.strokeStyle = "rgba(56,189,248,0.82)";
    rctx.lineWidth = 1.25;
    rctx.stroke();

    // Rotating sonar sweep arm
    var sweepAng = ((elapsed * 0.0012 * Math.max(0.12, timeFactor)) % (Math.PI * 2)) - Math.PI / 2;
    rctx.beginPath();
    rctx.moveTo(0, 0);
    rctx.lineTo(Math.cos(sweepAng) * maxR, Math.sin(sweepAng) * maxR);
    rctx.strokeStyle = "rgba(125,211,252,0.42)";
    rctx.lineWidth = 1;
    rctx.stroke();
    rctx.restore();

    // Center vessel pip
    rctx.beginPath();
    rctx.arc(cx, cy, 2.3, 0, Math.PI * 2);
    rctx.fillStyle = "#f8fafc";
    rctx.fill();

    // Draw typed contacts (suppress target contact briefly after blast hit)
    var postBlast = torpedoFire && elapsed > T_FLIGHT_END + 180;
    for (var c = 0; c < contacts.length; c++) {
      var ct = contacts[c] || {};
      var deg = typeof ct.angle === "number" ? ct.angle : 0;
      var distNorm = typeof ct.dist === "number" ? Math.max(0.08, Math.min(0.95, ct.dist)) : 0.5;
      var radC = (deg - 90) * Math.PI / 180;
      var px = cx + Math.cos(radC) * (distNorm * maxR);
      var py = cy + Math.sin(radC) * (distNorm * maxR);
      var kind = (ct.kind || "unknown").toLowerCase();
      var pulseA = 0.55 + 0.45 * Math.sin(elapsed * 0.006 + c * 1.7);

      if (postBlast) {
        var angDiff = Math.abs(((deg - torpedoFire.angle + 540) % 360) - 180);
        if (angDiff < 16 && Math.abs(distNorm - torpedoFire.dist) < 0.16) {
          continue; // Target dispersed after torpedo detonation
        }
      }

      if (kind === "hostile") {
        rctx.beginPath();
        rctx.arc(px, py, 5.2, 0, Math.PI * 2);
        rctx.strokeStyle = "rgba(239,68,68," + (pulseA * 0.65).toFixed(2) + ")";
        rctx.lineWidth = 1;
        rctx.stroke();
        rctx.beginPath();
        rctx.arc(px, py, 2.7, 0, Math.PI * 2);
        rctx.fillStyle = "#ef4444";
        rctx.fill();
      } else if (kind === "vortex") {
        rctx.save();
        rctx.translate(px, py);
        rctx.rotate(elapsed * 0.004 * Math.max(0.15, timeFactor));
        rctx.strokeStyle = "rgba(56,189,248,0.88)";
        rctx.lineWidth = 1.1;
        rctx.beginPath();
        rctx.arc(0, 0, 4.4, 0, Math.PI * 1.35);
        rctx.stroke();
        rctx.beginPath();
        rctx.arc(0, 0, 2.1, Math.PI, Math.PI * 2.35);
        rctx.stroke();
        rctx.restore();
      } else if (kind === "hazard") {
        rctx.save();
        rctx.translate(px, py);
        rctx.rotate(Math.PI / 4);
        rctx.fillStyle = "rgba(245,158,11,0.92)";
        rctx.fillRect(-2.6, -2.6, 5.2, 5.2);
        rctx.restore();
      } else if (kind === "wreck") {
        rctx.fillStyle = "rgba(148,163,184,0.9)";
        rctx.fillRect(px - 2.5, py - 2.5, 5, 5);
      } else {
        rctx.beginPath();
        rctx.arc(px, py, 2.4, 0, Math.PI * 2);
        rctx.fillStyle = "rgba(226,232,240," + pulseA.toFixed(2) + ")";
        rctx.fill();
      }
    }

    // =======================================================================
    // TORPEDO TARGETING -> LAUNCH -> IMPACT ANIMATION ON RADAR
    // =======================================================================
    if (torpedoFire && elapsed <= T_BLAST_END + 250) {
      var tRad = (torpedoFire.angle - 90) * Math.PI / 180;
      var tx = cx + Math.cos(tRad) * (torpedoFire.dist * maxR);
      var ty = cy + Math.sin(tRad) * (torpedoFire.dist * maxR);

      if (elapsed <= T_LOCK_END) {
        // Phase 1: Converging targeting brackets + dashed bearing line
        var lp = elapsed / T_LOCK_END;
        var brkR = 17 - 10 * Math.min(1, lp * 1.25);
        var brkRot = (1 - Math.min(1, lp * 1.15)) * 0.75;
        var locked = lp > 0.72;
        var col = locked ? "#ef4444" : "#f59e0b";

        rctx.save();
        rctx.setLineDash([3, 3]);
        rctx.beginPath();
        rctx.moveTo(cx, cy);
        rctx.lineTo(tx, ty);
        rctx.strokeStyle = locked ? "rgba(239,68,68,0.68)" : "rgba(245,158,11,0.45)";
        rctx.lineWidth = 1;
        rctx.stroke();
        rctx.setLineDash([]);

        rctx.translate(tx, ty);
        rctx.rotate(brkRot);
        rctx.strokeStyle = col;
        rctx.lineWidth = 1.4;
        var corner = 4;
        // 4 targeting corner brackets
        var dirs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        for (var di = 0; di < dirs.length; di++) {
          var sx = dirs[di][0], sy = dirs[di][1];
          rctx.beginPath();
          rctx.moveTo(sx * brkR, sy * (brkR - corner));
          rctx.lineTo(sx * brkR, sy * brkR);
          rctx.lineTo(sx * (brkR - corner), sy * brkR);
          rctx.stroke();
        }
        rctx.restore();

        if (radarStatEl) {
          radarStatEl.className = "ab-rf-stat lock-txt";
          radarStatEl.textContent = locked ? "TARGET LOCKED" : "LOCKING...";
        }
      } else if (elapsed <= T_FLIGHT_END) {
        // Phase 2: Torpedo streaks from center to locked target
        var fp = (elapsed - T_LOCK_END) / (T_FLIGHT_END - T_LOCK_END);
        var mx = cx + (tx - cx) * fp;
        var my = cy + (ty - cy) * fp;

        // Locked red bracket holds on target
        rctx.save();
        rctx.translate(tx, ty);
        rctx.strokeStyle = "rgba(239,68,68,0.85)";
        rctx.lineWidth = 1.2;
        var br = 7;
        var d2 = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        for (var j = 0; j < d2.length; j++) {
          var ax = d2[j][0], ay = d2[j][1];
          rctx.beginPath();
          rctx.moveTo(ax * br, ay * (br - 3.5));
          rctx.lineTo(ax * br, ay * br);
          rctx.lineTo(ax * (br - 3.5), ay * br);
          rctx.stroke();
        }
        rctx.restore();

        // Torpedo wake + nose
        rctx.beginPath();
        rctx.moveTo(cx + (tx - cx) * Math.max(0, fp - 0.35), cy + (ty - cy) * Math.max(0, fp - 0.35));
        rctx.lineTo(mx, my);
        rctx.strokeStyle = "rgba(125,211,252,0.9)";
        rctx.lineWidth = 1.8;
        rctx.stroke();

        rctx.beginPath();
        rctx.arc(mx, my, 2.5, 0, Math.PI * 2);
        rctx.fillStyle = "#ffffff";
        rctx.fill();

        if (radarStatEl) {
          radarStatEl.className = "ab-rf-stat lock-txt";
          radarStatEl.textContent = "TORPEDO AWAY";
        }
      } else if (elapsed <= T_BLAST_END) {
        // Phase 3: Detonation flash & expanding acoustic shockwave rings
        var bp = (elapsed - T_FLIGHT_END) / (T_BLAST_END - T_FLIGHT_END);
        var fade = Math.max(0, 1 - bp);
        var wave1 = 4 + bp * 34;
        var wave2 = Math.max(0, (bp - 0.16) * 28);

        rctx.beginPath();
        rctx.arc(tx, ty, 6 * fade + 1.5, 0, Math.PI * 2);
        rctx.fillStyle = "rgba(254,240,138," + (fade * 0.92).toFixed(2) + ")";
        rctx.fill();

        rctx.beginPath();
        rctx.arc(tx, ty, wave1, 0, Math.PI * 2);
        rctx.strokeStyle = "rgba(248,113,113," + (fade * 0.9).toFixed(2) + ")";
        rctx.lineWidth = 1.8;
        rctx.stroke();

        if (wave2 > 0) {
          rctx.beginPath();
          rctx.arc(tx, ty, wave2, 0, Math.PI * 2);
          rctx.strokeStyle = "rgba(125,211,252," + (fade * 0.72).toFixed(2) + ")";
          rctx.lineWidth = 1.1;
          rctx.stroke();
        }

        if (radarStatEl) {
          radarStatEl.className = "ab-rf-stat lock-txt";
          radarStatEl.textContent = "IMPACT";
        }
      } else if (radarStatEl) {
        radarStatEl.className = "ab-rf-stat";
        radarStatEl.textContent = defaultEchoLabel;
      }
    }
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
      rulerOffset = (rulerOffset + dir * bell * 2.8 + 72) % 72;
    } else {
      rulerOffset = (rulerOffset + 0.04 * timeFactor + 72) % 72;
    }
    rulerTrack.style.transform = "translateY(" + (-rulerOffset).toFixed(2) + "px)";

    var sinkY = moving ? (-16 * dir + (20 * dir) * eased) : (4 * dir);
    var swayY = Math.sin(elapsed * 0.0014 * Math.max(0.15, timeFactor)) * (3.0 * Math.max(0.25, timeFactor));
    var tilt = moving ? (dir * bell * 3.2) : (Math.sin(elapsed * 0.0009 * Math.max(0.15, timeFactor)) * 0.9);
    subWrap.style.transform = "translate3d(0," + (sinkY + swayY).toFixed(2) + "px,0) rotate(" + tilt.toFixed(2) + "deg)";

    // Brief tactile tremor on torpedo shockwave impact
    if (torpedoFire && elapsed >= T_FLIGHT_END && elapsed <= T_FLIGHT_END + 380) {
      var decay = 1 - (elapsed - T_FLIGHT_END) / 380;
      var shX = (Math.random() - 0.5) * 5.2 * decay;
      var shY = (Math.random() - 0.5) * 4.4 * decay;
      wrap.style.transform = "translate3d(" + shX.toFixed(1) + "px," + shY.toFixed(1) + "px,0)";
    } else if (wrap.style.transform) {
      wrap.style.transform = "";
    }

    // Optional exterior camera flash strobe (e.g. taking a dark-water photo)
    if (cameraFlash && flashEl) {
      if (elapsed >= 320 && elapsed <= 580) {
        var fp2 = (elapsed - 320) / 260;
        flashEl.style.opacity = (Math.sin(fp2 * Math.PI) * 0.72).toFixed(2);
      } else {
        flashEl.style.opacity = "0";
      }
    }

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
          bb.x = W * 0.5 + (Math.random() - 0.5) * 54;
        }
        ctx.beginPath();
        ctx.arc(bb.x, bb.y, bb.r, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(186,230,253," + (bb.a * bell).toFixed(2) + ")";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    drawStageTorpedo(elapsed);
    drawRadar(elapsed, timeFactor);

    if (document.body.contains(wrap)) {
      requestAnimationFrame(frame);
    }
  }

  requestAnimationFrame(frame);
})();
