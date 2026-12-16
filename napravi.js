/* ===========================================================================
   napravi.js — sastavlja strane sajta Connect Software Solutions.

   Sadržaj svake strane je u `strane/<ime>.html` (samo telo, bez zaglavlja).
   Prvi red je meta: <!--META {"naslov": "...", "opis": "...", "meni": "..."} -->
   Zaglavlje, podnožje, ikone i mokapi proizvoda su ovde, na jednom mestu,
   da se meni ne raziđe po stranama.

   Pokretanje: `node napravi.js` → gotove strane u korenu (index.html ...),
   plus sitemap.xml i robots.txt za DOMEN.
   Strane se otvaraju i duplim klikom — nema servera ni build alata.

   U tekstu strane:  {{ik:ime}}  = ikona,  {{mk:vidik|izlog|fioka}} = mokap,
                     {{demo:vidik|izlog|fioka}} = adresa demoa,
                     {{prijava:vidik|izlog|fioka}} = adresa prijave.
   =========================================================================== */
const fs = require('fs');
const path = require('path');

/* Konačna adresa sajta: canonical, og:url, JSON-LD, sitemap.xml i robots.txt
   idu na nju i dok sajt stoji na github.io. */
const DOMEN = 'https://pantheon.rs/';

const FIRMA = {
  ime: 'Connect Software Solutions',
  adresa: 'Futoška 35, 21000 Novi Sad',
  tel: '+381 21 662 0000', telHref: '+381216620000',
  mejl: 'office@connectsoftware.rs',   /* privremeno, dok se ne otvori info@pantheon.rs (Yandex) */
  mapa: 'https://maps.google.com/?q=Futo%C5%A1ka+35,+Novi+Sad'
};

/* Kontakt forma šalje upit Vidiku, a on ga preko Resend-a prosledi na FIRMA.mejl
   (PA_KONTAKT_MAIL). Sajt je statičan, pa nema svoj server za slanje. */
const KONTAKT = 'https://vidik.pantheon.rs/api/kontakt';

/* Aplikacije su od 15.12.2026 i na *.pantheon.rs (stare *.sajtpro.rs rade i
   dalje — na njima su konektori kod klijenata); sajt samo vodi do njih. */
const DEMO = {
  vidik: 'https://vidik.pantheon.rs/prijava.html?demo',
  izlog: 'https://izlog.pantheon.rs/s/demo/',
  fioka: 'https://fioka.pantheon.rs/'
};
/* Prijava: Vidik na prijavu (ne demo), Izlog na administraciju prodavnice,
   Fioka na svoj početni ekran. */
const PRIJAVA = {
  vidik: 'https://vidik.pantheon.rs/prijava.html',
  izlog: 'https://izlog.pantheon.rs/admin/',
  fioka: 'https://fioka.pantheon.rs/'
};

const IK = {
  vidik: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  izlog: '<path d="M3 9l2-5h14l2 5"/><path d="M3 9a3 3 0 006 0 3 3 0 006 0 3 3 0 006 0"/><path d="M5 12v8h14v-8"/><path d="M10 20v-5h4v5"/>',
  fioka: '<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
  proizvodnja: '<path d="M2 20h20"/><path d="M4 20V10l5 3v-3l5 3V6h4l2 14"/>',
  agencija: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h8"/>',
  maloprodaja: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h11l2-8H6.2"/>',
  javni: '<path d="M3 21h18M4 10h16M12 3l9 5H3z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8"/>',
  veleprodaja: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  usluge: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18"/>',
  baza: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  veza: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
  stit: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  knjiga: '<path d="M4 4h6a3 3 0 013 3v13a2 2 0 00-2-2H4z"/><path d="M20 4h-6a3 3 0 00-3 3v13a2 2 0 012-2h7z"/>',
  ljudi: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/><path d="M16 4.5a3.5 3.5 0 010 7M22 20c0-3-2-5.2-5-5.8"/>',
  osvezi: '<path d="M20 11a8 8 0 00-14.9-3.9L3 9"/><path d="M3 4v5h5"/><path d="M4 13a8 8 0 0014.9 3.9L21 15"/><path d="M21 20v-5h-5"/>',
  telefon: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 006 6L16 13l5 2v4a2 2 0 01-2 2A17 17 0 013 5a2 2 0 012-2"/>',
  mejl: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  igla: '<path d="M12 22s7-6.3 7-12a7 7 0 00-14 0c0 5.7 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  sat: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  oko: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  alat: '<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z"/>',
  graf: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  kamera: '<path d="M3 8h3l2-3h8l2 3h3v11H3z"/><circle cx="12" cy="13" r="3.5"/>',
  ulaz: '<path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4"/><path d="M10 17l5-5-5-5M15 12H3"/>',
  globus: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
  kljuc: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/>',
  prilog: '<path d="M20 11.5l-8.4 8.4a5 5 0 01-7.1-7.1l8.8-8.8a3.3 3.3 0 014.7 4.7l-8.8 8.8a1.7 1.7 0 01-2.4-2.4l8-8"/>',
  domen: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
  poruka: '<path d="M3 10v4h3l7 4V6L6 10z"/><path d="M17 9a4 4 0 010 6M19.5 6.5a7.5 7.5 0 010 11"/>',
  firme: '<rect x="3" y="8" width="8" height="13" rx="1"/><rect x="13" y="3" width="8" height="18" rx="1"/><path d="M6 12h2M6 16h2M16 7h2M16 11h2M16 15h2"/>',
  pravilo: '<path d="M4 6h16M4 12h10M4 18h6"/><path d="M16 16l2 2 4-4"/>',
  lupa: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  tema: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 000 18z" fill="currentColor"/>'
};
const ikona = (k, d = 24) => `<svg viewBox="0 0 24 24" width="${d}" height="${d}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IK[k] || ''}</svg>`;

