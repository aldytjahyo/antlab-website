// Animasi AntLab — Standar UIUX Motion v1: stagger 40ms, reduced motion dihormati.
(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Scroll reveal sekali jalan dengan stagger 40ms
  var revealEls = document.querySelectorAll(".reveal");
  if (reduced || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry, i) {
        if (entry.isIntersecting) {
          entry.target.style.transitionDelay = (i % 4) * 40 + "ms";
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  // Filter katalog
  var filters = document.getElementById("filters");
  if (filters) {
    filters.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      filters.querySelectorAll("button").forEach(function (b) {
        b.classList.toggle("on", b === btn);
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      document.querySelectorAll(".card[data-cat]").forEach(function (card) {
        var show = btn.dataset.f === "semua" || card.dataset.cat === btn.dataset.f;
        card.classList.toggle("hide", !show);
      });
    });
  }

  // Parallax ringan trio HP mengikuti mouse (desktop saja)
  var phones = document.getElementById("phones");
  if (phones && !reduced && window.matchMedia("(pointer:fine)").matches) {
    var hero = document.querySelector(".hero");
    hero.addEventListener("mousemove", function (e) {
      var r = phones.getBoundingClientRect();
      var dx = (e.clientX - r.left) / r.width - 0.5;
      var dy = (e.clientY - r.top) / r.height - 0.5;
      phones.style.transform = "rotateY(" + dx * 6 + "deg) rotateX(" + (-dy * 6) + "deg)";
    });
    hero.addEventListener("mouseleave", function () { phones.style.transform = ""; });
  }
})();
