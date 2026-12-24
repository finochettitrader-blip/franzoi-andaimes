'use strict';

const $ = id => document.getElementById(id);
const form = $('wizard');
const pages = [...form.querySelectorAll('[data-step]')];
const value = id => $(id).value.trim();
let step = 0;

function showStep(index, focus = true) {
  step = index;
  pages.forEach((page, i) => { page.hidden = i !== step; });
  $('review').hidden = true;
  $('error').hidden = true;
  $('back').hidden = step === 0;
  $('next').textContent = step === pages.length - 1 ? 'Revisar pedido' : 'Continuar';
  $('progress').value = step + 1;
  $('step-position').textContent = 'Etapa ' + (step + 1) + ' de ' + pages.length + ' · ' + pages[step].dataset.step;
  form.hidden = false;
  if (focus) pages[step].querySelector('h2').focus();
}

function validate(index) {
  if (index === 1) {
    if (!/^\d+$/.test(value('dias')) || !$('dias').validity.valid) {
      return ['dias', 'Informe um número inteiro de dias de 1 a 3650.'];
    }
    if (value('cidade').length < 2) return ['cidade', 'Informe a cidade de entrega.'];
    if (value('bairro').length < 2) return ['bairro', 'Informe o bairro de entrega.'];
  }
  if (index === 2) {
    const phone = value('whatsapp').replace(/[\s().-]/g, '');
    if (!/^(?:\+?55)?[1-9]\d(?:9\d{8}|[2-5]\d{7})$/.test(phone)) {
      return ['whatsapp', 'Informe um número brasileiro de WhatsApp com DDD.'];
    }
  }
}

function review() {
  const items = [...form.querySelectorAll('input[name="acessorios"]:checked')].map(input => input.value);
  const days = Number(value('dias'));
  const pairs = [
    ['Equipamento', $('equipment').textContent],
    ['Capacidade', $('capacity').textContent],
    ['Acessórios', items.length ? items.join(', ') : 'Sem acessórios'],
    ['Locação', days + (days === 1 ? ' dia' : ' dias')],
    ['Cidade', value('cidade')],
    ['Bairro', value('bairro')],
    ['WhatsApp', value('whatsapp')]
  ];
  $('summary').replaceChildren(...pairs.map(([key, data]) => {
    const group = document.createElement('div');
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = key;
    description.textContent = data;
    group.append(term, description);
    return group;
  }));
  const link = $('send-quote');
  const target = new URL(link.dataset.destination);
  const message = pairs.map(([key, data]) => key + ': ' + data).join('\n');
  target.searchParams.set('text', 'Olá! Gostaria de um orçamento para locação de guincho de coluna.\n\n' + message);
  link.href = target.href;
  $('step-position').textContent = 'Último passo · Revisão';
  form.hidden = true;
  $('review').hidden = false;
  $('review-title').focus();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  for (let index = 0; index <= step; index++) {
    const error = validate(index);
    if (error) {
      if (index !== step) showStep(index, false);
      $('error').textContent = error[1];
      $('error').hidden = false;
      $(error[0]).focus();
      return;
    }
  }
  if (step < pages.length - 1) showStep(step + 1);
  else review();
});
form.addEventListener('input', () => { $('error').hidden = true; });
$('back').addEventListener('click', () => { if (step > 0) showStep(step - 1); });
$('edit').addEventListener('click', () => showStep(0));
$('progress-wrap').hidden = false;
showStep(0, false);