const DRUSTVENE = {
  facebook: ['https://www.facebook.com/ConnectSoftware', '<path d="M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v7h4v-7h3l1-4h-4V8.5a.5.5 0 01.5-.5z"/>'],
  linkedin: ['https://www.linkedin.com/company/connect-software-solutions-novi-sad/', '<rect x="3" y="9" width="4" height="12"/><circle cx="5" cy="5" r="2"/><path d="M10 9h4v2c.6-1.2 2-2.2 4-2.2 3 0 4 2 4 5.2V21h-4v-6.5c0-1.6-.6-2.5-2-2.5s-2 1-2 2.5V21h-4z"/>'],
  instagram: ['https://www.instagram.com/connectsoftware_/', '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>']
};

const PROIZVODI = [
  ['vidik', 'Vidik', 'Brojevi i kontrole iz PANTHEON-a, na telefonu', '--k:var(--vidik)', 'brojevi i kontrole'],
  ['izlog', 'Izlog', 'Online prodavnica koja se puni iz PANTHEON-a', '--k:var(--izlog)', 'administracija prodavnice'],
  ['fioka', 'Fioka', 'Fiskalni računi sa telefona pravo u PANTHEON', '--k:var(--fioka)', 'računi sa telefona']
];

/* ---------------------------------------------------------------- mokapi */
const LINIJA = 'M0,86 C20,78 34,92 54,74 S88,44 110,54 S148,70 168,46 S206,30 228,40 S268,24 300,16';
const MK = {
  vidik: `<div class="mk" data-mk style="--k:var(--vidik)">
  <div class="mk-traka"><i></i><i></i><i></i><b>vidik · pregled</b><span class="mk-sk">● uživo</span></div>
  <div class="mk-telo" style="grid-template-rows:auto 1fr auto">
    <div class="mk-kpi">
      <div><small>Promet 12m</small><b>40,8 mil</b><em class="dole">▼ 30,0%</em></div>
      <div><small>Dospelo</small><b>135,9 mil</b><em class="siv">99% potraživanja</em></div>
      <div><small>Marža</small><b>54,2%</b><em class="gore">▲ 1,7 p.p.</em></div>
    </div>
    <div class="mk-red">
      <div class="mk-kartica"><small>Promet po mesecima</small>
        <svg class="mk-graf" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="gr-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4673d" stop-opacity=".45"/><stop offset="1" stop-color="#d4673d" stop-opacity="0"/></linearGradient></defs>
          <g class="mreza"><line x1="0" y1="30" x2="300" y2="30"/><line x1="0" y1="60" x2="300" y2="60"/><line x1="0" y1="90" x2="300" y2="90"/></g>
          <path class="pov" d="${LINIJA} L300,120 L0,120 Z"/><path class="lin" d="${LINIJA}"/>
        </svg>
      </div>
      <div class="mk-kartica"><small>Starost duga</small>
        <div class="mk-stubici"><span style="--h:38%;--i:0;--c:#5fcf9f"></span><span style="--h:56%;--i:1;--c:#e8c25a"></span><span style="--h:30%;--i:2;--c:#f0a05a"></span><span style="--h:92%;--i:3;--c:#ff7a5c"></span></div>
      </div>
    </div>
    <div class="mk-uzbuna"><i></i><span><b>POPDV je stariji 28 dana.</b> 10 dokumenata ne ulazi u oba obračuna.</span></div>
  </div>
</div>`,
  izlog: `<div class="mk" data-mk style="--k:var(--izlog)">
  <div class="mk-traka"><i></i><i></i><i></i><b>izlog · /s/vasa-firma</b><span class="mk-korpa">Korpa <b>3</b></span></div>
  <div class="mk-telo" style="grid-template-rows:auto 1fr">
    <div class="mk-rafovi">
      <div class="mk-art"><div class="sl" style="--a:#8a5a3c;--b:#c99a6e"></div><b>Kafa 250 g</b><small>690,00</small></div>
      <div class="mk-art izabran"><div class="sl" style="--a:#3d6e8c;--b:#8fc1d9"></div><b>Šolja, keramika</b><small>1.290,00</small></div>
      <div class="mk-art"><div class="sl" style="--a:#4c7a4f;--b:#a6cf8f"></div><b>Čaj, mešavina</b><small>480,00</small></div>
      <div class="mk-art"><div class="sl" style="--a:#7a4c6e;--b:#d29ac0"></div><b>Filter papir</b><small>220,00</small></div>
    </div>
    <div class="mk-kartica"><small>narudžbina sa sajta → PANTHEON</small>
      <div class="mk-tok">
        <div style="--i:0"><span>kupac poručio</span><span>WEB 683551397</span></div>
        <div style="--i:1"><span>zaliha proverena</span><span>skladište VP</span></div>
        <div style="--i:2"><span>narudžbina kupca</span><span>26-0100-000024</span></div>
        <div style="--i:3"><span>roba rezervisana</span><span>2 + 3 kom</span></div>
        <div style="--i:4" class="kraj"><span>mejl kupcu i firmi</span><span>poslat ✓</span></div>
      </div>
    </div>
  </div>
</div>`,
  fioka: `<div class="mk mk-fioka" data-mk data-ponovi="10000" style="--k:var(--fioka)">
  <div class="telefon"><div class="telefon-ekran">
    <div class="kamera">
      <div class="racun-papir"><i style="--w:55%"></i><i></i><i style="--w:80%"></i><i style="--w:70%"></i><i></i><div class="qr"></div></div>
      <div class="ram"><div class="zrak"></div></div>
    </div>
    <div class="list">
      <div class="st"><span>Prodavac</span><b>Pumpa kod mosta</b></div>
      <div class="st"><span>Iznos</span><b>8.364,29</b></div>
      <div class="st"><span>PDV 20%</span><b>1.394,05</b></div>
      <div class="vrste"><span class="da">Gorivo</span><span>Prevoz</span><span>Parking</span><span>Reprez.</span></div>
      <div class="potvrdi">U PANTHEON →</div>
    </div>
  </div></div>
  <div class="mk-tok">
    <div style="--i:0"><span>QR pročitan</span><span>pumpa kod mosta · 8.364,29</span></div>
    <div style="--i:1"><span>Poreska uprava</span><span>2 stavke · PDV 20%</span></div>
    <div style="--i:2"><span>dobavljač</span><span>nov — podaci iz APR-a</span></div>
    <div style="--i:3" class="kraj"><span>račun troška</span><span>6.970,24 + PDV 1.394,05 ✓</span></div>
  </div>
</div>`
};

