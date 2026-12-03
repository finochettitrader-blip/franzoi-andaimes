import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

// Execute o teste depois de gerar a versão de produção com npm run build:netlify.
const html = readFileSync(new URL('../netlify-dist/index.html', import.meta.url), 'utf8');
const notice = html.match(/<section id="ferias-coletivas"[\s\S]*?<\/section>/)?.[0];
assert.ok(notice, 'Aviso ausente no pacote de produção');
for (const text of ['14/12/2026', '15 a 18/12/2026', 'galpão fechado',
  '19/12/2026 a 03/01/2027', 'Férias coletivas, sem plantão.', '04/01/2027',
  'https://wa.me/5547992672766']) assert.ok(notice.includes(text), text);
const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(match => match[1]).find(script => script.includes("getElementById('ferias-coletivas')"));
assert.ok(code, 'Script de retirada ausente');
const cutoff = Date.parse('2027-01-04T03:00:00Z');
function simulate(now) {
  const element = { hidden: true };
  const callbacks = new Map();
  const clock = { now, fire: null, delay: null };
  runInNewContext(code, {
    Date: { now: () => clock.now, parse: Date.parse },
    document: {
      getElementById: () => element,
      addEventListener: (name, handler) => callbacks.set(name, handler),
    },
    window: { addEventListener: (name, handler) => callbacks.set(name, handler) },
    clearTimeout: () => {},
    setTimeout: (handler, delay) => { clock.fire = handler; clock.delay = delay; return 1; },
  });
  return { element, callbacks, clock };
}
const open = simulate(cutoff - 1);
assert.equal(open.element.hidden, false);
assert.equal(open.clock.delay, 1);
open.clock.now = cutoff;
open.clock.fire();
assert.equal(open.element.hidden, true, 'Aba aberta deve ocultar na virada');
assert.equal(simulate(cutoff).element.hidden, true, 'Nova visita não deve mostrar o aviso');
const resumed = simulate(cutoff - 1000);
resumed.clock.now = cutoff + 1000;
resumed.callbacks.get('visibilitychange')();
assert.equal(resumed.element.hidden, true, 'Aba retomada não deve mostrar aviso vencido');
console.log('OK: texto, WhatsApp e retirada às 00h de Brasília.');
