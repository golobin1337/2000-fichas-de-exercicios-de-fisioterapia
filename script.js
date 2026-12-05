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

  /* -------- Infinite marquee: duplicate items for a seamless loop -------- */
  function infiniteMarquee(trackId) {
    var track = document.getElementById(trackId);
    if (!track) return;
    var originals = Array.prototype.slice.call(track.children);
    originals.forEach(function (node) {
      var clone = node.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
    });
  }

  /* -------- Init -------- */
  document.addEventListener("DOMContentLoaded", function () {
    makeCarousel("bonusTrack", "bonusDots", { perView: 3 });
    makeCarousel("testiTrack", "testiDots", { perView: 3 });
    infiniteMarquee("fichaTrack");
    singleOpenFaq();
  });
})();