/* ---------------------------------------------------------------- zupčanici
   Dva zupčanika istog modula, pa se zubi stvarno poklapaju; js/sajt.js ih
   okreće sa skrolom (mali brže, u suprotnom smeru, po odnosu broja zuba). */
function zupcanik(cx, cy, z, m, klasa) {
  const r = m * z / 2, ro = r + m, rr = r - 1.25 * m, p = 2 * Math.PI / z;
  const t = (a, rad) => (cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1);
  let d = '';
  for (let i = 0; i < z; i++) {
    const a = i * p;
    d += (i ? 'L' : 'M') + t(a, rr) + 'L' + t(a + p * .12, rr) + 'L' + t(a + p * .3, ro) + 'L' + t(a + p * .5, ro) + 'L' + t(a + p * .68, rr) + 'L' + t(a + p, rr);
  }
  const rupe = [];
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; rupe.push(`<circle cx="${(cx + r * .52 * Math.cos(a)).toFixed(1)}" cy="${(cy + r * .52 * Math.sin(a)).toFixed(1)}" r="${(r * .14).toFixed(1)}"/>`); }
  return `<g class="${klasa}" data-zubi="${z}" data-c="${cx},${cy}"><path d="${d}Z"/><circle cx="${cx}" cy="${cy}" r="${(r * .78).toFixed(1)}"/><circle cx="${cx}" cy="${cy}" r="${(r * .2).toFixed(1)}"/>${rupe.join('')}</g>`;
}
/* veliki: 24 zuba, centar (380,260); mali: 14 zuba, na rastojanju 12.5*(24+14)/2 = 237.5 */
const ZUPCANICI = `<div class="zupcanici" aria-hidden="true"><svg viewBox="0 0 680 680">${zupcanik(400, 250, 24, 12.5, 'z-veliki')}${zupcanik(232, 418, 14, 12.5, 'z-mali')}</svg></div>`;
/* Nit (trag niz celu stranu) izbačena 15.12.2026 — kočila je skrol. Kod u
   sajt.js i sajt.css ostaje uspavan: bez .nit u stranici ne radi ništa. */

/* Jezici (15.12.2026): SR je izvor; EN i HU su rečnici u prevodi/<jezik>.json
   (ključ = srpski HTML rečenice, vidi js/jezik.js), od kojih se pravi
   js/prevod-<jezik>.js — učitava se samo kad posetilac izabere taj jezik. */
