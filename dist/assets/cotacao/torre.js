'use strict';
const svgNS='http://www.w3.org/2000/svg';
function towerSvg(h,w,opts,maxHeight){
 const svg=document.createElementNS(svgNS,'svg');
 const put=(tag,attrs)=>{const e=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));svg.append(e);return e;};
 const edge=(x1,y1,x2,y2,stroke='#4d5956',size=3)=>put('line',{x1,y1,x2,y2,stroke,'stroke-width':size,'stroke-linecap':'round'});
 const slab=(pts,fill,stroke)=>put('polygon',{points:pts.map(p=>p.join(',')).join(' '),fill,stroke,'stroke-width':1.5});
 const W=w==='1,50 m'?60:40, left=57-W/2, right=57+W/2, dx=W*.32, dy=-12, foot=256;
 const scale=Math.min(40,182/maxHeight), top=foot-h*scale;
 const corner=(y)=>[[left,y],[right,y],[right+dx,y+dy],[left+dx,y+dy]];
 const level=(y,color,width=2.3)=>{const c=corner(y);for(let i=0;i<4;i++)edge(...c[i],...c[(i+1)%4],color,width);};
 const description=h+' m de altura e '+w+' de largura; '+(opts.base?'base ajustável':opts.wheels?'rodas':'sem rodas nem base ajustável representadas')+(opts.deck?', com plataforma no topo':'')+(opts.rail?', com guarda-corpo':'');
 for(const [k,v] of Object.entries({viewBox:'0 0 138 286',role:'img','aria-label':description,'data-height':h,'data-platform':opts.deck,'data-guardrail':opts.rail,'data-foot':opts.base?'base':opts.wheels?'wheels':'standard'}))svg.setAttribute(k,v);
 put('ellipse',{cx:66,cy:273,rx:50,ry:5,fill:'#dfe5e0'});
 const base=corner(foot), upper=corner(top);
 for(let i=2;i<4;i++)edge(...base[i],...upper[i],'#909997',2.5);
 const bands=h<=18?h:9;
 for(let i=0;i<=bands;i++){
  const y=foot-i*(h*scale/bands);
  level(y,i===0||i===bands?'#3c4643':'#87928c');
  if(i<bands&&h<=18){const y2=y-scale;edge(right,y,right+dx,y2+dy,'#6d7974',1.4);}
 }
 for(let i=0;i<2;i++){edge(...base[i],...upper[i],'#37423e',3.8);edge(base[i][0]+.7,base[i][1],upper[i][0]+.7,upper[i][1],'#8a9590',1.1);}
 if(opts.deck)slab(corner(top),'#464e4b','#293732');
 if(opts.rail){for(const [x,y] of upper)edge(x,y,x,y-19,'#4d5956',2.8);level(top-19,'#4d5956');level(top-10,'#7d8982',1.15);}
 for(const [x,y] of base){
  if(opts.base){
   edge(x,y,x,y+13,'#4d5552',3.5);edge(x-4,y+4,x+4,y+4,'#798881',2.4);slab([[x-6,y+13],[x+6,y+13],[x+9,y+11],[x-3,y+11]],'#555e57','#39443e');
  }else if(opts.wheels){
   edge(x,y,x,y+7,'#47534e',3);put('circle',{cx:x+1,cy:y+10,r:4.5,fill:'#343d39',stroke:'#77847e','stroke-width':1});put('circle',{cx:x+1,cy:y+10,r:1.1,fill:'#aeb8af'});
  }else edge(x-3,y+2,x+3,y+2,'#53605b',2);
 }
 return svg;
}
window.renderQuoteTower=function(root,config){
 const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e;};
 const card=el('figure','tower-card');root.replaceChildren(card);
 card.append(el('figcaption','tower-cap','Configuração solicitada'),el('p','tower-note',config.count===1?'1 torre':'Total: '+config.count+' torres'));
 const list=el('div','tower-scene');if(config.count>1)list.classList.add('multiple');card.append(list);
 let dual=false;
 const assigned=(key,i)=>config.choices[key]==='sim'||(config.choices[key]==='algumas'&&(config.assignments[key]||[]).includes(i));
 const tallest=Math.max(1,...Array.from({length:config.count},(_,i)=>Number(config.height(i))||0));
 for(let i=0;i<config.count;i++){
  const h=Number(config.height(i)),w=config.width(i),base=assigned('base',i),wheels=assigned('rodas',i);
  const both=base&&wheels;dual||=both;
  const item=el('section','tower-unit');item.append(el('h3',null,'Torre '+(i+1)),el('p','tower-dimensions',(h?h+' m':'Altura a confirmar')+' × '+w));
  const picture=el('div','tower-picture');
  if(h){const options={base,wheels:!base&&wheels,deck:assigned('plataformas',i),rail:assigned('guarda',i)};picture.append(towerSvg(h,w,options,tallest));if(both){const toggle=el('button','tower-toggle','Ver com rodas');toggle.type='button';let baseMode=true;toggle.addEventListener('click',()=>{baseMode=!baseMode;picture.replaceChildren(towerSvg(h,w,{...options,base:baseMode,wheels:!baseMode},tallest));toggle.textContent=baseMode?'Ver com rodas':'Ver com base ajustável';});item.append(picture,toggle);}else item.append(picture);}
  else{picture.append(el('p','tower-empty','Sem imagem: altura não informada.'));item.append(picture);}
  const labels=Object.entries(config.items).filter(([key])=>assigned(key,i)).map(([,name])=>name);
  item.append(el('p','tower-config',labels.length?labels.join(' · '):'Sem acessórios confirmados'));
  if(both)item.append(el('p','tower-note','Duas opções de apoio solicitadas. A equipe confirma a compatibilidade.'));
  list.append(item);
 }
 const pending=Object.values(config.choices).includes('avaliar');
 card.append(el('p','tower-note','Simulação baseada no modelo do catálogo. Não é foto da montagem nem projeto técnico. Omitir um acessório no pedido não significa que ele seja dispensável na obra.'+(pending?' Acessórios a confirmar não aparecem montados.':'')+(dual?' Bases e rodas não são exibidas juntas no mesmo apoio.':'')));
 const ref=el('details','tower-reference'), sum=el('summary',null,'Ver foto original do catálogo (outra configuração)'), photo=el('img');photo.src='/assets/equipment-preview/01.png';photo.alt='Foto do andaime tubular no catálogo Franzói Andaimes';photo.width=118;photo.height=160;ref.append(sum,photo);card.append(ref);
};
