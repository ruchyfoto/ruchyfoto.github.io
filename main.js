(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- progress bar ---------- */
  var bar = document.getElementById('progressBar');

  /* ---------- top bar ---------- */
  var topbar = document.getElementById('topbar');

  /* ---------- camera stage ---------- */
  var lensSection = document.getElementById('mirada');
  var stage = lensSection ? lensSection.querySelector('.stage') : null;
  var cam = document.getElementById('cam');
  var emerge = document.getElementById('emerge');
  var camFront = cam ? cam.querySelector('.cam-front') : null;
  var camBack = cam ? cam.querySelector('.cam-back') : null;
  var lines = Array.prototype.slice.call(document.querySelectorAll('.line'));

  function updateCamera() {
    if (!lensSection || !stage) return;
    var rect = lensSection.getBoundingClientRect();
    var total = rect.height - window.innerHeight;
    var p = clamp(-rect.top / (total || 1), 0, 1);
    stage.style.setProperty('--p', p.toFixed(4));
    var sc = 0.86 + p * 1.4;
    var ty = -2 + p * 6;
    if (cam && !reduce) {
      /* a slow, visible turn that comes to rest with the rear LCD facing us */
      var sp = clamp((p - 0.04) / 0.58, 0, 1);
      var spin = sp * sp * (3 - 2 * sp);
      var ry = -18 + spin * 198;
      var rx = 10 - p * 22;
      var rz = -3 + p * 6 + 5 * Math.sin(Math.PI * sp);
      cam.style.transform =
        'translate3d(0,' + ty.toFixed(2) + 'vh,0) rotateZ(' + rz.toFixed(2) + 'deg) rotateX(' + rx.toFixed(2) +
        'deg) rotateY(' + ry.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
      if (camFront && camBack) {
        var facing = Math.cos(ry * Math.PI / 180);
        camFront.style.opacity = facing >= 0 ? '1' : '0';
        camBack.style.opacity = facing >= 0 ? '0' : '1';
      }
      var fadeIn = Math.min(1, 0.5 + p * 3.2);
      var fadeOut = 1 - clamp((p - 0.78) / 0.22, 0, 1);
      cam.style.opacity = (fadeIn * fadeOut).toFixed(3);
    }
    if (emerge && !reduce) {
      /* the first photo comes out of the rear LCD towards the viewer */
      var ep = clamp((p - 0.60) / 0.40, 0, 1);
      var e = ep * ep * (3 - 2 * ep);
      var ez = -900 + e * 900;
      var es = 0.18 + e * 0.82;
      var camW = Math.min(window.innerWidth * 0.84, 560);
      var camH = camW * 360 / 480;
      var startX = (0.3875 - 0.5) * camW * sc;
      var startY = (-0.03 + ty / 100) * window.innerHeight + (0.5444 - 0.5) * camH * sc;
      var offX = startX * (1 - e);
      var offY = startY * (1 - e);
      emerge.style.transform =
        'translate3d(calc(-50% + ' + offX.toFixed(1) + 'px),calc(-50% + ' + offY.toFixed(1) + 'px),' +
        ez.toFixed(1) + 'px) rotateY(' + ((1 - e) * 10).toFixed(2) + 'deg) scale(' + es.toFixed(3) + ')';
      emerge.style.opacity = (ep <= 0 ? 0 : Math.min(1, ep * 3)).toFixed(3);
    }
    lines.forEach(function (el) {
      var a = parseFloat(el.dataset.a), b = parseFloat(el.dataset.b);
      var o = 0;
      if (p > a && p < b) {
        var mid = (a + b) / 2;
        var half = (b - a) / 2;
        o = 1 - Math.abs(p - mid) / half;
        o = clamp(o * 1.7, 0, 1);
      }
      el.style.opacity = o.toFixed(3);
      el.style.transform = 'translate3d(0,' + ((1 - o) * 12).toFixed(1) + 'px,0)';
    });
  }

  /* ---------- reveal ---------- */
  var revealables = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    revealables.forEach(function (el) { io.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- parallax on gallery images ---------- */
  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot img'));

  function updateParallax() {
    if (reduce) return;
    var vh = window.innerHeight;
    for (var i = 0; i < shots.length; i++) {
      var img = shots[i];
      var r = img.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      var progress = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
      var shift = clamp(progress, -1.4, 1.4) * -14;
      img.style.transform = 'translate(0,' + shift.toFixed(2) + 'px) scale(1.045)';
    }
  }

  /* ---------- scroll loop ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.pageYOffset;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
      if (topbar) topbar.classList.toggle('visible', y > window.innerHeight * 0.55);
      updateCamera();
      updateParallax();
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- gallery filters ---------- */
  var filterBar = document.getElementById('filters');
  var filterBtns = filterBar ? Array.prototype.slice.call(filterBar.querySelectorAll('.filter')) : [];
  if (filterBar) {
    var counts = { all: 0 };
    var shotList = Array.prototype.slice.call(document.querySelectorAll('.shot'));
    shotList.forEach(function (f) {
      counts.all++;
      var c = f.dataset.cat;
      counts[c] = (counts[c] || 0) + 1;
    });
    filterBtns.forEach(function (b) {
      var n = counts[b.dataset.filter];
      var sp = b.querySelector('span');
      if (sp && n) sp.textContent = n;
    });
    filterBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.dataset.filter;
        shotList.forEach(function (f) {
          var on = key === 'all' || f.dataset.cat === key;
          f.classList.toggle('hide', !on);
          if (on) f.classList.add('in');
        });
        filterBtns.forEach(function (o) {
          var active = o === b;
          o.classList.toggle('on', active);
          o.setAttribute('aria-selected', active ? 'true' : 'false');
        });
      });
    });
  }

  /* ---------- lightbox ---------- */
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lbImg');
  var lbCap = document.getElementById('lbCap');
  var figures = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  var current = 0;

  function visible() {
    return figures.filter(function (f) { return !f.classList.contains('hide'); });
  }
  function show(i) {
    var arr = visible();
    if (!arr.length) return;
    current = (i + arr.length) % arr.length;
    var fig = arr[current];
    var img = fig.querySelector('img');
    var full = img.dataset.full || img.currentSrc || img.src;
    lbImg.src = full;
    lbImg.alt = img.alt || '';
    lbCap.textContent = ('0' + (current + 1)).slice(-2) + ' / ' + ('0' + arr.length).slice(-2);
  }
  function open(fig) {
    var i = visible().indexOf(fig);
    if (i < 0) i = 0;
    show(i);
    document.body.classList.add('lb-open');
    lb.hidden = false;
    requestAnimationFrame(function () { lb.classList.add('open'); });
    document.body.style.overflow = 'hidden';
  }
  function close() {
    lb.classList.remove('open');
    document.body.classList.remove('lb-open');
    document.body.style.overflow = '';
    setTimeout(function () { lb.hidden = true; lbImg.src = ''; }, 320);
  }

  figures.forEach(function (fig) {
    fig.querySelector('.frame').addEventListener('click', function () { open(fig); });
    fig.querySelector('.frame').style.cursor = 'zoom-in';
  });
  document.getElementById('lbClose').addEventListener('click', close);
  document.getElementById('lbPrev').addEventListener('click', function (e) { e.stopPropagation(); show(current - 1); });
  document.getElementById('lbNext').addEventListener('click', function (e) { e.stopPropagation(); show(current + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lb-figure')) close(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
  var tx = 0;
  lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    var dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 45) show(current + (dx < 0 ? 1 : -1));
  }, { passive: true });

  /* ---------- screenshot helper (?shot=PIXELS) ---------- */
  var m = /[?&]shot=(\d+)/.exec(location.search);
  if (m) {
    var y0 = parseInt(m[1], 10);
    document.documentElement.style.scrollBehavior = 'auto';
    var jump = function () { window.scrollTo(0, y0); onScroll(); };
    jump();
    window.addEventListener('load', function () {
      jump();
      setTimeout(jump, 120);
      setTimeout(jump, 600);
    });
  }
})();
