/* Vetre Fly, demonstração do acompanhamento de obra. JS próprio, sem dependências. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduz = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* WhatsApp com mensagem pré-preenchida */
  var NUM = "5598991020193";
  $$("a[data-wa]").forEach(function (a) {
    a.href = "https://wa.me/" + NUM + "?text=" + encodeURIComponent(a.getAttribute("data-msg") || "");
    a.target = "_blank"; a.rel = "noopener";
  });

  /* Cabeçalho */
  var topo = $("#topo");
  function cab() { topo.classList.toggle("solid", (window.pageYOffset || root.scrollTop) > 40); }

  /* Desenho por rolagem: marca .in quando o bloco entra na tela */
  var alvos = $$("[data-an]");
  if ("IntersectionObserver" in window && !reduz) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.35 });
    alvos.forEach(function (a) { io.observe(a); });
  } else { alvos.forEach(function (a) { a.classList.add("in"); }); }

  /* A obra crescendo */
  var sec = $("#cresce"), svg = $("#cenaSvg");
  var NOMES = ["Terraplenagem", "Fundação", "Estrutura", "Vedação", "Acabamento"];
  var TXT = [
    "O terreno é nivelado. O primeiro voo registra o ponto de partida.",
    "Estacas e blocos. O voo mostra o que já foi executado.",
    "Pilares e lajes sobem pavimento a pavimento.",
    "As paredes fecham a estrutura.",
    "Fachada, esquadrias e entorno. A sequência de voos vira o histórico da obra."
  ];
  var chips = $$(".chips button");
  var pavs = $$(".pav", svg), veds = $$(".ved", svg), acas = $$(".aca", svg), ests = $$(".est", svg), arvs = $$(".arv", svg);
  var mound = $(".mound", svg), nivel = $(".nivel", svg), guin = $("#guin", svg), topoB = $(".topo", svg);
  var etNome = $("#etNome"), etTxt = $("#etTxt"), vooN = $("#voo-n");
  var etapa = -1, manual = null;
  var brk = $("#brk", svg), lab = $("#lab", svg), mq = window.matchMedia("(max-width:560px)");
  function ajustaVista() {
    if (mq.matches) {
      svg.setAttribute("viewBox", "200 20 640 430");
      brk.setAttribute("transform", "translate(200 0) scale(.82 1) translate(-110 0)");
      lab.setAttribute("x", "212"); lab.setAttribute("font-size", "21");
    } else {
      svg.setAttribute("viewBox", "110 20 780 430"); brk.removeAttribute("transform");
      lab.setAttribute("x", "128"); lab.setAttribute("font-size", "15");
    }
  }
  ajustaVista();
  if (mq.addEventListener) mq.addEventListener("change", ajustaVista);
  function lig(el, v) { el.classList.toggle("on", !!v); }
  function cena(t) { /* t de 0 a 1 */
    var p = [], i; for (i = 0; i < 5; i++) p.push(clamp(t * 5 - i, 0, 1));
    var e = clamp(Math.floor(t * 5), 0, 4);
    mound.classList.toggle("off", p[0] > 0.75); lig(nivel, p[0] > 0.75);
    ests.forEach(function (el, i) { lig(el, p[1] > (i / ests.length) * 0.85 && p[1] > 0.02); });
    pavs.forEach(function (el, k) { lig(el, p[2] > (k / pavs.length) * 0.95 && p[2] > 0.02); });
    veds.forEach(function (el, k) { lig(el, p[3] > (k / veds.length) * 0.95 && p[3] > 0.02); });
    acas.forEach(function (el, k) { lig(el, p[4] > (k / acas.length) * 0.9 && p[4] > 0.02); });
    lig(topoB, p[4] > 0.92);
    arvs.forEach(function (el) { lig(el, p[4] > 0.6); });
    guin.classList.toggle("on", p[2] > 0.02 && p[4] < 0.45);
    if (e !== etapa) {
      etapa = e; etNome.textContent = NOMES[e]; etTxt.textContent = TXT[e]; vooN.textContent = "Voo " + (e + 1);
      chips.forEach(function (c, i) { c.setAttribute("aria-current", i === e ? "true" : "false"); });
    }
  }
  function progresso() {
    var r = sec.getBoundingClientRect(), h = r.height - window.innerHeight;
    return h > 0 ? clamp(-r.top / h, 0, 0.9999) : 0;
  }
  if (reduz) { sec.classList.add("estatico"); manual = 4; cena(0.9999); }
  chips.forEach(function (c, i) {
    c.addEventListener("click", function () {
      if (manual !== null) { manual = i; cena((i + 0.95) / 5); return; }
      var r = sec.getBoundingClientRect(), h = r.height - window.innerHeight;
      window.scrollTo({ top: window.pageYOffset + r.top + h * ((i + 0.9) / 5), behavior: reduz ? "auto" : "smooth" });
    });
  });

  var tick = false;
  function aoRolar() {
    tick = false; cab();
    if (manual === null) cena(progresso());
  }
  window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(aoRolar); } }, { passive: true });
  window.addEventListener("resize", aoRolar);

  aoRolar();
})();