const JEZICI = { sr: 'Srpski', en: 'English', hu: 'Magyar' };
for (const j of Object.keys(JEZICI).filter(j => j !== 'sr')) {
  const izvor = path.join(__dirname, 'prevodi', j + '.json');
  const recnik = fs.existsSync(izvor) ? JSON.parse(fs.readFileSync(izvor, 'utf8')) : {};
  fs.writeFileSync(path.join(__dirname, 'js', 'prevod-' + j + '.js'),
    'window.CS_PREVOD=window.CS_PREVOD||{};window.CS_PREVOD.' + j + '=' + JSON.stringify(recnik).replace(/</g, '\u003c') + ';\n');
}
/* verzija = otisak naših fajlova: pregledač posle izmene ne drži stari */
const VERZIJA = require('crypto').createHash('sha1')
  .update(['css/sajt.css', 'js/sajt.js', 'js/jezik.js', 'js/prevod-en.js', 'js/prevod-hu.js'].map(p => fs.readFileSync(path.join(__dirname, p))).join('|'))
  .digest('hex').slice(0, 8);
const PREKIDAC_JEZIKA = `<div class="jezik" data-ne-prevodi>
    <button type="button" aria-haspopup="true" aria-expanded="false" aria-label="Jezik · Language · Nyelv">${ikona('globus', 17)}<span class="jezik-tren">SR</span><svg class="jezik-str" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button>
    <div class="jezik-ploca">${Object.entries(JEZICI).map(([k, ime]) => `<button type="button" data-jezik="${k}"${k === 'sr' ? ' class="akt"' : ''}><b>${k.toUpperCase()}</b><span>${ime}</span></button>`).join('')}</div>
  </div>`;

/* Uvod (15.12.2026): veliki natpis kao u podnožju; baklja ga pređe s leva na
   desno, iza sebe ostavlja upaljena slova, liniju ispod i iskre; na kraju
   iskoče tri tačke iz znaka, natpis jednom blesne i zavesa se podigne.
   Sve je u stranici (stil + SVG/SMIL, bez JS-a), pa se vidi pre nego što
   stigne sajt.css, i sam se skloni posle ~1,7 s. Jednom po kartici
   (sessionStorage); „smanji pokret" ga ne vidi. */
const UVOD_HOD = .8;                                   /* koliko baklja putuje, s */
const UVOD_KRIVA = 'calcMode="spline" keyTimes="0;1" keySplines=".5 0 .3 1"';
/* kada baklja stigne do x (0…1000) — inverz iste krive, dovoljno tačno za iskre */
const uvodKad = x => { let lo = 0, hi = 1; const p = x / 1000;
  const bez = t => 3 * (1 - t) * (1 - t) * t * .5 + 3 * (1 - t) * t * t * .3 + t * t * t;            /* x(t) krive */
  const bezY = t => 3 * (1 - t) * t * t * 1 + t * t * t;                                                /* y(t) krive */
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; (bezY(m) < (p + .15) / 1.3 ? lo = m : hi = m); }
  return Math.max(0, bez(lo) * UVOD_HOD); };
