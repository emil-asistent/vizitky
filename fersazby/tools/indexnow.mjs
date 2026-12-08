// Ohlásí Bingu, Seznamu a dalším vyhledávačům (IndexNow) změněné stránky fersazby.cz. Spouštět po nasazení:
//   node tools/indexnow.mjs            (všechny stránky ze sitemapy)
// Klíč = soubor public/<32 hex>.txt, musí být na ostré doméně dostupný.
import { readdirSync, readFileSync } from 'node:fs';
const pub = new URL('../public/', import.meta.url);
const key = readdirSync(pub).find((f) => /^[0-9a-f]{32}\.txt$/.test(f)).slice(0, 32);
const urls = [...readFileSync(new URL('sitemap.xml', pub), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
urls.push('https://fersazby.cz/llms.txt');
const body = JSON.stringify({ host: 'fersazby.cz', key, keyLocation: `https://fersazby.cz/${key}.txt`, urlList: urls });
for (const ep of ['https://api.indexnow.org/indexnow', 'https://www.bing.com/indexnow', 'https://search.seznam.cz/indexnow', 'https://yandex.com/indexnow']) {
  const r = await fetch(ep, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body }).catch((e) => ({ status: e.message }));
  console.log(ep, r.status);
}
