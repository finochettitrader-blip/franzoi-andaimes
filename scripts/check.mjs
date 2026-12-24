import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { render, contactUrl, validPhone } from './build.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const c = JSON.parse(await readFile(path.join(root, 'src/content.json'), 'utf8'));
const html = await readFile(path.join(root, 'dist/index.html'), 'utf8');
const equipmentHtml = await readFile(path.join(root, 'dist/equipamentos/todos/index.html'), 'utf8');
const pages = new Map([['/', html], ['/equipamentos/todos/', equipmentHtml]]);
for (const group of c.equipmentGroups) {
 const route = group.id === 'andaimes-acessorios' ? '/equipamentos/' : '/equipamentos/' + group.id + '/';
 const markup = await readFile(path.join(root, 'dist', route, 'index.html'), 'utf8');
 pages.set(route, markup);
 const expected = c.equipment.filter(item => item.enabled && item.category === group.id);
 assert.equal((markup.match(/class="equipment-row"/g) || []).length, expected.length);
 for (const item of c.equipment.filter(item => item.enabled)) assert.equal(markup.includes('id="' + item.id + '"'), item.category === group.id);
 assert(markup.includes('href="' + route + '" aria-current="page"'));
}

for (const [route, markup] of pages) {
 const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
 assert.equal(new Set(ids).size, ids.length, 'IDs duplicados: ' + route);
 assert(markup.includes('<html lang="pt-BR">'));
 assert.equal((markup.match(/<h1>/g) || []).length, 1);
 assert(!/undefined|\[PREENCHER\]|Franzou/.test(markup));
 if (c.preview) assert(markup.includes('noindex, nofollow, noarchive'));
 for (const match of markup.matchAll(/(?:src|srcset|href)="([^" ]+)"/g)) {
  const target = new URL(match[1].replaceAll('&amp;', '&'), 'https://local.test' + route);
  if(target.origin !== 'https://local.test') continue;
  const targetPage = pages.get(target.pathname);
  if(target.hash && targetPage) assert(targetPage.includes('id="' + target.hash.slice(1) + '"'), 'Âncora inexistente: ' + target.href);
  await access(path.join(root, 'dist', target.pathname, target.pathname.endsWith('/') ? 'index.html' : ''));
 }
}
assert(!html.includes('class="equipment-row"'), 'A inicial deve permanecer compacta');
assert(html.includes('Ver todos os equipamentos'));
assert(html.includes('href="/equipamentos/"'));
assert(html.includes('href="/equipamentos/todos/">Ver todos os equipamentos'));
assert(equipmentHtml.includes('href="/"'));
assert.equal((equipmentHtml.match(/class="equipment-row"/g) || []).length, 19);
assert.equal((equipmentHtml.match(/class="equipment-category-anchor"/g) || []).length, 4);
for(const group of c.equipmentGroups) assert(equipmentHtml.includes('id="' + group.id + '"'));
for(const item of c.equipment.filter(e => e.enabled)) {
 assert(c.equipmentGroups.some(group => group.id === item.category));
 assert.equal(equipmentHtml.split('id="' + item.id + '"').length - 1, 1);
}
const quoteItems = ['bases-ajustaveis', 'rodizios-para-andaime-tubular', 'andaime-fachadeiro'];
const cardsFor = markup => [...markup.matchAll(/<article class="equipment-row" id="([^"]+)"[^>]*>[\s\S]*?<\/article>/g)];
if (validPhone(c.whatsapp)) {
 const route = '/equipamentos/cotacao-guincho/';
 for (const [page, markup] of pages) {
  const expected = ['/equipamentos/todos/', '/equipamentos/maquinas-equipamentos/'].includes(page);
  const card = cardsFor(markup).find(([, id]) => id === 'guincho-de-coluna');
  assert.equal(Boolean(card), expected, page);
  if (!card) continue;
  const links = card[0].match(/<a\b[^>]*>[\s\S]*?<\/a>/g) || [];
  assert.equal(links.length, 2);
  for (const link of links) assert(link.includes('href="' + route + '"'), page);
  assert(links[0].includes('src="/assets/equipment-preview/09.png"'));
  assert(links[0].includes('Toque na foto para fazer um orçamento</span>'));
  assert(links[1].includes('Solicitar orçamento'));
 }
 const quote = await readFile(path.join(root, 'dist', route, 'index.html'), 'utf8');
 assert.match(quote, /<form\b[^>]*id="wizard"/);
 assert.match(quote, /\b200\s*kg\b/i);
 assert.match(quote, /<script\b[^>]*src="\/assets\/cotacao\/[^"]+\.js"/);
 assert.doesNotMatch(quote, /<(?:select|input)\b[^>]*name="(?:modelo|capacidade)"/);
 const choices = quote.match(/<input\b[^>]*name="acessorios"[^>]*>/g) || [];
 assert.deepEqual(choices.map(input => {
  assert(input.includes('type="checkbox"'));
  assert.doesNotMatch(input, /\brequired\b/);
  return input.match(/value="([^"]+)"/)[1];
 }).sort(), ['Balde de carga', 'Girica de içamento', 'Pedestal']);
 for (const id of ['dias', 'cidade', 'bairro', 'whatsapp']) assert(quote.includes('id="' + id + '"'));
 const send = quote.match(/<a\b[^>]*id="send-quote"[^>]*>/)[0];
 assert.equal(send.match(/data-destination="([^"]+)"/)[1].replaceAll('&amp;', '&'), contactUrl(c));
 for (const [, file] of quote.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) await access(path.join(root, 'dist', file));
}
for (const [route, markup] of pages) {
 const additions = cardsFor(markup).filter(card => quoteItems.includes(card[1]));
 assert.deepEqual(additions.map(card => card[1]), ['/equipamentos/', '/equipamentos/todos/'].includes(route) ? quoteItems : []);
 assert.equal((markup.match(/class="equipment-quote-status"/g) || []).length, additions.length);
 for (const [card,id] of additions) {
  assert(card.includes('>Sob consulta</span>'));
  assert(!card.includes('data-text-only="true"'));
  assert(card.includes('class="equipment-media"'));
  assert(card.includes('class="equipment-photo"'));
  assert.equal(card.includes('id="equipment-photo-sharpen"'), id === 'andaime-fachadeiro');
  if (id === 'andaime-fachadeiro') assert(card.includes('/assets/equipment-preview/andaime-fachadeiro.jpg'));
  assert(!card.includes('Foto em breve'));
 }
}
for (const [route, markup] of pages) {
 const ids = cardsFor(markup).map(card => card[1]);
 const pump = ids.includes('bomba-de-agua-submersa');
 const scaffold = ids.includes('andaime-fachadeiro');
 assert.equal((markup.match(/id="equipment-photo-sharpen"/g) || []).length, Number(pump || scaffold));
 assert.equal(markup.includes('/assets/equipment-preview/bomba-submersa-foto.jpg'), pump);
 if (pump) assert(markup.includes('esvaziar fundações alagadas após as chuvas'));
}
assert(!equipmentHtml.includes('Roll linha de vida'));
assert(!html.includes('id="galeria"') === (c.gallery.length === 0));
assert.equal(equipmentHtml.includes('id="venda-de-andaimes"'), c.equipment.some(e => e.id === 'venda-de-andaimes' && e.enabled));
if (!c.domain) {
 assert(!html.includes('rel="canonical"'));
 assert(!html.includes('property="og:image"'));
 assert.equal(await access(path.join(root,'dist/sitemap.xml')).then(()=>true).catch(()=>false), false);
}
if (validPhone(c.whatsapp)) {
 const link = new URL(contactUrl(c));
 assert.equal(link.hostname, 'wa.me');
 assert.equal(link.pathname, '/' + c.whatsapp);
 assert.equal(link.searchParams.get('text'), c.messages.general);
 for (const item of c.equipment.filter(e => e.enabled)) {
  const message = item.message || c.messages.equipment.replace('{equipment}', item.name);
  assert.equal(new URL(contactUrl(c,message)).searchParams.get('text'), message);

 }
}
const noPhone = structuredClone(c);
noPhone.whatsapp = '';
noPhone.address = ''; noPhone.email = ''; noPhone.hours = ''; noPhone.region = '';
const fallback = render(noPhone);
assert(!fallback.includes('wa.me/'));
assert(!fallback.includes('class="floating-contact"'));
assert(!fallback.includes('<dt>WhatsApp</dt>'));
assert(!fallback.includes('<dt>Endereço</dt>'));
assert(!fallback.includes(' em .'));
assert(fallback.includes('Falar pelo Instagram'));
assert.equal(contactUrl(noPhone), c.instagram);
const invalid = structuredClone(c); invalid.whatsapp = 'telefone-inválido';
assert.throws(() => render(invalid), /WhatsApp/);
const notReviewed = structuredClone(c); notReviewed.preview = false;
assert.throws(() => render(notReviewed), /Publicação bloqueada/);
if (!process.argv.includes('--skip-syntax')) for (const file of ['dist/app.js','dist/assets/cotacao/guincho.js','scripts/build.mjs','scripts/build-netlify.mjs','scripts/serve.mjs','scripts/check.mjs','scripts/check-production.mjs']) execFileSync(process.execPath, ['--check', path.join(root, file)]);
console.log('OK: HTML semântico, âncoras, arquivos locais, mensagens WhatsApp, dados ausentes, alternativa Instagram, categorias ocultas, bloqueio de publicação e páginas do portfólio. Sintaxe pode ser executada separadamente com --skip-syntax.');

