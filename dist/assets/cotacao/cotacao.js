'use strict';
const $ = id => document.getElementById(id);
const total = 6, steps = ['Torres','Altura','Largura','Acessórios','Locação e entrega','Contato'];
const labels = {rodas:'Rodas', base:'Base ajustável', plataformas:'Plataformas no topo', guarda:'Guarda-corpo'};
const accessoryChoice = {sim:'Sim', nao:'Não', algumas:'Apenas algumas torres', avaliar:'Não sei, a equipe pode avaliar'};
const initial = () => ({torres:'',alturaModo:'',altura:'',alturas:[],largura:'',larguras:[],acessorios:{},quantidades:{},atribuicoes:{},dias:'',bairro:'',cidade:'',whatsapp:''});
let data = initial(), step = 0;
const title = (value, hint='') => '<h2 id="question-title" tabindex="-1">'+value+'</h2>'+(hint?'<p class="hint">'+hint+'</p>':'');
const line = (id, label, opts='') => '<label for="'+id+'">'+label+'</label><input id="'+id+'" '+opts+'>';
const heightField = (id, label) => line(id,label,'type="text" inputmode="numeric" placeholder="Ex.: 4" maxlength="3"');
const widths = { '1':'1 m', '1.5':'1,50 m' };
const widthField = (id,label) => '<label for="'+id+'">'+label+'</label><select id="'+id+'"><option value="">Selecione</option>'+Object.entries(widths).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select>';
const radio = (name, choices) => '<div class="choices">'+Object.entries(choices).map(([k,v])=>'<label><input type="radio" name="'+name+'" value="'+k+'">'+v+'</label>').join('')+'</div>';
const field = (id, value) => { $(id).value = value ?? ''; };
const selection = name => $('question').querySelector('input[name="'+name+'"]:checked')?.value ?? '';
const checked = (name, value) => { for(const e of $('question').querySelectorAll('input[name="'+name+'"]')) e.checked = e.value === value; };
function announce(show,focus=true) { for(const k of ['wizard','review']) $(k).hidden=k!==show; $('progress').value=show==='wizard'?step+1:total; $('step-position').textContent=show==='wizard'?'Etapa '+(step+1)+' de '+total+' · '+steps[step]:'Último passo · Revisão'; if(focus) ($(show==='wizard'?'question-title':show+'-title'))?.focus(); }
function render(focus=true) {
 const box=$('question'), signal=renewSignal();$('error').hidden=true;$('back').hidden=step===0;$('next').textContent=step===total-1?'Revisar pedido':'Continuar';
 if(step===0){box.innerHTML=title('De quantas torres você precisa?','Obs. Torre é a estrutura montada.')+line('torres','Quantidade de torres','type="number" min="1" max="30" inputmode="numeric" placeholder="Ex.: 2"');field('torres',data.torres);}
 if(step===1){
   if(+data.torres===1){box.innerHTML=title('Qual a altura da torre?','A altura sobe de 1 em 1 metro. Se ainda não souber, deixe em branco.')+heightField('altura','Altura em metros');field('altura',data.altura);}
   else{
    box.innerHTML=title('As torres têm a mesma altura?','A altura sobe de 1 em 1 metro. Se ainda não souber, a equipe confirma com você.')+'<fieldset><legend>Como são as torres?</legend>'+radio('alturaModo',{igual:'Mesma altura',separada:'Alturas diferentes',avaliar:'Ainda não sei'})+'</fieldset><div id="medidas"></div>';
    checked('alturaModo',data.alturaModo);
    const update=()=>{const mode=selection('alturaModo'), wrap=$('medidas');wrap.innerHTML=mode==='igual'?heightField('altura','Altura de cada torre, em metros'):mode==='separada'?Array.from({length:+data.torres},(_,i)=>heightField('altura-'+i,'Torre '+(i+1)+' · altura em metros')).join(''):'';if(mode==='igual')field('altura',data.altura);if(mode==='separada')data.alturas.forEach((v,i)=>{if($('altura-'+i))field('altura-'+i,v);});};
    box.addEventListener('input',ev=>{const el=ev.target;if(el.id==='altura')data.altura=el.value;else if(el.id.startsWith('altura-'))data.alturas[Number(el.id.slice(7))]=el.value;},{signal});
    box.addEventListener('change',ev=>{if(ev.target.name==='alturaModo'){data.alturaModo=selection('alturaModo');update();}},{signal});update();
   }
 }
 if(step===2){
   const one=+data.torres===1, options=one?widths:{...widths,variadas:'Larguras diferentes'};
   box.innerHTML=title(one?'Qual é a largura da torre?':'Qual é a largura das torres?','Escolha 1 m ou 1,50 m.')+'<fieldset><legend>Largura</legend>'+radio('largura',options)+'</fieldset><div id="larguras"></div>';
   checked('largura',data.largura);
   const update=()=>{const wrap=$('larguras');wrap.innerHTML=selection('largura')==='variadas'?Array.from({length:+data.torres},(_,i)=>widthField('largura-'+i,'Torre '+(i+1)+' · largura')).join(''):'';data.larguras.forEach((v,i)=>{if($('largura-'+i))field('largura-'+i,v);});};
   box.addEventListener('change',ev=>{if(ev.target.name==='largura')update();else if(ev.target.id.startsWith('largura-'))data.larguras[Number(ev.target.id.slice(8))]=ev.target.value;},{signal});update();
 }
 if(step===3){const choices={...accessoryChoice};if(+data.torres<2)delete choices.algumas;
  box.innerHTML=title('Quais acessórios você precisa?','A equipe confirma os itens adequados antes de montar a cotação.')+Object.entries(labels).map(([k,v])=>'<fieldset><legend>'+v+'</legend>'+radio(k,choices)+'<div id="extras-'+k+'"></div></fieldset>').join('');
  for(const k of Object.keys(labels)){
   checked(k,data.acessorios[k]);
   const extra=$('extras-'+k);
   const selected=()=>Array.from(extra.querySelectorAll('input:checked'),x=>Number(x.value));
   const update=()=>{extra.innerHTML=selection(k)==='algumas'?'<p class="hint">Marque as torres que precisam deste acessório.</p><div class="choices">'+Array.from({length:+data.torres},(_,i)=>'<label><input type="checkbox" value="'+i+'">Torre '+(i+1)+'</label>').join('')+'</div>':'';for(const box of extra.querySelectorAll('input'))box.checked=(data.atribuicoes[k]||[]).includes(Number(box.value));};
   for(const n of box.querySelectorAll('input[name="'+k+'"]')) n.addEventListener('change',update);
   extra.addEventListener('change',()=>{data.atribuicoes[k]=selected();});update();
  }
 }
 if(step===4){box.innerHTML=title('Quanto tempo e onde entregar?')+line('dias','Dias de locação','type="number" min="1" max="3650" inputmode="numeric" placeholder="Ex.: 7"')+'<div class="twocol">'+line('bairro','Bairro','type="text" maxlength="80" placeholder="Ex.: Centro"')+line('cidade','Cidade','type="text" maxlength="80" placeholder="Ex.: Brusque"')+'</div>';['dias','bairro','cidade'].forEach(k=>field(k,data[k]));}
 if(step===5){box.innerHTML=title('Qual é o seu WhatsApp?','A equipe usará esse número para responder sobre a cotação.')+line('whatsapp','WhatsApp com DDD','type="tel" inputmode="tel" autocomplete="tel" maxlength="22" placeholder="(47) 9XXXX-XXXX"');field('whatsapp',data.whatsapp);}
 announce('wizard',focus);
}
let active = new AbortController();
function renewSignal(){active.abort();active=new AbortController();return active.signal;}
const measureOK = x => x==='' || (/^[0-9]{1,3}$/.test(x) && +x>0);
const integer = (v,min,max) => /^\d+$/.test(v)&&+v>=min&&+v<=max;
function values(){return step===0?{torres:$('torres').value}:step===1?{alturaModo:+data.torres===1?'igual':selection('alturaModo'),altura:$('altura')?.value.trim()??'',alturas:Array.from($('question').querySelectorAll('input[id^="altura-"]'),v=>v.value.trim())}:step===2?{largura:selection('largura'),larguras:Array.from($('question').querySelectorAll('select[id^="largura-"]'),v=>v.value)}:step===3?{acessorios:Object.fromEntries(Object.keys(labels).map(k=>[k,selection(k)])),atribuicoes:Object.fromEntries(Object.keys(labels).map(k=>[k,Array.from($('extras-'+k).querySelectorAll('input:checked'),x=>Number(x.value))]))}:step===4?{dias:$('dias').value,bairro:$('bairro').value.trim(),cidade:$('cidade').value.trim()}:{whatsapp:$('whatsapp').value.trim()};}
function validate(v) {
 if(step===0&&!integer(v.torres,1,30))return 'Informe de 1 a 30 torres.';
 if(step===1&&!v.alturaModo)return 'Escolha como informar a altura das torres.';
 if(step===1&& ![v.altura,...v.alturas].every(measureOK))return 'Informe a altura em metros inteiros, como 3 ou 4. Não use meio metro.';
 if(step===2 && !(Object.hasOwn(widths,v.largura) || (v.largura==='variadas' && v.larguras.length===+data.torres && v.larguras.every(x=>Object.hasOwn(widths,x)))))return 'Escolha 1 m ou 1,50 m de largura para cada torre.';
 if(step===3){for(const [k,l] of Object.entries(labels)){if(!v.acessorios[k])return 'Escolha uma opção para '+l.toLowerCase()+'.';if(v.acessorios[k]==='algumas'&&(v.atribuicoes[k].length===0||v.atribuicoes[k].length>=+data.torres))return 'Selecione quais torres precisam de '+l.toLowerCase()+'. Se forem todas, escolha Sim.';}}
 if(step===4&&(!integer(v.dias,1,3650)||v.bairro.length<2||v.cidade.length<2))return 'Informe os dias de locação, o bairro e a cidade.';
 if(step===5){let n=v.whatsapp.replace(/\D/g,'');if((n.length===12||n.length===13)&&n.startsWith('55'))n=n.slice(2);if(!/^[1-9]\d(?:9\d{8}|[2-5]\d{7})$/.test(n))return 'Informe um número brasileiro com DDD.';}
 return '';
}
function store(v){if(step===0&&+v.torres!==+data.torres){data.alturaModo='';data.altura='';data.alturas=[];data.largura='';data.larguras=[];data.acessorios={};data.atribuicoes={};}Object.assign(data,v);}
function rows(){
 const m=v=>v?String(v).replace('.',',')+' m':'A confirmar';
 const h=data.alturaModo==='avaliar'?'A confirmar':data.alturaModo==='separada'?data.alturas.map((a,i)=>'Torre '+(i+1)+': '+m(a)).join(' · '):m(data.altura);
 return [['Equipamento','Andaime tubular'],['Torres',data.torres],['Altura',h],['Largura',data.largura==='variadas'?data.larguras.map((x,i)=>'Torre '+(i+1)+': '+widths[x]).join(' · '):widths[data.largura]],...Object.entries(labels).map(([k,l])=>[l,data.acessorios[k]==='algumas'?'Sim: '+data.atribuicoes[k].map(i=>'torre '+(i+1)).join(', '):data.acessorios[k]==='sim'&&+data.torres>1?'Sim, em todas as torres':accessoryChoice[data.acessorios[k]]]),['Locação',data.dias+(+data.dias===1?' dia':' dias')],['Entrega',data.bairro+', '+data.cidade],['WhatsApp',data.whatsapp]];
}
function visual(target){
  const h=i=>data.alturaModo==='avaliar'?'':data.alturaModo==='separada'?data.alturas[i]:data.altura;
  const w=i=>widths[data.largura==='variadas'?data.larguras[i]:data.largura];
  window.renderQuoteTower($(target),{count:+data.torres,height:h,width:w,items:labels,choices:data.acessorios,assignments:data.atribuicoes});
}
function review(){
 const e=$('summary'), details=rows();
 e.replaceChildren(...details.map(([k,v])=>{const g=document.createElement('div'),t=document.createElement('dt'),d=document.createElement('dd');t.textContent=k;d.textContent=v;g.append(t,d);return g;}));
 visual('tower-review');
 const link=$('send-quote'), url=new URL(link.dataset.destination);
 url.searchParams.set('text','Olá! Gostaria de uma cotação de andaime tubular.\n\n'+details.map(([k,v])=>k+': '+v).join('\n'));
 link.href=url.href;
 announce('review');
}
$('wizard').addEventListener('submit',ev=>{ev.preventDefault();const v=values(),err=validate(v);if(err){$('error').textContent=err;$('error').hidden=false;return;}store(v);if(step===total-1)review();else{step++;render();}});
$('back').addEventListener('click',()=>{if(step>0){store(values());step--;render();}});
$('edit').addEventListener('click',()=>{step=0;render();});
render(false);