const UVOD_ISKRE = [70, 165, 250, 345, 430, 520, 610, 700, 790, 880, 960].map((x, i) => {
  const t = uvodKad(x).toFixed(2), dig = 34 + (i * 37) % 40, dx = ((i * 53) % 30) - 15;
  return '<circle cx="' + x + '" cy="70" r="0" fill="#ffd0ab">' +
    '<animate attributeName="r" values="3.2;.4" begin="' + t + 's" dur=".55s" fill="freeze"/>' +
    '<animate attributeName="cy" values="70;' + (70 - dig) + '" begin="' + t + 's" dur=".55s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".2 .6 .4 1"/>' +
    '<animate attributeName="cx" values="' + x + ';' + (x + dx) + '" begin="' + t + 's" dur=".55s" fill="freeze"/></circle>';
}).join('');
const UVOD_STIL = `<style>
#uvod{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:radial-gradient(900px 460px at 50% 50%,#2a3d5e,#1d2c45 72%);animation:uvod-ode .5s cubic-bezier(.7,0,.25,1) 1.25s forwards}
#uvod::after{content:'';position:absolute;left:0;right:0;bottom:0;height:2px;background:linear-gradient(90deg,transparent,#f5802b 30%,#ffd0ab 50%,#f5802b 70%,transparent);box-shadow:0 0 18px #f5802b}
#uvod svg{width:min(88vw,1180px);height:auto;overflow:visible;animation:uvod-diz .5s cubic-bezier(.7,0,.25,1) 1.25s forwards}
#uvod text{font:700 120px 'Sora',system-ui,sans-serif;letter-spacing:-.03em}
.bez-uvoda #uvod{display:none}
.j-ceka .zaglavlje,.j-ceka main,.j-ceka .podnozje,.j-ceka .mob-meni{visibility:hidden}
@keyframes uvod-ode{to{transform:translateY(-101%);visibility:hidden}}
@keyframes uvod-diz{to{transform:translateY(-12vh);opacity:.4}}
@media (prefers-reduced-motion:reduce){#uvod{display:none}}
</style>
<script>try{var j=localStorage.getItem('cs-jezik');if(j==='en'||j==='hu'){document.documentElement.classList.add('j-ceka');document.write('<script src="js/prevod-'+j+'.js?v=${VERZIJA}"><\\/script>');setTimeout(function(){document.documentElement.classList.remove('j-ceka')},2500)}}catch(e){}
try{if(sessionStorage.getItem('cs-uvod'))document.documentElement.classList.add('bez-uvoda');sessionStorage.setItem('cs-uvod','1')}catch(e){}</script>`;
const UVOD = `<div id="uvod" aria-hidden="true"><svg viewBox="0 0 1110 130">
<defs>
<radialGradient id="uv-baklja" gradientUnits="userSpaceOnUse" cx="-150" cy="60" r="170"><stop offset="0" stop-color="#fff1e3"/><stop offset=".2" stop-color="#ff9d55"/><stop offset=".55" stop-color="#f5802b" stop-opacity=".7"/><stop offset="1" stop-color="#f5802b" stop-opacity="0"/>
<animate attributeName="cx" values="-150;1150" dur="${UVOD_HOD}s" fill="freeze" ${UVOD_KRIVA}/></radialGradient>
<linearGradient id="uv-plam" x1="0" x2="1"><stop offset="0" stop-color="#f5802b"/><stop offset="1" stop-color="#ff9d55"/></linearGradient>
<clipPath id="uv-trag"><rect x="0" y="0" width="0" height="130"><animate attributeName="width" values="0;1000" dur="${UVOD_HOD}s" fill="freeze" ${UVOD_KRIVA}/></rect></clipPath>
</defs>
<text x="0" y="96" textLength="1000" lengthAdjust="spacingAndGlyphs" fill="rgba(255,255,255,.07)">connect software</text>
<text x="0" y="96" textLength="1000" lengthAdjust="spacingAndGlyphs" fill="url(#uv-plam)" clip-path="url(#uv-trag)">connect software</text>
<text x="0" y="96" textLength="1000" lengthAdjust="spacingAndGlyphs" fill="url(#uv-baklja)" style="filter:drop-shadow(0 0 16px rgba(245,128,43,.55))">connect software</text>
<text x="0" y="96" textLength="1000" lengthAdjust="spacingAndGlyphs" fill="#fff" opacity="0"><animate attributeName="opacity" values="0;.5;0" begin="1.02s" dur=".38s" fill="freeze"/>connect software</text>
<rect x="0" y="120" width="1000" height="2" fill="rgba(255,255,255,.08)"/>
<rect x="0" y="120" width="0" height="2" fill="url(#uv-plam)"><animate attributeName="width" values="0;1000" dur="${UVOD_HOD}s" fill="freeze" ${UVOD_KRIVA}/></rect>
<circle cx="0" cy="121" r="4" fill="#fff" style="filter:drop-shadow(0 0 6px #f5802b) drop-shadow(0 0 12px #f5802b)"><animate attributeName="cx" values="0;1000" dur="${UVOD_HOD}s" fill="freeze" ${UVOD_KRIVA}/><animate attributeName="r" values="4;0" begin="${UVOD_HOD}s" dur=".25s" fill="freeze"/></circle>
${UVOD_ISKRE}
<g fill="#f5802b" style="filter:drop-shadow(0 0 8px rgba(245,128,43,.7))">
<circle cx="1032" cy="86" r="0"><animate attributeName="r" values="0;12;9" begin=".82s" dur=".3s" fill="freeze"/></circle>
<circle cx="1062" cy="86" r="0"><animate attributeName="r" values="0;12;9" begin=".92s" dur=".3s" fill="freeze"/></circle>
<circle cx="1092" cy="86" r="0"><animate attributeName="r" values="0;12;9" begin="1.02s" dur=".3s" fill="freeze"/></circle>
</g>
</svg></div>`;

/* ---------------------------------------------------------------- delovi */
const LOGO = `<a class="logo" href="index.html" aria-label="${FIRMA.ime} — početna"><img class="logo-z" src="img/znak.svg" alt="" width="46" height="46"><span class="logo-w"><b>connect</b>software</span><span class="logo-d"><i></i><i></i><i></i></span><span class="logo-s">SOLUTIONS</span></a>`;
const strelica = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>';

