/* ===========================================================
   Physical Therapy Exercise Sheets — interactions
   =========================================================== */
(function () {
  "use strict";

  /* -------- Generic carousel helper --------
     Moves a grid "track" horizontally. On desktop the cards are
     already visible in a grid, so the arrows/dots mainly drive the
     single-column mobile layout, but the logic works at any width. */
  function makeCarousel(trackId, dotsId, opts) {
    var track = document.getElementById(trackId);
    var dotsWrap = document.getElementById(dotsId);
    if (!track || !dotsWrap) return;

    var cards = Array.prototype.slice.call(track.children);
    var dots = Array.prototype.slice.call(dotsWrap.querySelectorAll(".d"));
    var arrows = Array.prototype.slice.call(dotsWrap.querySelectorAll(".arrow"));
    var index = 0;

    function perView() {
      // Match the CSS breakpoints used in styles.css
      if (window.matchMedia("(max-width:860px)").matches) return 1;
      return opts && opts.perView ? opts.perView : 3;
    }

    function maxIndex() {
      return Math.max(0, cards.length - perView());
    }

    function update() {
      if (index > maxIndex()) index = maxIndex();
      if (index < 0) index = 0;

      // Only translate when we are in a scrollable (mobile) state.
      if (perView() === 1 && cards.length > 1) {
        var offset = index * (100 / cards.length);
        track.style.width = (cards.length * 100) + "%";
        track.style.gridTemplateColumns = "repeat(" + cards.length + ",1fr)";
        track.style.transform = "translateX(-" + (index * (100 / cards.length)) + "%)";
        track.style.transition = "transform .35s ease";
      } else {
        track.style.width = "";
        track.style.gridTemplateColumns = "";
        track.style.transform = "";
      }

      dots.forEach(function (d, i) {
        d.classList.toggle("on", i === index);
      });
    }

    function go(dir) {
      index += dir;
      if (index < 0) index = maxIndex();
      if (index > maxIndex()) index = 0;
      update();
    }

    arrows.forEach(function (a) {
      a.addEventListener("click", function () {
        go(parseInt(a.getAttribute("data-dir"), 10) || 1);
      });
    });

    dots.forEach(function (d, i) {
      d.addEventListener("click", function () {
        index = i;
        update();
      });
    });

    // Touch / swipe support
    var startX = null;
    track.addEventListener("touchstart", function (e) {
      startX = e.touches[0].clientX;
    }, { passive: true });
    track.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      startX = null;
    });

    window.addEventListener("resize", update);
    update();
  }

  /* -------- FAQ accordion: keep only one open at a time -------- */
  function singleOpenFaq() {
    var items = Array.prototype.slice.call(document.querySelectorAll(".faq details"));
    items.forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (d.open) {
          items.forEach(function (other) {
            if (other !== d) other.open = false;
          });
        }
      });
    });
  }

  /* -------- Snap / drag carousel (fichas) -------- */
  function snapCarousel(wrapId, trackId, dotsId) {
    var wrap = document.getElementById(wrapId);
    var track = document.getElementById(trackId);
    var dotsWrap = document.getElementById(dotsId);
    if (!wrap || !track) return;

    var slides = Array.prototype.slice.call(track.children);
    var prev = wrap.querySelector(".fc-prev");
    var next = wrap.querySelector(".fc-next");

    // Build dots
    var dots = [];
    if (dotsWrap) {
      slides.forEach(function (_, i) {
        var b = document.createElement("button");
        b.className = "d" + (i === 0 ? " on" : "");
        b.setAttribute("aria-label", "Ir para a ficha " + (i + 1));
        b.addEventListener("click", function () { scrollToIndex(i); });
        dotsWrap.appendChild(b);
        dots.push(b);
      });
    }

    function current() {
      // Closest slide to the viewport center
      var center = track.scrollLeft + track.clientWidth / 2;
      var best = 0, bestDist = Infinity;
      slides.forEach(function (s, i) {
        var c = s.offsetLeft + s.offsetWidth / 2;
        var d = Math.abs(c - center);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      return best;
    }

    function scrollToIndex(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      var s = slides[i];
      var target = s.offsetLeft - (track.clientWidth - s.offsetWidth) / 2;
      track.scrollTo({ left: target, behavior: "smooth" });
    }

    function update() {
      var idx = current();
      dots.forEach(function (d, i) { d.classList.toggle("on", i === idx); });
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    }

    if (prev) prev.addEventListener("click", function () { scrollToIndex(current() - 1); });
    if (next) next.addEventListener("click", function () { scrollToIndex(current() + 1); });

    var ticking = false;
    track.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { update(); ticking = false; });
    }, { passive: true });
    window.addEventListener("resize", update);

    // Drag with mouse (touch is native)
    var down = false, startX = 0, startScroll = 0, moved = false;
    track.addEventListener("mousedown", function (e) {
      down = true; moved = false; startX = e.pageX; startScroll = track.scrollLeft;
      track.style.cursor = "grabbing";
    });
    window.addEventListener("mouseup", function () {
      if (down) { down = false; track.style.cursor = ""; if (moved) scrollToIndex(current()); }
    });
    window.addEventListener("mousemove", function (e) {
      if (!down) return;
      var dx = e.pageX - startX;
      if (Math.abs(dx) > 3) moved = true;
      track.scrollLeft = startScroll - dx;
      e.preventDefault();
    });
    track.querySelectorAll("img").forEach(function (img) {
      img.addEventListener("dragstart", function (e) { e.preventDefault(); });
    });

    update();
  }

  /* -------- Lightbox: ampliar imagem ao clicar (ignora arraste) -------- */
  function lightbox(trackId) {
    var track = document.getElementById(trackId);
    var box = document.getElementById("lightbox");
    var img = document.getElementById("lbImg");
    var close = document.getElementById("lbClose");
    if (!track || !box || !img) return;

    var imgs = Array.prototype.slice.call(track.querySelectorAll("img"));
    var downX = 0, downY = 0, dragged = false;

    imgs.forEach(function (el) {
      el.addEventListener("pointerdown", function (e) {
        downX = e.clientX; downY = e.clientY; dragged = false;
      });
      el.addEventListener("pointermove", function (e) {
        if (Math.abs(e.clientX - downX) > 6 || Math.abs(e.clientY - downY) > 6) dragged = true;
      });
      el.addEventListener("click", function () {
        if (dragged) return; // foi arraste, não abre
        var thumb = el.getAttribute("src");
        // usa a versão em alta resolução da pasta hd/ (mesmo nome do arquivo)
        var hd = thumb.replace(/assets\/(?!hd\/)/, "assets/hd/");
        var full = new Image();
        full.onload = function () { img.src = hd; };
        full.onerror = function () { img.src = thumb; }; // fallback se não houver HD
        full.src = hd;
        img.src = thumb;                 // mostra algo na hora, troca pelo HD ao carregar
        img.alt = el.getAttribute("alt") || "";
        box.hidden = false;
        document.body.style.overflow = "hidden";
      });
    });

    function hide() {
      box.hidden = true;
      img.src = "";
      document.body.style.overflow = "";
    }
    if (close) close.addEventListener("click", hide);
    box.addEventListener("click", function (e) {
      if (e.target !== close && e.target !== img) hide(); // clicou fora da imagem
    });
    img.addEventListener("click", hide); // clicar na própria imagem também fecha
    document.addEventListener("keydown", function (e) {
      if (!box.hidden && (e.key === "Escape" || e.key === "Esc")) hide();
    });
  }

  /* -------- Data de hoje na barra de desconto -------- */
  function todayInTopbar() {
    var el = document.getElementById("topbarDate");
    if (!el) return;
    var d = new Date();
    var dia = ("0" + d.getDate()).slice(-2);
    var mes = ("0" + (d.getMonth() + 1)).slice(-2);
    el.textContent = dia + "/" + mes + "/" + d.getFullYear();
  }

  /* -------- Popup de upsell (ao clicar no Básico) -------- */
  function upsellPopup() {
    var btns = document.querySelectorAll(".js-basico");
    var modal = document.getElementById("upsell");
    if (!btns.length || !modal) return;
    var closeBtn = document.getElementById("upsellClose");
    var declineBtn = document.getElementById("upsellDecline");
    var basicHref = btns[0].getAttribute("href");
    var proceeding = false;

    function open() {
      modal.hidden = false;
      document.body.style.overflow = "hidden";
    }
    function close() {
      modal.hidden = true;
      document.body.style.overflow = "";
    }
    function goBasic() {
      proceeding = true;
      close();
      window.location.href = basicHref;
    }

    // Intercepta o clique nos botões do Básico e mostra a oferta.
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function (e) {
        if (proceeding) return; // deixa seguir quando a pessoa recusa
        e.preventDefault();
        basicHref = this.getAttribute("href");
        open();
      });
    }

    if (declineBtn) declineBtn.addEventListener("click", goBasic);
    if (closeBtn) closeBtn.addEventListener("click", close);
    // Clicar fora da caixa fecha (sem ir para o checkout).
    modal.addEventListener("click", function (e) {
      if (e.target === modal) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.hidden) close();
    });
  }

  /* -------- Init -------- */
  document.addEventListener("DOMContentLoaded", function () {
    makeCarousel("bonusTrack", "bonusDots", { perView: 3 });
    snapCarousel("fichaCarousel", "fichaTrack", "fichaDots");
    snapCarousel("testiCarousel", "testiTrack", "testiDots");
    lightbox("fichaTrack");
    todayInTopbar();
    singleOpenFaq();
    upsellPopup();
  });
})();