for (const [route,markup] of pages) {
 if (!route.startsWith('/equipamentos/')) continue;
 assert.equal((markup.match(/class="catalog-contact-bar"/g)||[]).length,1);
 assert(!markup.includes('class="text-link equipment-link"'));
 const href=markup.match(/class="catalog-contact-bar"><a href="([^"]+)"/)[1].replaceAll('&amp;','&');
 const target=new URL(href);
 if(validPhone(c.whatsapp)) {assert.equal(target.hostname,'wa.me');assert.equal(target.pathname,'/'+c.whatsapp);assert(target.searchParams.get('text').includes('disponibilidade'));}
 const group=c.equipmentGroups.find(group=>route===(group.id==='andaimes-acessorios'?'/equipamentos/':'/equipamentos/'+group.id+'/'));
 if(group&&validPhone(c.whatsapp)) assert(target.searchParams.get('text').includes(group.name));
}
console.log('OK: uma barra de consulta por página, sem botões individuais, WhatsApp por categoria.');

const vibratorId = 'vibrador-de-concreto-portatil';
const vibrator = c.equipment.find(item => item.id === vibratorId);
assert.equal(vibrator?.name, 'Vibrador de concreto portátil');
assert.equal(vibrator?.category, 'maquinas-equipamentos');
for (const [route, markup] of pages) {
 const vibratorCards = cardsFor(markup).filter(card => card[1] === vibratorId);
 const expected = ['/equipamentos/todos/', '/equipamentos/maquinas-equipamentos/'].includes(route);
 assert.equal(vibratorCards.length, Number(expected));
 if (expected) {
  assert(vibratorCards[0][0].includes('src="/' + vibrator.image.src + '"'));
  assert(vibratorCards[0][0].includes('alt="' + vibrator.image.alt + '"'));
 }
}

