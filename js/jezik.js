/* ===========================================================================
   JEZIK (15.12.2026): SR · EN · HU bez nove strane, kao na Skaski — tekst se
   zamuti i nestane, zameni se i vrati. Izbor se pamti (localStorage).

   Kako: pre sajt.js (deli naslove na reči, dekodira nadnaslove…) ovaj fajl
   obiđe stranu i zapamti srpski HTML svake „rečenice" = najvišeg elementa
   koji direktno sadrži tekst (h1 sa <em> unutra je jedna rečenica, ne tri).
   Prevod je rečnik srpski-HTML → prevod-HTML u js/prevod-<jezik>.js
   (pravi ga napravi.js iz prevodi/<jezik>.json); učitava se tek kad zatreba.
   Ikone (<svg>) se u ključu i prevodu pišu kao <svg/> i vraćaju se na mesto.
   Ako prevod nekog ključa fali, ostaje srpski (i javi se u konzoli).

   Skripte sa svojim tekstom (terminal, forma, faze) traže prevod preko
   CSJezik.t('srpski tekst') i slušaju događaj 'cs-jezik'.
   =========================================================================== */
(function () {
  'use strict';
  var JEZICI = { sr: 'Srpski', en: 'English', hu: 'Magyar' };
  var PRESKOCI = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, svg: 1, SVG: 1, TEXTAREA: 1, PRE: 1, CODE: 1 };
  var SVG_RE = /<svg[\s\S]*?<\/svg>/g;
  var norm = function (s) { return s.replace(/\s+/g, ' ').trim(); };

  var jedinice = [];        /* { el, sr (pun HTML), kljuc, svgovi[] } */
  var atributi = [];        /* { el, ime, sr } */
  var naslov = { sr: document.title };
  var opis = document.querySelector('meta[name="description"]');
  var trenutni = 'sr';
  var recnici = { sr: null };

  /* --------------------------------------------------------------- popis */
  function imaTekst(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && /\p{L}/u.test(n.nodeValue)) return true;
    return false;
  }
  function obidji(el) {
    if (PRESKOCI[el.tagName] || el.id === 'uvod' || el.hasAttribute('data-ne-prevodi')) return;
    if (imaTekst(el)) {
      var html = el.innerHTML, svgovi = html.match(SVG_RE) || [];
      jedinice.push({ el: el, sr: html, kljuc: norm(html.replace(SVG_RE, '<svg/>')), svgovi: svgovi });
      el.setAttribute('data-j', jedinice.length - 1);
      return;
    }
    for (var c = el.firstElementChild; c; c = c.nextElementSibling) obidji(c);
  }
  obidji(document.body);
  /* tekst u atributima koji se vidi ili čita naglas */
  Array.prototype.forEach.call(document.querySelectorAll('[placeholder],[data-ime],[data-naslov],[aria-label]'), function (el) {
    ['placeholder', 'data-ime', 'data-naslov', 'aria-label'].forEach(function (ime) {
      var v = el.getAttribute(ime);
      if (v && /\p{L}/u.test(v)) atributi.push({ el: el, ime: ime, sr: v });
    });
  });

  /* ------------------------------------------------------------ primena */
  function prevedi(kljuc, r) { return r && Object.prototype.hasOwnProperty.call(r, kljuc) ? r[kljuc] : null; }
  function t(sr) {
    if (trenutni === 'sr') return sr;
    var p = prevedi(norm(sr), recnici[trenutni]);
    return p == null ? sr : p;
  }
  /* naslovi koji se dele na reči (sajt.js zove isto ovo) */
  function podeli(el) {
    var i = 0;
    (function obidji(cvor) {
      Array.prototype.slice.call(cvor.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (d) {
            if (!d) return;
            if (/^\s+$/.test(d)) { frag.appendChild(document.createTextNode(' ')); return; }
            var s = document.createElement('span'); s.className = 'rec';
            var u = document.createElement('span'); u.textContent = d; s.style.setProperty('--i', i++);
            s.appendChild(u); frag.appendChild(s);
          });
          cvor.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') obidji(n);
      });
    })(el);
  }

  var fali = {};
  function upisi(jezik) {
    var r = recnici[jezik];
    jedinice.forEach(function (j, idx) {
      var html;
      if (jezik === 'sr') html = j.sr;
      else {
        var p = prevedi(j.kljuc, r);
        if (p == null) { if (!fali[j.kljuc]) { fali[j.kljuc] = 1; console.warn('[jezik] fali ' + jezik + ':', j.kljuc); } html = j.sr; }
        else { var k = 0; html = p.replace(/<svg\/>/g, function () { return j.svgovi[k++] || ''; }); }
      }
      /* svi elementi sa istim brojem — tekuća traka se duplira kloniranjem */
      Array.prototype.forEach.call(document.querySelectorAll('[data-j="' + idx + '"]'), function (el) {
        if (el.innerHTML === html) return;
        el.innerHTML = html;
        if (el.hasAttribute('data-split') && el.__podeljen) podeli(el);
      });
    });
    atributi.forEach(function (a) { a.el.setAttribute(a.ime, jezik === 'sr' ? a.sr : (prevedi(norm(a.sr), r) || a.sr)); });
    document.title = jezik === 'sr' ? naslov.sr : (prevedi(norm(naslov.sr), r) || naslov.sr);
    if (opis) { if (!opis.__sr) opis.__sr = opis.content; opis.content = jezik === 'sr' ? opis.__sr : (prevedi(norm(opis.__sr), r) || opis.__sr); }
    document.documentElement.lang = jezik === 'sr' ? 'sr-Latn' : jezik;
    trenutni = jezik;
    Array.prototype.forEach.call(document.querySelectorAll('[data-jezik]'), function (b) {
      b.classList.toggle('akt', b.getAttribute('data-jezik') === jezik);
      b.setAttribute('aria-pressed', b.getAttribute('data-jezik') === jezik);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.jezik-tren'), function (s) { s.textContent = jezik.toUpperCase(); });
    document.dispatchEvent(new CustomEvent('cs-jezik', { detail: jezik }));
  }

  function ucitaj(jezik) {
    if (recnici[jezik] !== undefined || jezik === 'sr') return Promise.resolve();
    if (window.CS_PREVOD && window.CS_PREVOD[jezik]) { recnici[jezik] = window.CS_PREVOD[jezik]; return Promise.resolve(); }
    return new Promise(function (ok, ne) {
      var s = document.createElement('script');
      s.src = 'js/prevod-' + jezik + '.js?v=' + (window.CS_VERZIJA || '');
      s.onload = function () { recnici[jezik] = (window.CS_PREVOD || {})[jezik] || {}; ok(); };
      s.onerror = ne;
      document.head.appendChild(s);
    });
  }

  var MIRNO = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function postavi(jezik, saAnimacijom) {
    if (!JEZICI[jezik] || jezik === trenutni) return;
    try { localStorage.setItem('cs-jezik', jezik); } catch (e) { /* privatni prozor */ }
    ucitaj(jezik).then(function () {
      if (!saAnimacijom || MIRNO) { upisi(jezik); return; }
      /* samo ono što je na ekranu se animira — ostalo se menja odmah, nevidljivo */
      var vidljivi = jedinice.map(function (j) { return j.el; }).filter(function (el) {
        var r = el.getBoundingClientRect(); return r.bottom > -40 && r.top < innerHeight + 40 && r.width;
      });
      vidljivi.forEach(function (el, i) { el.style.setProperty('--ji', Math.min(i, 14)); el.classList.add('j-menja'); });
      setTimeout(function () {
        upisi(jezik);
        requestAnimationFrame(function () {
          vidljivi.forEach(function (el) { el.classList.remove('j-menja'); el.classList.add('j-vraca'); });
          setTimeout(function () { vidljivi.forEach(function (el) { el.classList.remove('j-vraca'); }); }, 900);
        });
      }, 380);
    }).catch(function () { console.warn('[jezik] prevod nije učitan: ' + jezik); });
  }

  /* ----------------------------------------------------------- prekidač */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-jezik]');
    if (b) { e.preventDefault(); postavi(b.getAttribute('data-jezik'), true); zatvori(); return; }
    var dug = e.target.closest('.jezik > button');
    if (dug) { var j = dug.parentNode, o = !j.classList.contains('otvoren'); zatvori(); j.classList.toggle('otvoren', o); dug.setAttribute('aria-expanded', o); return; }
    if (!e.target.closest('.jezik')) zatvori();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') zatvori(); });
  function zatvori() {
    Array.prototype.forEach.call(document.querySelectorAll('.jezik.otvoren'), function (j) {
      j.classList.remove('otvoren'); var d = j.querySelector('button'); if (d) d.setAttribute('aria-expanded', 'false');
    });
  }

  window.CSJezik = {
    t: t, podeli: podeli, postavi: postavi, get jezik() { return trenutni; },
    /* za prevodioca: svi ključevi ove strane (rečenice, atributi, naslov, opis) */
    kljucevi: function () {
      var k = jedinice.map(function (j) { return j.kljuc; })
        .concat(atributi.map(function (a) { return norm(a.sr); }), [norm(naslov.sr)], opis ? [norm(opis.__sr || opis.content)] : []);
      return k.filter(function (x, i) { return k.indexOf(x) === i; });
    }
  };

  /* ------------------------------------------------- početni jezik */
  var sacuvan = 'sr';
  try { sacuvan = localStorage.getItem('cs-jezik') || 'sr'; } catch (e) { /* nema skladišta */ }
  if (sacuvan !== 'sr' && JEZICI[sacuvan]) {
    /* prevod je već stigao iz <head> (document.write) — upis pre sajt.js, bez treptaja */
    ucitaj(sacuvan).then(function () { upisi(sacuvan); document.documentElement.classList.remove('j-ceka'); },
                        function () { document.documentElement.classList.remove('j-ceka'); });
  } else document.documentElement.classList.remove('j-ceka');
})();
