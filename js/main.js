/* =========================================================
   Design de Nanda — interações
   Sem dependências. Cada módulo é independente e falha em silêncio.
   ========================================================= */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  var clamp = function (v, min, max) { return Math.min(Math.max(v, min), max); };
  var pad = function (n) { return String(n).padStart(2, "0"); };

  /* ---------------------------------------------------------
     Header: esconde ao descer, reaparece ao subir
     --------------------------------------------------------- */
  function initHeader() {
    var header = document.querySelector("[data-header]");
    if (!header) return;
    var lastY = window.scrollY;
    var ticking = false;

    function update() {
      var y = window.scrollY;
      var delta = y - lastY;
      header.classList.toggle("is-scrolled", y > 24);
      if (y < 160 || delta < -6) {
        header.classList.remove("is-hidden");
      } else if (delta > 6) {
        header.classList.add("is-hidden");
      }
      if (Math.abs(delta) > 6) lastY = y;
      ticking = false;
    }

    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });

    // Se o foco do teclado entrar no header escondido, mostra de volta
    header.addEventListener("focusin", function () { header.classList.remove("is-hidden"); });
    update();

    // Link ativo conforme a seção visível
    var links = Array.prototype.slice.call(document.querySelectorAll(".site-nav a"));
    if (!("IntersectionObserver" in window) || !links.length) return;
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var a = byId[e.target.id];
        if (!a) return;
        if (e.isIntersecting) {
          links.forEach(function (l) { l.removeAttribute("aria-current"); });
          a.setAttribute("aria-current", "true");
        } else if (a.getAttribute("aria-current")) {
          a.removeAttribute("aria-current");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(byId).forEach(function (id) {
      var s = document.getElementById(id);
      if (s) io.observe(s);
    });
  }

  /* ---------------------------------------------------------
     Revelação ao rolar — uma vez por elemento
     --------------------------------------------------------- */
  function initReveal() {
    var els = document.querySelectorAll("[data-reveal]");
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    // Elementos com clip-path começam com área visível zero, então observamos o pai deles.
    var groups = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        (groups.get(e.target) || []).forEach(function (el) { el.classList.add("is-in"); });
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.01 });
    els.forEach(function (el) {
      var target = el.getAttribute("data-reveal") === "clip" ? el.parentElement : el;
      if (!groups.has(target)) { groups.set(target, []); io.observe(target); }
      groups.get(target).push(el);
    });
  }

  /* ---------------------------------------------------------
     Hero: a mão responde ao ponteiro com uma mola suave
     e desce mais devagar que a página (profundidade).
     Decorativo — só com mouse e sem "movimento reduzido".
     --------------------------------------------------------- */
  function initHero() {
    var hero = document.querySelector("[data-hero]");
    var hand = document.querySelector("[data-hero-hand]");
    var glow = document.querySelector("[data-hero-glow]");
    if (!hero || !hand) return;

    var target = { x: 0, y: 0, s: 0 };
    var current = { x: 0, y: 0, s: 0 };
    var velocity = { x: 0, y: 0, s: 0 };
    var running = false;
    var visible = true;

    // mola criticamente amortecida (sem quique): rigidez e amortecimento
    var STIFFNESS = 0.045;
    var DAMPING = 0.78;

    function step() {
      var still = true;
      ["x", "y", "s"].forEach(function (k) {
        velocity[k] = (velocity[k] + (target[k] - current[k]) * STIFFNESS) * DAMPING;
        current[k] += velocity[k];
        if (Math.abs(target[k] - current[k]) > 0.01 || Math.abs(velocity[k]) > 0.01) still = false;
      });
      hand.style.transform =
        "translate3d(" + (current.x * 18).toFixed(2) + "px," + (current.y * 12 + current.s).toFixed(2) + "px,0) rotate(" + (current.x * 2.2).toFixed(3) + "deg)";
      if (glow) {
        glow.style.transform = "translate3d(" + (current.x * -26).toFixed(2) + "px," + (current.y * -18 + current.s * 0.4).toFixed(2) + "px,0)";
      }
      if (still) { running = false; return; }
      requestAnimationFrame(step);
    }
    function kick() {
      if (!running) { running = true; requestAnimationFrame(step); }
    }

    function enabled() { return !reduceMotion.matches; }

    hero.addEventListener("pointermove", function (e) {
      if (!enabled() || !finePointer.matches || e.pointerType !== "mouse") return;
      var r = hero.getBoundingClientRect();
      target.x = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      target.y = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      kick();
    });
    hero.addEventListener("pointerleave", function () {
      target.x = 0; target.y = 0; kick();
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; }).observe(hero);
    }
    // Profundidade ao rolar só no desktop: no mobile a mão está no fluxo, abaixo do texto
    var wide = window.matchMedia("(min-width: 901px)");
    function onScroll() {
      if (!enabled() || !visible) return;
      target.s = wide.matches ? window.scrollY * 0.18 : 0;
      kick();
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    wide.addEventListener("change", onScroll);
  }

  /* ---------------------------------------------------------
     Portfólio: no desktop, a rolagem vertical conduz a faixa
     na horizontal (seção fixada). No mobile/movimento reduzido,
     é um carrossel nativo com scroll-snap.
     --------------------------------------------------------- */
  function initWork() {
    var section = document.querySelector("[data-work]");
    if (!section) return;
    var sticky = section.querySelector("[data-work-sticky]");
    var viewport = section.querySelector("[data-work-viewport]");
    var track = section.querySelector("[data-work-track]");
    var bar = section.querySelector("[data-work-bar]");
    var currentEl = section.querySelector("[data-work-current]");
    var cards = Array.prototype.slice.call(track.querySelectorAll(".work-card:not(.work-card--more)"));
    var total = cards.length;
    var totalEl = section.querySelector("[data-work-total]");
    if (totalEl) totalEl.textContent = pad(total);

    var desktop = window.matchMedia("(min-width: 901px) and (min-height: 560px)");
    var pinned = false;
    var maxX = 0;
    var targetX = 0;
    var currentX = 0;
    var running = false;
    var lastIndex = -1;

    function setCounter(i) {
      if (i === lastIndex || !currentEl) return;
      lastIndex = i;
      currentEl.textContent = pad(i + 1);
    }

    function render() {
      track.style.transform = "translate3d(" + (-currentX).toFixed(2) + "px,0,0)";
      var p = maxX ? currentX / maxX : 0;
      if (bar) bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
      setCounter(clamp(Math.round(p * (total - 1)), 0, total - 1));
    }

    function loop() {
      // segue o alvo com interpolação — suaviza rodas de mouse "em degraus"
      currentX += (targetX - currentX) * 0.14;
      if (Math.abs(targetX - currentX) < 0.15) currentX = targetX;
      render();
      if (currentX !== targetX) requestAnimationFrame(loop);
      else running = false;
    }

    function readScroll() {
      var range = section.offsetHeight - sticky.offsetHeight;
      var p = range > 0 ? clamp(-section.getBoundingClientRect().top / range, 0, 1) : 0;
      targetX = p * maxX;
      if (!running) { running = true; requestAnimationFrame(loop); }
    }

    function measure() {
      if (!pinned) return;
      maxX = Math.max(0, track.scrollWidth - window.innerWidth);
      section.style.height = maxX + sticky.offsetHeight + "px";
      readScroll();
    }

    function setMode() {
      var shouldPin = desktop.matches && !reduceMotion.matches;
      if (shouldPin === pinned) { measure(); return; }
      pinned = shouldPin;
      section.classList.toggle("is-pinned", pinned);
      if (pinned) {
        viewport.scrollLeft = 0;
        measure();
        currentX = targetX;
        render();
      } else {
        section.style.height = "";
        track.style.transform = "";
        maxX = 0;
        setCounter(0);
      }
    }

    window.addEventListener("scroll", function () { if (pinned) readScroll(); }, { passive: true });
    window.addEventListener("resize", setMode);
    desktop.addEventListener("change", setMode);
    reduceMotion.addEventListener("change", setMode);
    window.addEventListener("load", measure);

    // Contador no modo carrossel nativo
    viewport.addEventListener("scroll", function () {
      if (pinned) return;
      var max = viewport.scrollWidth - viewport.clientWidth;
      setCounter(clamp(Math.round((viewport.scrollLeft / (max || 1)) * (total - 1)), 0, total - 1));
    }, { passive: true });

    // Navegação por teclado no modo fixado: leva a página até o card focado
    track.addEventListener("focusin", function (e) {
      if (!pinned) return;
      var card = e.target.closest(".work-card");
      if (!card) return;
      sticky.scrollLeft = 0;
      viewport.scrollLeft = 0;
      var x = clamp(card.offsetLeft - (window.innerWidth - card.offsetWidth) / 2, 0, maxX);
      var range = section.offsetHeight - sticky.offsetHeight;
      var top = section.getBoundingClientRect().top + window.scrollY + (maxX ? (x / maxX) * range : 0);
      window.scrollTo({ top: top, behavior: "auto" });
      targetX = currentX = x;
      render();
    });

    setMode();
  }

  /* ---------------------------------------------------------
     Lightbox do portfólio
     --------------------------------------------------------- */
  function initLightbox() {
    var dialog = document.querySelector("[data-lightbox-dialog]");
    var triggers = Array.prototype.slice.call(document.querySelectorAll("[data-lightbox]"));
    if (!dialog || !triggers.length || typeof dialog.showModal !== "function") return;

    var img = dialog.querySelector("[data-lightbox-img]");
    var num = dialog.querySelector("[data-lightbox-num]");
    var title = dialog.querySelector("[data-lightbox-title]");
    var items = triggers.map(function (btn) {
      var card = btn.closest(".work-card");
      var image = btn.querySelector("img");
      return {
        src: image.getAttribute("src"),
        alt: image.getAttribute("alt"),
        title: card.querySelector(".work-card__title").textContent,
        trigger: btn
      };
    });
    var index = 0;
    var closing = false;

    function show(i) {
      index = (i + items.length) % items.length;
      var it = items[index];
      img.src = it.src;
      img.alt = it.alt;
      num.textContent = pad(index + 1);
      title.textContent = it.title;
    }

    function open(i) {
      show(i);
      dialog.classList.remove("is-closing");
      dialog.showModal();
      document.body.style.overflow = "hidden";
    }

    function close() {
      if (closing || !dialog.open) return;
      closing = true;
      var finish = function () {
        dialog.classList.remove("is-closing");
        dialog.close();
        closing = false;
      };
      if (reduceMotion.matches) { finish(); return; }
      dialog.classList.add("is-closing");
      setTimeout(finish, 210);
    }

    dialog.addEventListener("close", function () {
      document.body.style.overflow = "";
      var t = items[index] && items[index].trigger;
      if (t) t.focus({ preventScroll: true });
    });
    dialog.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog || e.target.classList.contains("lightbox__inner")) close();
    });
    dialog.querySelector("[data-lightbox-close]").addEventListener("click", close);
    dialog.querySelector("[data-lightbox-prev]").addEventListener("click", function () { show(index - 1); });
    dialog.querySelector("[data-lightbox-next]").addEventListener("click", function () { show(index + 1); });
    dialog.addEventListener("keydown", function (e) {
      // Teclado: troca instantânea, sem animação
      if (e.key === "ArrowRight") { e.preventDefault(); show(index + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); show(index - 1); }
    });

    triggers.forEach(function (btn, i) {
      btn.addEventListener("click", function () { open(i); });
    });
  }

  /* ---------------------------------------------------------
     Avaliações — uma citação por vez, com direção
     --------------------------------------------------------- */
  function initReviews() {
    var root = document.querySelector("[data-reviews]");
    if (!root) return;
    var slides = Array.prototype.slice.call(root.querySelectorAll("[data-review]"));
    var stage = root.querySelector("[data-reviews-stage]");
    var dotsWrap = root.querySelector("[data-reviews-dots]");
    var currentEl = root.querySelector("[data-reviews-current]");
    var prevBtn = root.querySelector("[data-reviews-prev]");
    var nextBtn = root.querySelector("[data-reviews-next]");
    var index = 0;

    var dots = slides.map(function (_, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Ver avaliação " + (i + 1));
      b.addEventListener("click", function () { go(i); });
      dotsWrap.appendChild(b);
      return b;
    });

    function paint() {
      slides.forEach(function (s, i) {
        var active = i === index;
        s.classList.toggle("is-active", active);
        s.setAttribute("aria-hidden", String(!active));
        if (!active) s.classList.toggle("is-before", i < index);
      });
      dots.forEach(function (d, i) {
        if (i === index) d.setAttribute("aria-current", "true");
        else d.removeAttribute("aria-current");
      });
      if (currentEl) currentEl.textContent = pad(index + 1);
    }

    function go(next) {
      next = (next + slides.length) % slides.length;
      if (next === index) return;
      var forward = next > index;
      var incoming = slides[next];
      var outgoing = slides[index];
      // posiciona quem entra do lado certo, sem transição, antes de animar
      incoming.classList.add("no-transition");
      incoming.classList.toggle("is-before", !forward);
      void incoming.offsetWidth;
      incoming.classList.remove("no-transition");
      outgoing.classList.toggle("is-before", forward);
      index = next;
      paint();
    }

    prevBtn.addEventListener("click", function () { go(index - 1); });
    nextBtn.addEventListener("click", function () { go(index + 1); });
    root.addEventListener("keydown", function (e) {
      if (e.target.closest("button") && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault();
        go(index + (e.key === "ArrowRight" ? 1 : -1));
      }
    });

    // Gesto de arrastar: distância OU velocidade (um "peteleco" basta)
    var startX = 0, startY = 0, startT = 0, tracking = false;
    stage.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      tracking = true;
      startX = e.clientX; startY = e.clientY; startT = performance.now();
    });
    stage.addEventListener("pointerup", function (e) {
      if (!tracking) return;
      tracking = false;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (Math.abs(dy) > Math.abs(dx)) return;
      var velocity = Math.abs(dx) / Math.max(performance.now() - startT, 1);
      if (Math.abs(dx) > 60 || (Math.abs(dx) > 12 && velocity > 0.11)) go(index + (dx < 0 ? 1 : -1));
    });
    stage.addEventListener("pointercancel", function () { tracking = false; });

    paint();
  }

  /* ---------------------------------------------------------
     Copiar e-mail
     --------------------------------------------------------- */
  function initCopy() {
    var btn = document.querySelector("[data-copy]");
    if (!btn) return;
    var status = document.querySelector("[data-copy-status]");
    var timer;
    btn.addEventListener("click", function () {
      var value = btn.getAttribute("data-copy");
      var done = function () {
        btn.classList.add("is-copied");
        if (status) status.textContent = "E-mail copiado";
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.classList.remove("is-copied");
          if (status) status.textContent = "";
        }, 2200);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(value).then(done, function () { window.location.href = "mailto:" + value; });
      } else {
        window.location.href = "mailto:" + value;
      }
    });
  }

  /* ---------------------------------------------------------
     Fluido roxo: dois brilhos seguem o mouse com molas diferentes
     (um rápido, um que arrasta atrás) e o da frente estica na
     direção do movimento — lê como líquido, não como um círculo.
     Na seção de contato, o fundo também acompanha o cursor.
     Decorativo: só com mouse e sem "movimento reduzido".
     --------------------------------------------------------- */
  function initFluid() {
    var wrap = document.querySelector(".fluid");
    var lead = document.querySelector("[data-fluid-lead]");
    var tail = document.querySelector("[data-fluid-tail]");
    var contact = document.getElementById("contato");
    var glow = document.querySelector("[data-contact-glow]");
    if (!wrap || !lead || !tail) return;

    function enabled() { return finePointer.matches && !reduceMotion.matches; }

    var mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    var a = { x: mouse.x, y: mouse.y, vx: 0, vy: 0 };   // da frente
    var b = { x: mouse.x, y: mouse.y, vx: 0, vy: 0 };   // rastro
    var g = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 }; // fundo do contato
    var running = false;
    var started = false;

    function spring(p, tx, ty, k, d) {
      p.vx = (p.vx + (tx - p.x) * k) * d;
      p.vy = (p.vy + (ty - p.y) * k) * d;
      p.x += p.vx;
      p.y += p.vy;
      return Math.abs(tx - p.x) + Math.abs(ty - p.y) + Math.abs(p.vx) + Math.abs(p.vy) > 0.1;
    }

    function step() {
      var moving = spring(a, mouse.x, mouse.y, 0.16, 0.72);
      moving = spring(b, mouse.x, mouse.y, 0.05, 0.82) || moving;
      if (glow) moving = spring(g, g.tx, g.ty, 0.04, 0.8) || moving;

      var speed = Math.min(Math.hypot(a.vx, a.vy), 80);
      var stretch = 1 + speed / 160;
      var angle = Math.atan2(a.vy, a.vx);
      lead.style.transform =
        "translate3d(" + a.x.toFixed(1) + "px," + a.y.toFixed(1) + "px,0) rotate(" + angle.toFixed(3) + "rad) scale(" + stretch.toFixed(3) + "," + (1 / stretch).toFixed(3) + ")";
      tail.style.transform = "translate3d(" + b.x.toFixed(1) + "px," + b.y.toFixed(1) + "px,0)";
      if (glow) glow.style.transform = "translate3d(" + g.x.toFixed(1) + "px," + g.y.toFixed(1) + "px,0)";

      if (moving) requestAnimationFrame(step);
      else running = false;
    }
    function kick() {
      if (!running) { running = true; requestAnimationFrame(step); }
    }

    window.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || !enabled()) return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!started) {
        // primeira aparição: nasce onde o mouse está, sem atravessar a tela
        started = true;
        a.x = b.x = mouse.x;
        a.y = b.y = mouse.y;
      }
      wrap.classList.add("is-active");

      aimGlow();
      kick();
    }, { passive: true });

    function aimGlow() {
      if (!glow || !contact) return;
      var r = contact.getBoundingClientRect();
      var inside = mouse.y >= r.top && mouse.y <= r.bottom;
      // o centro do brilho fica a ~62% da seção; ele se desloca até o cursor
      g.tx = inside ? (mouse.x - (r.left + r.width * 0.62)) * 0.7 : 0;
      g.ty = inside ? (mouse.y - (r.top + r.height * 0.6)) * 0.7 : 0;
    }
    // rolar com o mouse parado também move o brilho do contato
    window.addEventListener("scroll", function () {
      if (!started || !enabled()) return;
      aimGlow();
      kick();
    }, { passive: true });

    document.documentElement.addEventListener("pointerleave", function () {
      wrap.classList.remove("is-active");
      g.tx = g.ty = 0;
      kick();
    });
    window.addEventListener("blur", function () { wrap.classList.remove("is-active"); });
  }

  function initYear() {
    var el = document.querySelector("[data-year]");
    if (el) el.textContent = new Date().getFullYear();
  }

  [initHeader, initReveal, initHero, initWork, initLightbox, initReviews, initCopy, initFluid, initYear].forEach(function (fn) {
    try { fn(); } catch (err) { if (window.console) console.error(err); }
  });
})();
