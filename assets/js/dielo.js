(function () {
  "use strict";

  var esc = window.Site.escapeHtml;
  var works = window.WORKS || [];
  var root = document.getElementById("work");

  var slug = new URLSearchParams(window.location.search).get("id");
  var index = works.findIndex(function (w) { return w.slug === slug; });
  var work = works[index];

  if (!work) {
    document.title = "Dielo sa nenašlo — Chiara Kubek";
    root.innerHTML =
      '<div class="not-found">' +
        '<p class="eyebrow">404</p>' +
        "<h1>Dielo sa nenašlo</h1>" +
        '<p>Toto dielo neexistuje alebo bolo presunuté.</p>' +
        '<a class="back" href="index.html#diela">← späť na diela</a>' +
      "</div>";
    return;
  }

  document.title = work.title + " — Chiara Kubek";
  var metaDescription = document.querySelector('meta[name="description"]');
  var firstText = work.description.find(function (p) { return typeof p === "string"; });
  if (metaDescription && firstText) metaDescription.setAttribute("content", firstText.slice(0, 160));

  function descriptionHtml(blocks) {
    return blocks.map(function (block) {
      if (typeof block === "string") return "<p>" + esc(block) + "</p>";
      if (block.heading) return "<h3>" + esc(block.heading) + "</h3>";
      return "";
    }).join("");
  }

  function metaRow(label, value) {
    if (!value) return "";
    return "<div><dt>" + label + "</dt><dd>" + esc(value) + "</dd></div>";
  }

  function videoHtml(video) {
    if (video.vimeo) {
      var src = "https://player.vimeo.com/video/" + encodeURIComponent(video.vimeo) +
        "?dnt=1&title=0&byline=0&portrait=0&color=d9a05b";
      return '<div class="video-frame reveal"><iframe src="' + src + '" title="' + esc(work.title) +
        '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>';
    }
    if (video.src) {
      var poster = video.poster ? ' poster="' + esc(video.poster) + '"' : "";
      var year = work.year != null ? String(work.year) : "";
      return '<figure class="video-frame reveal" data-video-player>' +
        '<div class="video-stage">' +
          '<video playsinline preload="metadata" tabindex="0"' + poster +
            ' src="' + esc(video.src) + '" aria-label="' + esc(work.title) + '"></video>' +
          '<div class="video-hint" aria-hidden="true"><span class="video-hint-fill"></span></div>' +
          '<div class="video-controls">' +
            '<button type="button" class="video-play" aria-label="Prehrať">' +
              '<svg class="video-icon video-icon-play" viewBox="0 0 16 16" aria-hidden="true"><path d="M5.2 3.4v9.2L13 8 5.2 3.4Z"/></svg>' +
              '<svg class="video-icon video-icon-pause" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5h2.1v9H5v-9Zm3.9 0H11v9H8.9v-9Z"/></svg>' +
            "</button>" +
            '<span class="video-time" aria-live="off">0:00 / 0:00</span>' +
            '<button type="button" class="video-mute" aria-label="Stlmiť zvuk" aria-pressed="false">' +
              '<svg class="video-icon video-icon-sound" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 9.2h3.1L12 5.8v12.4L7.6 14.8H4.5V9.2Z"/><path d="M15.1 9.1a3.4 3.4 0 0 1 0 5.8"/><path d="M17.4 7a6.2 6.2 0 0 1 0 10"/></svg>' +
              '<svg class="video-icon video-icon-muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 9.2h3.1L12 5.8v12.4L7.6 14.8H4.5V9.2Z"/><path d="m15.2 9.2 5 5.6M20.2 9.2l-5 5.6"/></svg>' +
            "</button>" +
            '<div class="video-volume" role="slider" tabindex="0" aria-label="Hlasitosť" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" aria-valuetext="50%">' +
              '<span class="video-volume-track"><span class="video-volume-fill"></span></span>' +
              '<span class="video-volume-thumb"></span>' +
            "</div>" +
            '<button type="button" class="video-fullscreen" aria-label="Celá obrazovka">' +
              '<svg class="video-icon video-icon-expand" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5H4.5V8M16 4.5h3.5V8M20 16v3.5h-3.5M4.5 16v3.5H8"/></svg>' +
              '<svg class="video-icon video-icon-compress" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8H4.5M8 8V4.5M16 8h3.5M16 8V4.5M16 16h3.5M16 16v3.5M8 16H4.5M8 16v3.5"/></svg>' +
            "</button>" +
            '<div class="video-scrubber" role="slider" tabindex="0" aria-label="Posun vo videu" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0" aria-valuetext="0:00">' +
              '<span class="video-scrubber-track"><span class="video-scrubber-fill"></span></span>' +
              '<span class="video-scrubber-thumb"></span>' +
            "</div>" +
          "</div>" +
        "</div>" +
        '<figcaption class="video-meta">' +
          '<span class="video-meta-title">' + esc(work.title) + "</span>" +
          '<span class="video-meta-info">' + esc(year) + '<span class="video-meta-duration"></span></span>' +
        "</figcaption>" +
      "</figure>";
    }
    return "";
  }

  function pagerLink(target, cls, label) {
    if (!target) return "<span></span>";
    return '<a class="' + cls + '" href="dielo.html?id=' + encodeURIComponent(target.slug) + '">' +
      '<span class="eyebrow">' + label + "</span>" +
      '<span class="pager-title">' + esc(target.title) + "</span></a>";
  }

  var videos = work.videos || [];
  var images = (work.images || []).filter(function (src) {
    return src && src !== work.cover;
  });

  root.innerHTML =
    '<a class="back reveal" href="index.html#diela">← všetky diela</a>' +
    '<h1 class="detail-title reveal" style="--delay:100ms">' + esc(work.title) + "</h1>" +
    '<div class="detail-cover reveal" style="--delay:200ms">' +
      '<img src="' + esc(work.cover) + '" alt="' + esc(work.title) + '">' +
    "</div>" +
    '<div class="detail-body">' +
      '<dl class="facts detail-meta reveal">' +
        metaRow("Rok", work.year != null ? String(work.year) : "") +
        metaRow("Médium", work.type) +
        metaRow("Skupina", (function () {
          var cat = (window.CATEGORIES || []).find(function (c) { return c.id === work.category; });
          return cat ? cat.label : "";
        })()) +
        metaRow("Ateliér", work.course) +
        metaRow("Téma", work.theme) +
        metaRow("Kontext", work.context) +
      "</dl>" +
      '<div class="detail-text reveal" style="--delay:120ms">' + descriptionHtml(work.description) + "</div>" +
    "</div>" +
    (videos.length
      ? '<section class="media-block"><h2 class="reveal">Video</h2><div class="videos">' +
          videos.map(videoHtml).join("") + "</div></section>"
      : "") +
    (images.length
      ? '<section class="media-block"><h2 class="reveal">Galéria</h2><div class="gallery">' +
          images.map(function (src, i) {
            return '<button type="button" class="reveal" style="--delay:' + (i % 3) * 100 + 'ms" data-index="' + i + '" aria-label="Zväčšiť obrázok ' + (i + 1) + '">' +
              '<img src="' + esc(src) + '" alt="' + esc(work.title) + " – obrázok " + (i + 1) + '" loading="lazy" decoding="async"></button>';
          }).join("") + "</div></section>"
      : "") +
    '<nav class="pager" aria-label="Ďalšie diela">' +
      pagerLink(works[index - 1], "prev", "← predchádzajúce") +
      pagerLink(works[index + 1], "next", "nasledujúce →") +
    "</nav>";

  window.Site.reveal(root);

  /* ---------- Lightbox ---------- */

  var lightbox = document.getElementById("lightbox");
  var lbImg = lightbox.querySelector("img");
  var lbCount = lightbox.querySelector(".lb-count");
  var current = 0;
  var lastFocus = null;

  function show(i) {
    current = (i + images.length) % images.length;
    lbImg.src = images[current];
    lbImg.alt = work.title + " – obrázok " + (current + 1);
    lbCount.textContent = (current + 1) + " / " + images.length;
  }

  function open(i) {
    lastFocus = document.activeElement;
    show(i);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    lightbox.querySelector(".lb-close").focus();
  }

  function close() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }

  var single = images.length < 2;
  lightbox.querySelector(".lb-prev").hidden = single;
  lightbox.querySelector(".lb-next").hidden = single;

  root.addEventListener("click", function (e) {
    var btn = e.target.closest(".gallery button");
    if (btn) open(Number(btn.dataset.index));
  });

  lightbox.querySelector(".lb-close").addEventListener("click", close);
  lightbox.querySelector(".lb-prev").addEventListener("click", function () { show(current - 1); });
  lightbox.querySelector(".lb-next").addEventListener("click", function () { show(current + 1); });
  lightbox.addEventListener("click", function (e) {
    if (e.target === lightbox) close();
  });

  document.addEventListener("keydown", function (e) {
    if (!lightbox.classList.contains("is-open")) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowLeft" && !single) show(current - 1);
    else if (e.key === "ArrowRight" && !single) show(current + 1);
  });
})();