for (const [route, markup] of pages) {
 const card = cardsFor(markup).find(([,id]) => id === 'balancim-individual');
 const expected = ['/equipamentos/', '/equipamentos/todos/'].includes(route);
 assert.equal(Boolean(card), expected);
 if (card) {
  assert(card[0].includes('Balancim individual'));
  assert(card[0].includes('/assets/equipment-preview/balancim-individual.webp'));
 }
}


const ladder = c.equipment.find(item => item.id === 'escada-extensivel');
assert.equal(ladder?.category, 'maquinas-equipamentos');
assert.equal(ladder?.image.width, ladder?.image.height);
for (const [route, markup] of pages) {
 const cards = cardsFor(markup).filter(([, id]) => id === ladder.id);
 const expected = ['/equipamentos/todos/', '/equipamentos/maquinas-equipamentos/'].includes(route);
 assert.equal(cards.length, Number(expected));
 if (expected) {
  assert(cards[0][0].includes(ladder.name));
  assert(cards[0][0].includes('src="/' + ladder.image.src + '"'));
  assert(cards[0][0].includes('alt="' + ladder.image.alt + '"'));
 }
}


const tieRod = c.equipment.find(item => item.id === 'agulha-tirante-com-porca');
assert.equal(tieRod?.category, 'escoramento');
assert.equal(tieRod?.name, 'Agulha tirante com porca');
assert.equal(tieRod?.image.width, tieRod?.image.height);
for (const [route, markup] of pages) {
 const cards = cardsFor(markup).filter(([, id]) => id === tieRod.id);
 const expected = ['/equipamentos/todos/', '/equipamentos/escoramento/'].includes(route);
 assert.equal(cards.length, Number(expected));
 if (expected) {
  assert(cards[0][0].includes(tieRod.name));
  assert(cards[0][0].includes('src="/' + tieRod.image.src + '"'));
  assert(cards[0][0].includes('alt="' + tieRod.image.alt + '"'));
 }
}