function zaglavlje(meni) {
  const a = (f, t) => `<a href="${f}"${meni === f ? ' class="akt" aria-current="page"' : ''}>${t}</a>`;
  const proizvodAkt = PROIZVODI.some(p => meni === p[0] + '.html');
  return `<div class="napredak" aria-hidden="true"></div>
<header class="zaglavlje"><div class="omot">
  ${LOGO}
  <nav class="meni" aria-label="Glavni meni">
    ${a('index.html', 'Početna')}
    ${a('pantheon.html', 'PANTHEON')}
    <div class="pod${proizvodAkt ? ' akt' : ''}"><button type="button" aria-haspopup="true">Proizvodi ${strelica}</button>
      <div class="pod-ploca">
        ${PROIZVODI.map(p => `<a href="${p[0]}.html" style="${p[3]}"><span class="znak-p">${ikona(p[0])}</span><span><b>${p[1]}</b><small>${p[2]}</small></span></a>`).join('\n        ')}
      </div>
    </div>
    ${a('implementacija.html', 'Implementacija')}
    ${a('podrska.html', 'Podrška')}
    ${a('o-nama.html', 'O nama')}
    ${a('kontakt.html', 'Kontakt')}
    <div class="pod pod-prijava${meni === 'prijava.html' ? ' akt' : ''}"><button type="button" aria-haspopup="true">${ikona('ulaz', 16)} Prijava ${strelica}</button>
      <div class="pod-ploca">
        ${PROIZVODI.map(p => `<a href="${PRIJAVA[p[0]]}" style="${p[3]}"><span class="znak-p">${ikona(p[0])}</span><span><b>${p[1]}</b><small>${p[4]}</small></span><span class="pod-str">→</span></a>`).join('\n        ')}
        <a class="pod-dno" href="prijava.html">Nemate nalog? Probajte demo bez prijave →</a>
      </div>
    </div>
    <a class="dugme mag" href="kontakt.html">Zakažite razgovor</a>
  </nav>
  ${PREKIDAC_JEZIKA}
  <button class="burger" type="button" aria-label="Meni" aria-expanded="false"><span></span><span></span><span></span></button>
</div></header>
<nav class="mob-meni" aria-label="Meni na telefonu">
  <a href="index.html">Početna</a>
  <a href="pantheon.html">PANTHEON</a>
  ${PROIZVODI.map(p => `<a class="pr" href="${p[0]}.html" style="${p[3]}">${p[1]}<small>${p[2].split(' ').slice(0, 3).join(' ')}…</small></a>`).join('\n  ')}
  <a href="implementacija.html">Implementacija</a>
  <a href="podrska.html">Podrška</a>
  <a href="o-nama.html">O nama</a>
  <a href="kontakt.html">Kontakt</a>
  <a class="mob-prijava" href="prijava.html">${ikona('ulaz', 26)} Prijava<small>Vidik · Izlog · Fioka</small></a>
</nav>`;
}

function podnozje() {
  return `<footer class="podnozje"><div class="omot">
  <div class="podnozje-gore">
    <div>
      ${LOGO}
      <p>Premium partner za PANTHEON™ ERP više od 15 godina. Implementacija, podrška, razvoj — i sopstveni proizvodi nad PANTHEON-om.</p>
      <div class="drustvene">${Object.entries(DRUSTVENE).map(([k, [u, d]]) => `<a href="${u}" target="_blank" rel="noopener" aria-label="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">${d}</svg></a>`).join('')}</div>
    </div>
    <div><h4>PANTHEON</h4><ul>
      <li><a href="pantheon.html">Rešenja po delatnosti</a></li>
      <li><a href="pantheon.html#verzije">Verzije</a></li>
      <li><a href="implementacija.html">Implementacija</a></li>
      <li><a href="podrska.html">Podrška</a></li>
      <li><a href="o-nama.html">O nama</a></li>
    </ul></div>
    <div><h4>Naši proizvodi</h4><ul>
      ${PROIZVODI.map(p => `<li><a href="${p[0]}.html">${p[1]}</a></li>`).join('\n      ')}
    </ul></div>
    <div><h4>Prijava</h4><ul>
      ${PROIZVODI.map(p => `<li><a href="${PRIJAVA[p[0]]}">${p[1]}</a></li>`).join('\n      ')}
      <li><a href="prijava.html">Demo bez naloga →</a></li>
    </ul></div>
    <div><h4>Kontakt</h4><ul>
      <li><a href="${FIRMA.mapa}" target="_blank" rel="noopener">${FIRMA.adresa}</a></li>
      <li><a href="tel:${FIRMA.telHref}">${FIRMA.tel}</a></li>
      <li><a href="mailto:${FIRMA.mejl}">${FIRMA.mejl}</a></li>
    </ul></div>
  </div>
  <svg class="veliki-znak" viewBox="0 0 1000 118" aria-hidden="true"><defs><radialGradient id="baklja" gradientUnits="userSpaceOnUse" cx="500" cy="60" r="190"><stop offset="0" stop-color="#ffe2c4"/><stop offset=".18" stop-color="#ff9d55"/><stop offset=".5" stop-color="#f5802b" stop-opacity=".75"/><stop offset="1" stop-color="#f5802b" stop-opacity="0"/></radialGradient></defs><text x="0" y="96" textLength="1000" lengthAdjust="spacingAndGlyphs">connect software</text><text class="vz-baklja" x="0" y="96" textLength="1000" lengthAdjust="spacingAndGlyphs" fill="url(#baklja)">connect software</text></svg>
  <div class="podnozje-dole">
    <span>Copyright © ${new Date().getFullYear()} ${FIRMA.ime}. All Rights Reserved.</span>
    <span class="jezici" data-ne-prevodi>${ikona('globus', 16)}${Object.keys(JEZICI).map(k => `<button type="button" data-jezik="${k}"${k === 'sr' ? ' class="akt"' : ''}>${k.toUpperCase()}</button>`).join('')}</span>
  </div>
</div></footer>`;
}

/* ---------------------------------------------------------------- za pretraživače i AI
   Strukturirani podaci (schema.org JSON-LD): ko je firma, šta su proizvodi i
   česta pitanja — da ih Google i AI asistenti čitaju kao činjenice, ne da ih
   pogađaju iz teksta. Česta pitanja se vade iz <details> strane, pa se ne
   održavaju na dva mesta. */
