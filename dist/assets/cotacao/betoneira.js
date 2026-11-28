'use strict';
const $ = id => document.getElementById(id);
const form = $('wizard');
const pages = Array.from(form.querySelectorAll('[data-step]'));
const steps = ['Capacidade', 'Locação e entrega', 'Contato'];
const models = new Map([['150','Pequena · 150 litros'],['250','Média · 250 litros'],['400','Grande · 400 litros']]);
let step = 0;
function showStep(focus = true) {
  pages.forEach((page, index) => {page.hidden = index !== step;});
  $('error').hidden = true;
  $('back').hidden = step === 0;
  $('next').textContent = step === 2 ? 'Revisar pedido' : 'Continuar';
  form.hidden = false;
  $('review').hidden = true;
  $('progress').value = step + 1;
  $('step-position').textContent = 'Etapa ' + (step + 1) + ' de 3 · ' + steps[step];
  if (focus) pages[step].querySelector('h2').focus();
}
const model = () => form.querySelector('input[name="modelo"]:checked')?.value;
const value = id => $(id).value.trim();
function validate() {
  if (step === 0 && !models.has(model())) return 'Escolha a capacidade da betoneira.';
  if (step === 1 && (!/^\d+$/.test(value('dias')) || !$('dias').validity.valid || value('cidade').length < 2 || value('bairro').length < 2)) return 'Informe os dias de locação (de 1 a 3650), a cidade e o bairro.';
  if (step === 2) {
    let phone = value('whatsapp').replace(/\D/g, '');
    if ([12,13].includes(phone.length) && phone.startsWith('55')) phone = phone.slice(2);
    if (!/^[1-9]\d(?:9\d{8}|[2-5]\d{7})$/.test(phone)) return 'Informe um número brasileiro com DDD.';
  }
  return '';
}
function review() {
  const pairs = [['Equipamento','Betoneira'], ['Capacidade',models.get(model())], ['Locação',value('dias') + (+value('dias') === 1 ? ' dia' : ' dias')], ['Cidade',value('cidade')], ['Bairro',value('bairro')], ['WhatsApp',value('whatsapp')]];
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
  target.searchParams.set('text', 'Olá! Gostaria de uma cotação de betoneira.\n\n' + pairs.map(([key, data]) => key + ': ' + data).join('\n'));
  link.href = target.href;
  $('step-position').textContent = 'Último passo · Revisão';
  form.hidden = true;
  $('review').hidden = false;
  $('review-title').focus();
}
form.addEventListener('submit', event => {
  event.preventDefault();
  const error = validate();
  if (error) {
    $('error').textContent = error;
    $('error').hidden = false;
    return;
  }
  if (step < 2) {step++;showStep();}
  else review();
});
$('back').addEventListener('click', () => {if (step > 0) {step--;showStep();}});
$('edit').addEventListener('click', () => {step = 0;showStep();});
showStep(false);
