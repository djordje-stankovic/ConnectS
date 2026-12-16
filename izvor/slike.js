/* Pravi img/og-*.png (1200x630) i ikone iz izvor/og-slika.html pomoću Edge/Chrome headless.
   Pokreće se ručno kad se promeni tekst ili znak: node izvor/slike.js */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const pregledac = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'
].find(p => fs.existsSync(p));
if (!pregledac) throw new Error('Nema Edge ni Chrome');

const izvor = 'file:///' + path.join(__dirname, 'og-slika.html').split(path.sep).join('/');
const img = path.join(__dirname, '..', 'img');
const slikaj = (upit, ime, w, h) => {
  execFileSync(pregledac, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${w},${h}`, '--virtual-time-budget=6000', `--screenshot=${path.join(img, ime)}`, izvor + upit], { stdio: 'ignore' });
  console.log('  img/' + ime, fs.statSync(path.join(img, ime)).size, 'B');
};
slikaj('', 'og.png', 1200, 630);
for (const p of ['vidik', 'izlog', 'fioka']) slikaj('?p=' + p, `og-${p}.png`, 1200, 630);
slikaj('?ikona=180', 'ikona-180.png', 180, 180);
slikaj('?ikona=512', 'ikona-512.png', 512, 512);

/* og slike u JPG (PNG je ~450 KB, JPG ~70 KB); Pillow ako postoji, inače ostaje PNG */
try {
  execFileSync('python', ['-c', `
import sys
from PIL import Image
for p in ['og', 'og-vidik', 'og-izlog', 'og-fioka']:
    Image.open(sys.argv[1] + '/' + p + '.png').convert('RGB').save(sys.argv[1] + '/' + p + '.jpg', quality=86, optimize=True, progressive=True)
`, img]);
  for (const p of ['og', 'og-vidik', 'og-izlog', 'og-fioka']) {
    fs.unlinkSync(path.join(img, p + '.png'));
    console.log('  img/' + p + '.jpg', fs.statSync(path.join(img, p + '.jpg')).size, 'B');
  }
} catch (e) { console.log('  (bez Pillow-a og slike ostaju PNG)'); }