const adresaStrane = f => DOMEN + (f === 'index.html' ? '' : f);
const ORG_ID = DOMEN + '#firma';
/* slika za deljenje (izvor/og-slika.html → node izvor/slike.js): proizvod ima svoju, ostale opštu */
const ogSlika = f => DOMEN + 'img/' + (PROIZVODI.some(p => p[0] + '.html' === f) ? 'og-' + f.replace('.html', '') : 'og') + '.jpg';
const bezOznaka = s => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const ORGANIZACIJA = {
  '@type': 'ProfessionalService',
  '@id': ORG_ID,
  name: FIRMA.ime,
  alternateName: ['Connect Software', 'CSS'],
  url: DOMEN,
  /* Google za logo ne prima SVG — PNG 512, i bez duple kose crte posle DOMEN */
  logo: DOMEN + 'img/ikona-512.png',
  image: DOMEN + 'img/og.jpg',
  description: 'Premium partner za PANTHEON ERP iz Novog Sada, više od 15 godina: prodaja, implementacija, podrška i prilagođavanje PANTHEON-a za mala i srednja preduzeća u Srbiji, i sopstveni proizvodi nad PANTHEON-om — Vidik, Izlog i Fioka.',
  telephone: FIRMA.tel,
  email: FIRMA.mejl,
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Futoška 35',
    postalCode: '21000',
    addressLocality: 'Novi Sad',
    addressCountry: 'RS'
  },
  hasMap: FIRMA.mapa,
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer support',
    telephone: FIRMA.tel,
    email: FIRMA.mejl,
    areaServed: 'RS',
    availableLanguage: ['sr', 'en', 'hu']
  },
  areaServed: { '@type': 'Country', name: 'Srbija' },
  knowsAbout: ['PANTHEON ERP', 'implementacija ERP-a', 'podrška za PANTHEON', 'Blue Soft 04', 'POPDV', 'eFakture (SEF)'],
  sameAs: [...Object.values(DRUSTVENE).map(d => d[0]), 'https://connectsoftware.biz', 'https://hu.connectsoftware.rs/', 'https://css-pantheon.hr/']
};

function strukturirano(meta, src, fajl) {
  const graf = [ORGANIZACIJA, {
    '@type': 'WebPage',
    '@id': adresaStrane(fajl) + '#strana',
    url: adresaStrane(fajl),
    name: meta.naslov,
    description: meta.opis,
    inLanguage: 'sr-Latn',
    primaryImageOfPage: { '@type': 'ImageObject', url: ogSlika(fajl), width: 1200, height: 630 },
    isPartOf: { '@type': 'WebSite', '@id': DOMEN + '#sajt', url: DOMEN, name: FIRMA.ime, publisher: { '@id': ORG_ID } }
  }];

  const proizvod = PROIZVODI.find(p => p[0] + '.html' === fajl);
  if (proizvod) graf.push({
    '@type': 'SoftwareApplication',
    name: proizvod[1],
    description: meta.opis,
    url: adresaStrane(fajl),
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web (telefon, tablet, računar)',
    isAccessibleForFree: false,
    publisher: { '@id': ORG_ID },
    provider: { '@id': ORG_ID },
    image: ogSlika(fajl)
  });

  const pitanja = [...src.matchAll(/<details[^>]*>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)];
  if (pitanja.length) graf.push({
    '@type': 'FAQPage',
    mainEntity: pitanja.map(([, p, o]) => ({
      '@type': 'Question',
      name: bezOznaka(p),
      acceptedAnswer: { '@type': 'Answer', text: bezOznaka(o) }
    }))
  });

  if (fajl !== 'index.html') graf.push({
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Početna', item: DOMEN },
      { '@type': 'ListItem', position: 2, name: meta.naslov.split(/ [—|] /)[0], item: adresaStrane(fajl) }
    ]
  });

  /* `<` kao <: tekst odgovora ne sme da zatvori <script>. */
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graf }).replace(/</g, '\\u003c');
}

function strana(meta, telo, fajl) {
  return `<!doctype html>
<html lang="sr-Latn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${meta.naslov}</title>
<meta name="description" content="${meta.opis}">
<link rel="canonical" href="${adresaStrane(fajl)}">
<meta name="theme-color" content="#0a101c">
<meta property="og:title" content="${meta.naslov}">
<meta property="og:description" content="${meta.opis}">
<meta property="og:type" content="website">
<meta property="og:url" content="${adresaStrane(fajl)}">
<meta property="og:site_name" content="${FIRMA.ime}">
<meta property="og:locale" content="sr_RS">
<meta property="og:locale:alternate" content="en_US">
<meta property="og:locale:alternate" content="hu_HU">
<meta property="og:image" content="${ogSlika(fajl)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${meta.naslov}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${meta.naslov}">
<meta name="twitter:description" content="${meta.opis}">
<meta name="twitter:image" content="${ogSlika(fajl)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<script type="application/ld+json">${strukturirano(meta, telo, fajl)}</script>
<link rel="icon" href="img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="img/ikona-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Sora:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="css/sajt.css?v=${VERZIJA}">
${UVOD_STIL}
</head>
<body${meta.telo ? ` class="${meta.telo}"` : ''}>
${UVOD}
${zaglavlje(meta.meni || fajl)}
${ZUPCANICI}
<main>
${telo}
</main>
${podnozje()}
<script>window.CS_VERZIJA='${VERZIJA}'</script>
<script src="js/jezik.js?v=${VERZIJA}" defer></script>
<script src="js/sajt.js?v=${VERZIJA}" defer></script>
</body>
</html>
`;
}

