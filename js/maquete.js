/* Vetre Fly, maquete da plataforma (ilustração). Planta, imagens e relatório de um condomínio de exemplo. Sem dependências. */
(function () {
  "use strict";
  var root = document.documentElement;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  var mqR = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var rm = mqR.matches;
  function aplicaRm() { rm = mqR.matches; root.classList.toggle("rm", rm); }
  aplicaRm();
  if (mqR.addEventListener) mqR.addEventListener("change", function () { aplicaRm(); if (rm) { pararVoo(); pararVis(); snapProg(); } });

  /* ---------- Dados de exemplo (sem números) ---------- */
  var DATAS = ["10/03", "24/03", "07/04", "21/04", "05/05"];
  var EST = [
    [1, 2, 3, 4, 4], [1, 2, 3, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 3],
    [0, 1, 2, 2, 3], [0, 0, 1, 2, 3], [0, 0, 1, 2, 2], [0, 0, 0, 1, 2]
  ];
  var AREAS = [
    { nome: "Via interna", est: [0, 1, 1, 1, 1], tx: ["Marcada", "Pronta"], x: 600, y: 266 },
    { nome: "Portaria", est: [0, 1, 1, 2, 2], tx: ["Marcada", "Em obra", "Pronta"], x: 57, y: 250 },
    { nome: "Praça", est: [0, 0, 0, 1, 2], tx: ["Marcada", "Delineada", "Com plantio"], x: 750, y: 250 }
  ];
  var LX = [120, 265, 410, 555];
  var CASAS = [];
  (function () {
    for (var i = 0; i < 8; i++) {
      var top = i < 4, lx = LX[i % 4];
      CASAS.push({ i: i, top: top, lx: lx, ly: top ? 55 : 295, fx: lx + 20, fy: top ? 119 : 315 });
    }
  })();
  function dataTxt(v) { return "Visita " + (v + 1) + " · " + DATAS[v] + " (exemplo)"; }

  var vis = 0, aba = 0;

  /* ---------- Visitas: controle ---------- */
  var vsel = $("#vsel"), vplay = $("#vplay");
  var vtimer = null;
  vsel.innerHTML = DATAS.map(function (d, i) {
    return '<button type="button" role="radio" aria-checked="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '" data-v="' + i + '"><b>Visita ' + (i + 1) + '</b><span class="dt">' + d + '</span></button>';
  }).join("");
  var vbtns = $$("button", vsel);
  vbtns.forEach(function (b, i) {
    b.addEventListener("click", function () { pararVis(); pararVoo(); setVisit(i); });
    b.addEventListener("keydown", function (e) {
      var n = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % vbtns.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i + vbtns.length - 1) % vbtns.length;
      else if (e.key === "Home") n = 0; else if (e.key === "End") n = vbtns.length - 1;
      if (n !== null) { e.preventDefault(); pararVis(); pararVoo(); setVisit(n); vbtns[n].focus(); }
    });
  });
  function rotuloPlay(el, tocando, a, b) {
    $("span", el).textContent = tocando ? b : a;
    $("use", el).setAttribute("href", tocando ? "#i-pause" : "#i-play");
    el.setAttribute("aria-pressed", tocando ? "true" : "false");
  }
  function pararVis() { if (vtimer) { clearInterval(vtimer); vtimer = null; } rotuloPlay(vplay, false, "Reproduzir visitas", "Pausar"); }
  vplay.addEventListener("click", function () {
    if (vtimer) { pararVis(); return; }
    pararVoo();
    if (vis >= DATAS.length - 1) setVisit(0);
    rotuloPlay(vplay, true, "Reproduzir visitas", "Pausar");
    vtimer = setInterval(function () {
      if (vis >= DATAS.length - 1) { pararVis(); return; }
      setVisit(vis + 1);
      if (vis >= DATAS.length - 1) pararVis();
    }, 2400);
  });

  /* ---------- Mapa de fotos (planta neutra, só pontos de foto) ---------- */
  var planta = $("#planta"), legUl = $("#leg"), prev = $("#prev"), prevT = $("#prevT"), prevK = $("#prevK"), prevB = $("#prevB");
  var PIN = "M0 0L-10 -20A12 12 0 1 1 10 -20Z";
  /* pontos de foto de exemplo: a = 0 de cima, 1 oblíqua, 4 foto 360° (p = ponto) */
  var FP = {
    a: { x: 400, y: 48, a: 0, n: "De cima" },
    b: { x: 92, y: 150, a: 1, n: "Oblíqua, lado oeste", cam: { yaw: -35, pitch: 38, zoom: 1.7, cx: 260, cy: 160 } },
    c: { x: 708, y: 420, a: 1, n: "Oblíqua, lado leste", cam: { yaw: 35, pitch: 38, zoom: 1.7, cx: 560, cy: 350 } },
    p0: { x: 57, y: 250, a: 4, p: 0, n: "360°, portaria" },
    p1: { x: 400, y: 250, a: 4, p: 1, n: "360°, via interna" },
    p2: { x: 750, y: 250, a: 4, p: 2, n: "360°, praça" }
  };
  var VP = [["a", "p0", "b"], ["a", "p0", "p1", "c"], ["a", "p1", "b", "c"], ["a", "p1", "p2", "b", "c"], ["a", "p0", "p1", "p2", "b", "c"]];
  var selP = "a";
  function buildPlanta() {
    var s = '<title id="pl-t">Mapa de fotos: planta ilustrada de um condomínio de exemplo</title><desc id="pl-d">Planta neutra com oito casas iguais em duas quadras, via interna, praça e portaria. Pinos amarelos mostram de onde foram feitas as fotos na visita escolhida.</desc>';
    s += '<rect width="800" height="500" fill="#F0F4FA"/>';
    s += '<rect x="95" y="215" width="610" height="70" fill="#C8D8F0" stroke="#2B4F8A" stroke-width="1.6"/><path d="M110 250H690" stroke="#fff" stroke-width="2.4" stroke-dasharray="14 10" fill="none"/>';
    s += '<rect x="22" y="228" width="70" height="44" fill="#fff" stroke="#1A3461" stroke-width="2"/><path d="M22 250H92" stroke="#2B4F8A" stroke-width="1.2"/><path d="M100 222V246" stroke="#0D1F3C" stroke-width="3"/>';
    s += '<rect x="712" y="175" width="76" height="150" fill="#C8D8F0" stroke="#2B4F8A" stroke-width="1.6"/><circle cx="750" cy="250" r="26" fill="none" stroke="#fff" stroke-width="2"/>';
    [[730, 198], [772, 198], [730, 302], [772, 302], [750, 250]].forEach(function (t) { s += '<circle cx="' + t[0] + '" cy="' + t[1] + '" r="' + (t[0] === 750 ? 12 : 11) + '" fill="rgba(74,114,176,.3)" stroke="#2B4F8A" stroke-width="1.2"/>'; });
    CASAS.forEach(function (c) {
      var x = c.fx, y = c.fy;
      s += '<rect x="' + c.lx + '" y="' + c.ly + '" width="130" height="150" fill="none" stroke="#4A72B0" stroke-width="1.2" stroke-dasharray="6 5"/>';
      s += '<rect x="' + x + '" y="' + y + '" width="90" height="66" fill="#fff" stroke="#1A3461" stroke-width="2"/><path d="M' + x + ' ' + (y + 33) + 'H' + (x + 90) + '" stroke="#2B4F8A" stroke-width="1.2" fill="none"/>';
    });
    s += '<g class="rot" aria-hidden="true"><text x="300" y="241" text-anchor="middle">Via interna</text><text x="57" y="296" text-anchor="middle">Portaria</text><text x="750" y="346" text-anchor="middle">Praça</text></g>';
    s += '<g id="pins"></g>';
    planta.innerHTML = s;
    $("#pins", planta).addEventListener("click", function (e) { var g = e.target.closest(".pk"); if (g) escolhe(g.getAttribute("data-id")); });
    $("#pins", planta).addEventListener("keydown", function (e) {
      var g = e.target.closest ? e.target.closest(".pk") : null;
      if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); escolhe(g.getAttribute("data-id")); }
    });
  }
  function mapaAtualiza() {
    var ids = VP[vis];
    if (ids.indexOf(selP) < 0) selP = ids[0];
    $("#pins", planta).innerHTML = ids.map(function (id, i) {
      var p = FP[id];
      return '<g class="pk' + (id === selP ? " sel" : "") + '" data-id="' + id + '" role="button" tabindex="0" aria-label="Foto: ' + p.n + '. Abrir" aria-pressed="' + (id === selP) + '" transform="translate(' + p.x + " " + p.y + ')"><circle cy="-16" r="28" fill="transparent"/><g class="pin" style="animation-delay:' + (i * 70) + 'ms"><path d="' + PIN + '" fill="#FFC400" stroke="#0D1F3C" stroke-width="1.6" stroke-linejoin="round"/><circle cy="-26.6" r="4.4" fill="#0D1F3C"/></g><circle class="anel" cy="-26.6" r="19" fill="none" stroke="#0D1F3C" stroke-width="3"/></g>';
    }).join("");
    pintaPrev();
  }
  function camDe(id, W, H) {
    var p = FP[id];
    if (p.a === 4) return mkPano(W, H, { p: p.p, yaw: PYAW[p.p], pitch: -20, zoom: 1 });
    return mkCam(p.a === 0 ? { yaw: 0, pitch: 90, zoom: 1, cx: 400, cy: 250 } : p.cam, W, H);
  }
  function pintaPrev() {
    var p = FP[selP];
    thumb(prev, camDe(selP, 480, 300), 480, 300);
    prevK.textContent = dataTxt(vis);
    prevT.textContent = p.n;
  }
  function escolhe(id) { selP = id; mapaAtualiza(); var g = $('#pins [data-id="' + id + '"]', planta); if (g) g.focus(); }
  prevB.addEventListener("click", function () {
    var p = FP[selP];
    abre(1);
    pararVoo();
    if (p.a === 4) { setPonto(p.p); ang = 4; tw = null; }
    else if (p.a === 0) { paraPreset(0, 0); }
    else { cam = copia(p.cam); ang = 1; tw = null; }
    legenda(); need();
    var t = $("#t-fotos"); if (t) t.focus();
  });
  legUl.innerHTML = '<li><svg class="pinl" viewBox="-12 -34 24 36" aria-hidden="true" focusable="false"><path d="' + PIN + '" fill="#FFC400" stroke="#0D1F3C" stroke-width="2"/><circle cy="-26.6" r="4.4" fill="#0D1F3C"/></svg>Pino: de onde foram feitas as fotos nesta visita. Clique num pino para ver a foto.</li>';
  $("#pl-leg").textContent = "As imagens mostram a evolução da obra como um todo. Os pontos indicam de onde as fotos foram feitas.";

  /* ---------- Relatório ilustrado (só fotos e observações gerais) ---------- */
  var OBS = [
    "Primeiro voo do acompanhamento: ponto de partida para as próximas comparações.",
    "A obra aparece em mais pontos do terreno do que na visita anterior.",
    "As construções ganham volume nas imagens, em comparação com a visita anterior.",
    "Coberturas e áreas comuns aparecem com mais clareza.",
    "Visão geral mais completa do condomínio nesta visita."
  ];
  function renderRel() {
    $("#rp-m").textContent = dataTxt(vis) + ". Datas de exemplo.";
    var ids = VP[vis];
    $("#rp-im").innerHTML = ids.map(function (id, i) {
      return '<figure><svg id="rth' + i + '" viewBox="0 0 320 200" role="img" aria-label="Ilustração: ' + FP[id].n + '" focusable="false"></svg><figcaption>' + FP[id].n + " · ilustração</figcaption></figure>";
    }).join("");
    ids.forEach(function (id, i) { thumb($("#rth" + i), camDe(id, 320, 200), 320, 200); });
    $("#rp-o").textContent = OBS[vis];
  }

  /* ---------- Cena em perspectiva (projeção própria, SVG) ---------- */
  var cenaV = $("#cenaV"), fv = $("#fv"), fcap = $("#fcap"), tagiT = $("#tagiT"), dica = $("#dica");
  cenaV.insertAdjacentHTML("beforeend", '<rect id="bg" width="960" height="540" fill="#0D1F3C"/><g id="sc"></g>');
  var bg = $("#bg", cenaV), scG = $("#sc", cenaV);
  var VW = 960, VH = 540;
  var PRESETS = [
    { yaw: 0, pitch: 90, zoom: 1, cx: 400, cy: 250 },
    { yaw: -35, pitch: 38, zoom: 1.15, cx: 400, cy: 250 }
  ];
  var NANG = ["De cima", "Oblíqua", "", "", "360°"];
  var PONTOS = [{ n: "Portaria", x: 57, y: 250 }, { n: "Via interna", x: 400, y: 250 }, { n: "Praça", x: 750, y: 250 }];
  var PYAW = [90, 90, 270], PZ = 120;
  var pano = { p: 1, yaw: 90, pitch: -20, zoom: 1, auto: false };
  function pm() { return ang === 4; }
  var cam = copia(PRESETS[0]), ang = 0, tw = null;
  function copia(o) { return { yaw: o.yaw, pitch: o.pitch, zoom: o.zoom, cx: o.cx, cy: o.cy }; }

  function mkCam(c, W, H) {
    var th = c.yaw * Math.PI / 180, ph = clamp(c.pitch, 10, 90) * Math.PI / 180;
    return { ct: Math.cos(th), st: Math.sin(th), sp: Math.sin(ph), cp: Math.cos(ph), s: Math.min(W / 860, H / 560) * c.zoom, cx: c.cx, cy: c.cy, W: W, H: H };
  }
  function pc(k, x, y, z) {
    var dx = x - k.C[0], dy = y - k.C[1], dz = z - k.C[2];
    return [dx * k.R[0] + dy * k.R[1], dx * k.U[0] + dy * k.U[1] + dz * k.U[2], dx * k.F[0] + dy * k.F[1] + dz * k.F[2]];
  }
  function sp2(k, q) { return [k.W / 2 + k.f * q[0] / q[2], k.H / 2 - k.f * q[1] / q[2]]; }
  function clipPoly(qs) {
    var out = [], i, a, b, t, n = qs.length;
    for (i = 0; i < n; i++) {
      a = qs[i]; b = qs[(i + 1) % n];
      if (a[2] >= 2) out.push(a);
      if ((a[2] >= 2) !== (b[2] >= 2)) { t = (2 - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 2]); }
    }
    return out;
  }
  function dep(k, x, y, z) {
    if (k.persp) { var dx = x - k.C[0], dy = y - k.C[1], dz = z - k.C[2]; return -Math.sqrt(dx * dx + dy * dy + dz * dz); }
    return pr(k, x, y, z)[2];
  }
  function pr(k, x, y, z) {
    if (k.persp) { var q = pc(k, x, y, z); if (q[2] < 2) return null; var sc = sp2(k, q); return [sc[0], sc[1], -q[2], k.f / q[2]]; }
    var dx = x - k.cx, dy = y - k.cy, xr = dx * k.ct - dy * k.st, yr = dx * k.st + dy * k.ct;
    return [k.W / 2 + xr * k.s, k.H / 2 + (yr * k.sp - (z - 14) * k.cp) * k.s, yr * k.cp + z * k.sp, k.s];
  }
  function visf(k, n, p) {
    if (k.persp) return (k.C[0] - p[0]) * n[0] + (k.C[1] - p[1]) * n[1] + (k.C[2] - p[2]) * n[2] > 0.001;
    return (n[0] * k.st + n[1] * k.ct) * k.cp + n[2] * k.sp > 0.001; }
  function lit(n) { return -0.5 * n[0] - 0.45 * n[1] + 0.74 * n[2]; }
  function nrm(a) { var l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); return [a[0] / l, a[1] / l, a[2] / l]; }
  function f1(n) { return n.toFixed(1); }
  function ptsStr(k, pts) {
    var a = [], i, q;
    if (k.persp) {
      var qs = [];
      for (i = 0; i < pts.length; i++) qs.push(pc(k, pts[i][0], pts[i][1], pts[i][2]));
      qs = clipPoly(qs);
      if (qs.length < 3) return null;
      for (i = 0; i < qs.length; i++) { q = sp2(k, qs[i]); a.push(f1(q[0]) + "," + f1(q[1])); }
      return a.join(" ");
    }
    for (i = 0; i < pts.length; i++) { q = pr(k, pts[i][0], pts[i][1], pts[i][2]); a.push(f1(q[0]) + "," + f1(q[1])); }
    return a.join(" ");
  }
  function P(k, pts, fill, op, stroke, sw, dash) {
    var a = ptsStr(k, pts);
    if (a === null) return "";
    return '<polygon points="' + a + '" fill="' + fill + '"' + (op < 1 ? ' fill-opacity="' + op.toFixed(2) + '"' : "") + ' stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + "/>";
  }
  function L(k, pts, stroke, sw, op, dash) {
    var i, q, out = "", at = ' fill="none" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-opacity="' + op.toFixed(2) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : "");
    if (k.persp) {
      for (i = 0; i < pts.length - 1; i++) {
        var a = pc(k, pts[i][0], pts[i][1], pts[i][2]), b = pc(k, pts[i + 1][0], pts[i + 1][1], pts[i + 1][2]), t;
        if (a[2] < 2 && b[2] < 2) continue;
        if (a[2] < 2) { t = (2 - a[2]) / (b[2] - a[2]); a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 2]; }
        else if (b[2] < 2) { t = (2 - a[2]) / (b[2] - a[2]); b = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 2]; }
        var s1 = sp2(k, a), s2 = sp2(k, b);
        out += '<polyline points="' + f1(s1[0]) + "," + f1(s1[1]) + " " + f1(s2[0]) + "," + f1(s2[1]) + '"' + at + "/>";
      }
      return out;
    }
    var a2 = [];
    for (i = 0; i < pts.length; i++) { q = pr(k, pts[i][0], pts[i][1], pts[i][2]); a2.push(f1(q[0]) + "," + f1(q[1])); }
    return '<polyline points="' + a2.join(" ") + '"' + at + "/>";
  }
  function paredes(k, x0, y0, x1, y1, h, aberto, inn, out) {
    var w = [[[x0, y0], [x1, y0], [0, -1, 0]], [[x1, y0], [x1, y1], [1, 0, 0]], [[x1, y1], [x0, y1], [0, 1, 0]], [[x0, y1], [x0, y0], [-1, 0, 0]]];
    w.forEach(function (e) {
      var a = e[0], b = e[1], n = e[2], pts = [[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], h], [a[0], a[1], h]];
      if (visf(k, n, [a[0], a[1], 0])) out.push(P(k, pts, lit(n) > 0.3 ? "#F0F4FA" : "#C8D8F0", 1, "#0D1F3C", 0.8));
      else if (aberto) inn.push(P(k, pts, "#C8D8F0", 0.6, "#2B4F8A", 0.6));
    });
  }
  function estacas(k, pts, a) {
    var s = "";
    pts.forEach(function (p) {
      var b = pr(k, p[0], p[1], 0), t = pr(k, p[0], p[1], 11);
      if (!b || !t) return;
      s += '<line x1="' + f1(b[0]) + '" y1="' + f1(b[1]) + '" x2="' + f1(t[0]) + '" y2="' + f1(t[1]) + '" stroke="#FFC400" stroke-width="2" stroke-opacity="' + a.toFixed(2) + '"/><circle cx="' + f1(t[0]) + '" cy="' + f1(t[1]) + '" r="2.6" fill="#FFC400" fill-opacity="' + a.toFixed(2) + '"/>';
    });
    return s;
  }
  function casaS(k, c, p) {
    var x0 = c.fx, x1 = x0 + 90, y0 = c.fy, y1 = y0 + 66, ym = (y0 + y1) / 2;
    var f = clamp(p, 0, 1), hw = 26 * clamp(p - 1, 0, 1), rr = clamp(p - 2, 0, 1), d = clamp(p - 3, 0, 1);
    var o = [], inn = [], out = [];
    if (f < 1) o.push(estacas(k, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 1 - f));
    if (f > 0) {
      o.push(P(k, [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], "#4A72B0", 0.55 * f, "#C8D8F0", 1));
      if (hw < 1) o.push(L(k, [[x0 + 30, y0, 0], [x0 + 30, y1, 0]], "#C8D8F0", 0.7, f) + L(k, [[x0 + 60, y0, 0], [x0 + 60, y1, 0]], "#C8D8F0", 0.7, f) + L(k, [[x0, ym, 0], [x1, ym, 0]], "#C8D8F0", 0.7, f));
    }
    if (hw > 0.5) {
      paredes(k, x0, y0, x1, y1, hw, rr < 0.02, inn, out);
      o = o.concat(inn);
      if (rr < 0.02) {
        var hp = hw * 0.85;
        o.push(P(k, [[x0 + 45, y0, 0], [x0 + 45, y0 + 40, 0], [x0 + 45, y0 + 40, hp], [x0 + 45, y0, hp]], "#F0F4FA", 0.9, "#0D1F3C", 0.7));
        o.push(P(k, [[x0, y0 + 40, 0], [x0 + 45, y0 + 40, 0], [x0 + 45, y0 + 40, hp], [x0, y0 + 40, hp]], "#F0F4FA", 0.9, "#0D1F3C", 0.7));
      }
      o = o.concat(out);
      if (rr > 0.02) {
        var zr = hw + 16 * rr, run = ym - (y0 - 5), gE = [1, 0, 0], gW = [-1, 0, 0];
        if (visf(k, gE, [x1, ym, hw])) o.push(P(k, [[x1, y0, hw], [x1, y1, hw], [x1, ym, zr]], "#C8D8F0", 1, "#0D1F3C", 0.8));
        if (visf(k, gW, [x0, ym, hw])) o.push(P(k, [[x0, y1, hw], [x0, y0, hw], [x0, ym, zr]], "#F0F4FA", 1, "#0D1F3C", 0.8));
        var nN = nrm([0, -16 * rr, run]), nS = nrm([0, 16 * rr, run]);
        var sl = [
          [[[x0 - 5, y0 - 5, hw], [x1 + 5, y0 - 5, hw], [x1 + 5, ym, zr], [x0 - 5, ym, zr]], nN],
          [[[x1 + 5, y1 + 5, hw], [x0 - 5, y1 + 5, hw], [x0 - 5, ym, zr], [x1 + 5, ym, zr]], nS]
        ];
        sl.forEach(function (e) { if (visf(k, e[1], e[0][0])) o.push(P(k, e[0], lit(e[1]) > 0.7 ? "#4A72B0" : "#2B4F8A", 1, "#0D1F3C", 0.9)); });
      }
      if (d > 0.02) {
        var yf = c.top ? y1 : y0, nf = c.top ? [0, 1, 0] : [0, -1, 0], e = c.top ? 0.4 : -0.4, xc = x0 + 45;
        if (visf(k, nf, [xc, yf, 0])) {
          o.push(P(k, [[xc - 6, yf + e, 0], [xc + 6, yf + e, 0], [xc + 6, yf + e, 17], [xc - 6, yf + e, 17]], "#0D1F3C", d, "#0D1F3C", 0.6));
          o.push(P(k, [[x0 + 10, yf + e, 8], [x0 + 26, yf + e, 8], [x0 + 26, yf + e, 19], [x0 + 10, yf + e, 19]], "#4A72B0", d, "#0D1F3C", 0.6));
          o.push(P(k, [[x1 - 26, yf + e, 8], [x1 - 10, yf + e, 8], [x1 - 10, yf + e, 19], [x1 - 26, yf + e, 19]], "#4A72B0", d, "#0D1F3C", 0.6));
        }
      }
    }
    return o.join("");
  }
  function arvore(k, x, y, r, a) {
    var b = pr(k, x, y, 0), t = pr(k, x, y, 15 + r * 0.6);
    if (!b || !t) return "";
    var rr = r * b[3];
    return '<line x1="' + f1(b[0]) + '" y1="' + f1(b[1]) + '" x2="' + f1(t[0]) + '" y2="' + f1(t[1]) + '" stroke="#4A72B0" stroke-width="1.6" stroke-opacity="' + a.toFixed(2) + '"/><circle cx="' + f1(t[0]) + '" cy="' + f1(t[1] - rr * 0.3) + '" r="' + f1(rr) + '" fill="#2B4F8A" fill-opacity="' + (0.85 * a).toFixed(2) + '" stroke="#C8D8F0" stroke-width="0.9" stroke-opacity="' + a.toFixed(2) + '"/>';
  }
  /* pg: [8 casas, via, portaria, praça] como números fracionários */
  function cenaStr(k, pg) {
    var g = [], obs = [];
    var G0 = k.persp ? -2500 : -40, G1 = k.persp ? 3300 : 840, G2 = k.persp ? 3000 : 540;
    g.push(P(k, [[G0, G0, 0], [G1, G0, 0], [G1, G2, 0], [G0, G2, 0]], "#1A3461", 1, "#2B4F8A", 1));
    CASAS.forEach(function (c) { g.push(P(k, [[c.lx, c.ly, 0], [c.lx + 130, c.ly, 0], [c.lx + 130, c.ly + 150, 0], [c.lx, c.ly + 150, 0]], "#4A72B0", 0.1, "#4A72B0", 0.8, "4 4")); });
    var va = clamp(pg[8], 0, 1);
    g.push(P(k, [[95, 215, 0], [705, 215, 0], [705, 285, 0], [95, 285, 0]], "#2B4F8A", va, "#4A72B0", 0.9, "5 4"));
    g.push(L(k, [[110, 250, 0], [690, 250, 0]], "#C8D8F0", 1, 0.7 * va, "9 7"));
    var ra = clamp(pg[10], 0, 1);
    g.push(P(k, [[712, 175, 0], [788, 175, 0], [788, 325, 0], [712, 325, 0]], "#2B4F8A", ra, "#4A72B0", 0.9, "5 4"));
    CASAS.forEach(function (c, i) {
      var d = clamp(pg[i] - 3, 0, 1);
      if (d > 0.02) { var yA = c.top ? c.fy + 66 : 285, yB = c.top ? 215 : c.fy; g.push(P(k, [[c.fx + 40, yA, 0], [c.fx + 50, yA, 0], [c.fx + 50, yB, 0], [c.fx + 40, yB, 0]], "#C8D8F0", 0.8 * d, "#C8D8F0", 0.5)); }
    });
    CASAS.forEach(function (c, i) {
      var cx = c.fx + 45, cy = c.fy + 33;
      obs.push({ d: dep(k, cx, cy, 0), s: casaS(k, c, pg[i]) });
      var d = clamp(pg[i] - 3, 0, 1);
      if (d > 0.02) {
        var ty = c.top ? c.ly + 24 : c.ly + 126;
        obs.push({ d: dep(k, c.lx + 24, ty, 0), s: arvore(k, c.lx + 24, ty, 10, d) });
        obs.push({ d: dep(k, c.lx + 106, ty, 0), s: arvore(k, c.lx + 106, ty, 10, d) });
      }
    });
    // portaria
    var pp = pg[9], ph = 18 * clamp(pp, 0, 1), pi = [], po = [];
    if (pp < 1) pi.push(estacas(k, [[22, 228], [92, 228], [92, 272], [22, 272]], 1 - clamp(pp, 0, 1)));
    if (ph > 0.5) { paredes(k, 22, 228, 92, 272, ph, pp < 1.02, pi, po); pi = pi.concat(po); }
    if (pp > 1.02) { var rz = 18 + 4 * clamp(pp - 1, 0, 1); pi.push(P(k, [[17, 223, rz], [97, 223, rz], [97, 277, rz], [17, 277, rz]], "#4A72B0", 1, "#0D1F3C", 0.9)); }
    obs.push({ d: dep(k, 57, 250, 0), s: pi.join("") });
    // praça: árvores
    var pa = clamp(pg[10] - 1, 0, 1);
    if (pa > 0.02) [[730, 198], [772, 198], [730, 302], [772, 302], [750, 250]].forEach(function (t) { obs.push({ d: dep(k, t[0], t[1], 0), s: arvore(k, t[0], t[1], t[0] === 750 ? 13 : 11, pa) }); });
    obs.sort(function (a, b) { return a.d - b.d; });
    return g.join("") + obs.map(function (o) { return o.s; }).join("");
  }

  /* progresso (0 a 4 nas casas) com transição suave entre visitas */
  var prog = [], tgt = [];
  function alvo(v) { var t = []; CASAS.forEach(function (c) { t.push(EST[c.i][v]); }); AREAS.forEach(function (a) { t.push(a.est[v]); }); return t; }
  tgt = alvo(0); prog = tgt.slice();
  function snapProg() { prog = tgt.slice(); need(); }

  function mkPano(W, H, o) {
    o = o || pano;
    var ps = PONTOS[o.p], y = o.yaw * Math.PI / 180, ph = o.pitch * Math.PI / 180;
    var sy = Math.sin(y), cy = Math.cos(y), sf = Math.sin(ph), cf = Math.cos(ph);
    return { persp: true, C: [ps.x, ps.y, PZ], F: [sy * cf, -cy * cf, sf], R: [cy, sy, 0], U: [-sy * sf, cy * sf, cf], f: W / 2 / Math.tan(50 * Math.PI / 180) * o.zoom, W: W, H: H };
  }
  var CARD = ["norte", "nordeste", "leste", "sudeste", "sul", "sudoeste", "oeste", "noroeste"];
  function cardinal() { return CARD[Math.round((((pano.yaw % 360) + 360) % 360) / 45) % 8]; }
  var miniEl = $("#mini"), lastCard = "";
  (function () {
    var h = "";
    CASAS.forEach(function (c) { h += '<rect x="' + c.lx + '" y="' + c.ly + '" width="130" height="150" fill="none" stroke="#C8D8F0" stroke-width="3"/><rect class="mh" fill-opacity=".3" x="' + c.fx + '" y="' + c.fy + '" width="90" height="66" fill="#2B4F8A"/>'; });
    h += '<rect x="95" y="215" width="610" height="70" fill="#C8D8F0"/><rect x="22" y="228" width="70" height="44" fill="#C8D8F0"/><rect x="712" y="175" width="76" height="150" fill="#C8D8F0"/>';
    h += '<path id="mcone" fill="#FFC400" fill-opacity=".6" stroke="#0D1F3C" stroke-width="3"/>';
    PONTOS.forEach(function (q, i) { h += '<circle class="mp" cx="' + q.x + '" cy="' + q.y + '" r="16" fill="#0D1F3C"/>'; });
    h += '<text x="772" y="52" font-size="44" font-weight="700" text-anchor="middle" fill="#0D1F3C" font-family="Barlow,sans-serif">N</text>';
    miniEl.innerHTML = '<svg viewBox="0 0 800 500" aria-hidden="true" focusable="false"><rect width="800" height="500" fill="#F0F4FA"/>' + h + "</svg>";
  })();
  function mini() {
    var ps = PONTOS[pano.p], y = pano.yaw * Math.PI / 180, hf = (50 / pano.zoom) * Math.PI / 180, R = 230;
    var x1 = ps.x + R * Math.sin(y - hf), y1 = ps.y - R * Math.cos(y - hf), x2 = ps.x + R * Math.sin(y + hf), y2 = ps.y - R * Math.cos(y + hf);
    $("#mcone", miniEl).setAttribute("d", "M" + ps.x + " " + ps.y + "L" + f1(x1) + " " + f1(y1) + "A" + R + " " + R + " 0 0 1 " + f1(x2) + " " + f1(y2) + "Z");
    $$(".mp", miniEl).forEach(function (c, i) { c.setAttribute("fill", i === pano.p ? "#FFC400" : "#0D1F3C"); c.setAttribute("stroke", "#0D1F3C"); c.setAttribute("stroke-width", "4"); });
    var cd = cardinal(); if (cd !== lastCard) { lastCard = cd; legenda(); }
  }
  var cenaOn = false;
  function desenha() {
    if (!cenaOn) return;
    scG.innerHTML = cenaStr(pm() ? mkPano(VW, VH) : mkCam(cam, VW, VH), prog);
    if (pm()) mini();
  }
  function thumb(svg, k, W, H) {
    svg.innerHTML = '<rect width="' + W + '" height="' + H + '" fill="#0D1F3C"/>' + cenaStr(k, tgt);
  }
  function legenda() {
    var p3 = pm();
    fcap.textContent = dataTxt(vis) + " · " + (p3 ? "360° · " + PONTOS[pano.p].n + ", olhando para " + cardinal() : (ang >= 0 ? NANG[ang] : "Vista livre"));
    tagiT.textContent = p3 ? "Exemplo de foto 360° (ilustração)" : "Ilustração";
    fv.classList.toggle("pano", p3); dica.hidden = !p3; miniEl.hidden = !p3; $("#p360").hidden = !p3;
    $$("#p360 [data-p]").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-p") === pano.p)); });
    $$("#ang button").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-a") === ang)); });
  }
  function dimensiona() {
    var w = fv.clientWidth, h = fv.clientHeight;
    if (w < 10 || h < 10) return;
    VW = w; VH = h;
    cenaV.setAttribute("viewBox", "0 0 " + w + " " + h);
    bg.setAttribute("width", w); bg.setAttribute("height", h);
    need();
  }
  if (window.ResizeObserver) new ResizeObserver(dimensiona).observe(fv); else window.addEventListener("resize", dimensiona);

  /* ---------- Loop de quadros ---------- */
  var raf = 0, last = 0;
  function need() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(ts) {
    raf = 0;
    var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016; last = ts;
    var act = false;
    if (tw) {
      var u = clamp((ts - tw.t0) / tw.ms, 0, 1), e = ease(u);
      cam.yaw = tw.a.yaw + tw.dy * e; cam.pitch = lerp(tw.a.pitch, tw.b.pitch, e); cam.zoom = lerp(tw.a.zoom, tw.b.zoom, e);
      cam.cx = lerp(tw.a.cx, tw.b.cx, e); cam.cy = lerp(tw.a.cy, tw.b.cy, e);
      if (u >= 1) tw = null; act = true;
    }
    if (fl && fl.on) {
      fl.t += dt * 1000;
      aplicaVoo(Math.min(fl.t, VOO_T));
      if (fl.t >= VOO_T) pararVoo(); else act = true;
    }
    if (pm() && pano.auto && !rm && !drag) { pano.yaw = (pano.yaw + dt * 14) % 360; act = true; }
    for (var i = 0; i < prog.length; i++) {
      var df = tgt[i] - prog[i];
      if (Math.abs(df) > 0.002) { prog[i] += clamp(df, -dt * 2.2, dt * 2.2); act = true; } else prog[i] = tgt[i];
    }
    desenha();
    if (act) raf = requestAnimationFrame(frame); else last = 0;
  }
  function paraPreset(a, ms) {
    var b = PRESETS[a]; ang = a;
    if (rm || !ms) { cam = copia(b); tw = null; } else {
      var dy = ((b.yaw - cam.yaw + 540) % 360) - 180;
      tw = { a: copia(cam), b: b, dy: dy, t0: performance.now(), ms: ms };
    }
    legenda(); need();
  }
  $$("#ang button").forEach(function (b) { b.addEventListener("click", function () {
    pararVoo(); var a = +b.getAttribute("data-a");
    if (a === 4) { tw = null; ang = 4; legenda(); need(); } else paraPreset(a, 800);
  }); });
  function setPonto(i) { pano.p = i; pano.yaw = PYAW[i]; pano.pitch = -20; lastCard = ""; legenda(); need(); }
  $$("#p360 [data-p]").forEach(function (b) { b.addEventListener("click", function () { setPonto(+b.getAttribute("data-p")); }); });
  $("#pInc").addEventListener("click", function () { pano.pitch = clamp(pano.pitch + 8, -80, 35); need(); });
  $("#pDec").addEventListener("click", function () { pano.pitch = clamp(pano.pitch - 8, -80, 35); need(); });
  $("#pAuto").addEventListener("click", function () {
    pano.auto = !pano.auto; var b = $("#pAuto"); b.setAttribute("aria-pressed", String(pano.auto)); $("span", b).textContent = pano.auto ? "Pausar giro" : "Giro automático"; need();
  });

  /* ---------- Voo animado ---------- */
  var VOO_T = 28000, fl = null, QT = [0, 4000, 9000, 14000, 19000, VOO_T], qi = 0;
  function voo(t) {
    var c = { cx: 400, cy: 250 }, v = 0, u;
    if (t < 3500) { u = ease(t / 3500); c.yaw = lerp(0, -35, u); c.pitch = lerp(90, 40, u); c.zoom = lerp(1, 1.2, u); }
    else if (t < 22000) {
      u = (t - 3500) / 18500; c.yaw = -35 - 360 * u; c.pitch = 40 + 7 * Math.sin(u * Math.PI * 2); c.zoom = 1.2 + 0.1 * Math.sin(u * Math.PI * 2);
      v = 1 + Math.min(3, Math.floor(u * 4));
    } else {
      u = ease((t - 22000) / 6000); c.yaw = lerp(-395, -425, u); c.pitch = lerp(40, 28, u); c.zoom = lerp(1.2, 2.6, u);
      c.cx = lerp(400, CASAS[2].fx + 45, u); c.cy = lerp(250, CASAS[2].fy + 33, u); v = 4;
    }
    return { cam: c, v: v };
  }
  function aplicaVoo(t) {
    var r = voo(t); cam = r.cam; ang = -1; tw = null;
    if (r.v !== vis) setVisit(r.v, true);
    legenda();
  }
  function pararVoo() {
    if (fl) fl.on = false;
    rotuloPlay($("#vooP"), false, "Reproduzir voo", "Pausar voo");
  }
  $("#vooP").addEventListener("click", function () {
    if (fl && fl.on) { pararVoo(); return; }
    pararVis();
    if (!fl || fl.t >= VOO_T) fl = { t: 0, on: false };
    fl.on = true; rotuloPlay($("#vooP"), true, "Reproduzir voo", "Pausar voo");
    last = 0; need();
  });
  $("#vooR").addEventListener("click", function () {
    pararVoo(); fl = { t: 0, on: false }; aplicaVoo(0); need();
  });
  function quadro(n) {
    qi = clamp(n, 0, QT.length - 1); pararVoo();
    var r = voo(Math.min(QT[qi], VOO_T - 1)); cam = r.cam; ang = -1; tw = null;
    setVisit(r.v, true); legenda();
    $("#qN").textContent = "Quadro " + (qi + 1) + " de " + QT.length;
    $("#qA").disabled = qi === 0; $("#qP").disabled = qi === QT.length - 1;
    need();
  }
  $("#qA").addEventListener("click", function () { quadro(qi - 1); });
  $("#qP").addEventListener("click", function () { quadro(qi + 1); });
  $("#qA").disabled = true;

  /* ---------- Arrastar, teclado, zoom ---------- */
  var drag = null;
  fv.addEventListener("pointerdown", function (e) {
    if (e.button > 0) return;
    drag = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch, pyaw: pano.yaw, ppitch: pano.pitch, touch: e.pointerType === "touch" };
    pararVoo(); tw = null; fv.classList.add("arrasta");
    try { fv.setPointerCapture(e.pointerId); } catch (x) {}
  });
  fv.addEventListener("pointermove", function (e) {
    if (!drag) return;
    if (pm()) {
      pano.yaw = (((drag.pyaw - (e.clientX - drag.x) * 0.3) % 360) + 360) % 360;
      if (!drag.touch) pano.pitch = clamp(drag.ppitch + (e.clientY - drag.y) * 0.25, -80, 35);
      need(); return;
    }
    cam.yaw = drag.yaw + (e.clientX - drag.x) * 0.4;
    if (!drag.touch) cam.pitch = clamp(drag.pitch - (e.clientY - drag.y) * 0.3, 12, 90);
    ang = -1; legenda(); need();
  });
  function fimDrag() { drag = null; fv.classList.remove("arrasta"); if (pm()) { legenda(); need(); } }
  fv.addEventListener("pointerup", fimDrag); fv.addEventListener("pointercancel", fimDrag);
  function gira(d) {
    if (pm()) { pano.yaw = (((pano.yaw + d) % 360) + 360) % 360; legenda(); need(); return; }
    pararVoo(); tw = null; cam.yaw += d; ang = -1; legenda(); need(); }
  function zoomF(f) {
    if (pm()) { pano.zoom = clamp(pano.zoom * f, 0.8, 3.5); need(); return; }
    pararVoo(); tw = null; cam.zoom = clamp(cam.zoom * f, 0.6, 4); need(); }
  fv.addEventListener("keydown", function (e) {
    var k = e.key, ok = true;
    if (k === "ArrowLeft") gira(-10); else if (k === "ArrowRight") gira(10);
    else if (k === "ArrowUp" && pm()) { pano.pitch = clamp(pano.pitch + 4, -80, 35); need(); }
    else if (k === "ArrowDown" && pm()) { pano.pitch = clamp(pano.pitch - 4, -80, 35); need(); }
    else if (k === "ArrowUp") { cam.pitch = clamp(cam.pitch + 4, 12, 90); ang = -1; pararVoo(); legenda(); need(); }
    else if (k === "ArrowDown") { cam.pitch = clamp(cam.pitch - 4, 12, 90); ang = -1; pararVoo(); legenda(); need(); }
    else if (k === "+" || k === "=") zoomF(1.25); else if (k === "-" || k === "_") zoomF(0.8);
    else ok = false;
    if (ok) e.preventDefault();
  });
  $("#gE").addEventListener("click", function () { gira(-20); });
  $("#gD").addEventListener("click", function () { gira(20); });
  $("#zM").addEventListener("click", function () { zoomF(1.3); });
  $("#zL").addEventListener("click", function () { zoomF(1 / 1.3); });

  /* ---------- Estado geral ---------- */
  function setVisit(v, doVoo) {
    vis = v;
    vbtns.forEach(function (b, i) { b.setAttribute("aria-checked", String(i === v)); b.tabIndex = i === v ? 0 : -1; });
    tgt = alvo(v);
    if (rm) prog = tgt.slice();
    mapaAtualiza(); legenda();
    if (aba === 2) renderRel();
    need();
  }

  /* ---------- Abas ---------- */
  var abas = $$('#maq [role="tab"]');
  function abre(i, foco) {
    aba = i;
    abas.forEach(function (a, j) {
      var on = i === j;
      a.setAttribute("aria-selected", on ? "true" : "false"); a.tabIndex = on ? 0 : -1;
      $("#" + a.getAttribute("aria-controls")).hidden = !on;
      if (on && foco) a.focus();
    });
    cenaOn = i === 1;
    if (i === 1) { dimensiona(); desenha(); need(); }
    if (i === 2) renderRel();
    if (i !== 1) pararVoo();
  }
  abas.forEach(function (a, i) {
    a.addEventListener("click", function () { abre(i); });
    a.addEventListener("keydown", function (e) {
      var n = null;
      if (e.key === "ArrowRight") n = (i + 1) % abas.length;
      else if (e.key === "ArrowLeft") n = (i + abas.length - 1) % abas.length;
      else if (e.key === "Home") n = 0; else if (e.key === "End") n = abas.length - 1;
      if (n !== null) { e.preventDefault(); abre(n, true); }
    });
  });

  buildPlanta();
  mapaAtualiza(); legenda();
  $("#qN").textContent = "Quadro 1 de " + QT.length;
  window.__maq = { setVisit: setVisit, abre: abre };
})();