/* ---------------------------------------------------------------- sastavljanje */
const izvori = fs.readdirSync(path.join(__dirname, 'strane')).filter(f => f.endsWith('.html'));
for (const f of izvori) {
  let src = fs.readFileSync(path.join(__dirname, 'strane', f), 'utf8');
  const m = src.match(/^<!--META\s*([\s\S]*?)\s*-->/);
  if (!m) throw new Error(f + ': nema META reda');
  const meta = JSON.parse(m[1]);
  src = src.slice(m[0].length)
    .replace(/\{\{ik:(\w+)\}\}/g, (_, k) => ikona(k))
    .replace(/\{\{mk:(\w+)\}\}/g, (_, k) => MK[k])
    .replace(/\{\{demo:(\w+)\}\}/g, (_, k) => DEMO[k])
    .replace(/\{\{prijava:(\w+)\}\}/g, (_, k) => PRIJAVA[k])
    .replace(/\{\{(tel|telHref|mejl|adresa|mapa)\}\}/g, (_, k) => FIRMA[k])
    .replace(/\{\{kontakt\}\}/g, KONTAKT);
  const neizvrseno = src.match(/\{\{[^}]+\}\}/);
  if (neizvrseno) throw new Error(f + ': nepoznato ' + neizvrseno[0]);
  fs.writeFileSync(path.join(__dirname, f), strana(meta, src.trim(), f));
  console.log('  ' + f);
}
console.log(izvori.length + ' strana.');

/* sitemap.xml + robots.txt — važe tek u korenu domena (DOMEN); na
   github.io/ConnectS/ ih pretraživači ignorišu. Datum izmene je poslednji
   commit izvora strane. */
const izmenjeno = f => {
  try {
    return require('child_process').execSync(`git log -1 --date=short --format=%cd -- "strane/${f}"`, { cwd: __dirname }).toString().trim();
  } catch { return ''; }
};
const prioritet = f => f === 'index.html' ? '1.0' : PROIZVODI.some(p => p[0] + '.html' === f) || f === 'pantheon.html' ? '0.9' : '0.7';
fs.writeFileSync(path.join(__dirname, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${izvori.map(f => {
  const d = izmenjeno(f) || new Date().toISOString().slice(0, 10);
  return `  <url><loc>${adresaStrane(f)}</loc><lastmod>${d}</lastmod><priority>${prioritet(f)}</priority></url>`;
}).join('\n')}
</urlset>
`);
/* Svi botovi smeju, i pretraživači i AI asistenti — cilj je da nas citiraju. */
fs.writeFileSync(path.join(__dirname, 'robots.txt'), `User-agent: *
Allow: /

Sitemap: ${DOMEN}sitemap.xml
`);
/* llms.txt — sažetak sajta za AI asistente (predlog standarda, llmstxt.org).
   Ne garantuje preporuke, ali ne košta: pravi se iz istih META i <details>. */
const strane = izvori.map(f => {
  const src = fs.readFileSync(path.join(__dirname, 'strane', f), 'utf8');
  const meta = JSON.parse(src.match(/^<!--META\s*([\s\S]*?)\s*-->/)[1]);
  const pitanja = [...src.matchAll(/<details[^>]*>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)]
    .map(([, p, o]) => [bezOznaka(p), bezOznaka(o.replace(/\{\{[^}]+\}\}/g, ''))]);
  return { f, meta, pitanja };
});
const red = x => `- [${x.meta.naslov.split(/ [—|] /)[0]}](${adresaStrane(x.f)}): ${x.meta.opis}`;
const grupa = imena => imena.map(f => strane.find(x => x.f === f)).filter(Boolean).map(red).join('\n');
fs.writeFileSync(path.join(__dirname, 'llms.txt'), `# ${FIRMA.ime}

> ${ORGANIZACIJA.description}

Adresa: ${FIRMA.adresa}, Srbija · Telefon: ${FIRMA.tel} · Mejl: ${FIRMA.mejl}
Sajt je na srpskom, sa prevodom na engleski i mađarski.

## PANTHEON ERP

${grupa(['index.html', 'pantheon.html', 'implementacija.html', 'podrska.html'])}

## Proizvodi nad PANTHEON-om

${grupa(PROIZVODI.map(p => p[0] + '.html'))}

## Firma

${grupa(['o-nama.html', 'kontakt.html', 'prijava.html'])}

## Česta pitanja

${strane.flatMap(x => x.pitanja.map(([p, o]) => `### ${p}\n${o}\n`)).join('\n')}`);
console.log('  sitemap.xml, robots.txt, llms.txt');
