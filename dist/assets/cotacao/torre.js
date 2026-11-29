'use strict';
const svgNS='http://www.w3.org/2000/svg';
const towerScale=h=>Math.min(40,182/h);
const towerTop=(h,max)=>256-h*towerScale(max);
const towerLabel=h=>h+' m';
function measureSvg(root,x1,y1,x2,y2,label,kind){
 const add=(tag,attrs,text)=>{const node=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));if(text)node.textContent=text;root.append(node);};
 const color='#a22e07';
 const stroke={stroke:color,'stroke-width':1.4,'stroke-linecap':'round'};
 const vertical=kind==='height';
 const span=vertical?y2-y1:x2-x1;
 add('line',{x1,y1,x2,y2,...stroke,'data-measure':kind});
 const guide=(a,b,c,d)=>add('line',{x1:a,y1:b,x2:c,y2:d,...stroke,'stroke-dasharray':'2 3',opacity:.75});
 const x=(x1+x2)/2,y=(y1+y2)/2;
 if(vertical){guide(x1-4,y1,x1+10,y1);guide(x2-4,y2,x2+10,y2);}
 else{guide(x1,y1-3,x1,y1+9);guide(x2,y2-3,x2,y2+9);}
 if(span>=12){
  const a=vertical?[[x1-3,y1+5],[x1,y1],[x1+3,y1+5]]:[[x1+5,y1-3],[x1,y1],[x1+5,y1+3]];
  const b=vertical?[[x2-3,y2-5],[x2,y2],[x2+3,y2-5]]:[[x2-5,y2-3],[x2,y2],[x2-5,y2+3]];
  for(const pts of [a,b])add('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',...stroke});
 }
 add('text',{x:vertical?x-6:x,y:vertical?y+4:y-6,'text-anchor':vertical?'end':'middle','font-size':14,'font-weight':750,fill:color,stroke:'#fff','stroke-width':3,'paint-order':'stroke', 'data-measure-label':kind},label);
}
function towerSvg(h,w,opts,maxHeight,showHeight=true){
 const svg=document.createElementNS(svgNS,'svg');
 const put=(tag,attrs)=>{const e=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));svg.append(e);return e;};
 const edge=(x1,y1,x2,y2,stroke='#4d5956',size=3)=>put('line',{x1,y1,x2,y2,stroke,'stroke-width':size,'stroke-linecap':'round'});
 const slab=(pts,fill,stroke)=>put('polygon',{points:pts.map(p=>p.join(',')).join(' '),fill,stroke,'stroke-width':1.5});
 const W=w==='1,50 m'?60:40, left=57-W/2, right=57+W/2, dx=W*.32, dy=-12, foot=256;
 const scale=towerScale(maxHeight), top=towerTop(h,maxHeight);
 const corner=(y)=>[[left,y],[right,y],[right+dx,y+dy],[left+dx,y+dy]];
 const level=(y,color,width=2.3)=>{const c=corner(y);for(let i=0;i<4;i++)edge(...c[i],...c[(i+1)%4],color,width);};
 const description=h+' m de altura e '+w+' de largura; '+(opts.base?'base ajustável':opts.wheels?'rodas':'sem rodas nem base ajustável representadas')+(opts.deck?', com plataforma no topo':'')+(opts.rail?', com guarda-corpo acima da altura indicada':'');
 for(const [k,v] of Object.entries({viewBox:showHeight?'-40 0 178 286':'0 0 138 286',role:'img','aria-label':description,'data-height':h,'data-platform':opts.deck,'data-guardrail':opts.rail,'data-foot':opts.base?'base':opts.wheels?'wheels':'standard'}))svg.setAttribute(k,v);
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
 if(showHeight)measureSvg(svg,left-13,top,left-13,foot,towerLabel(h),'height');
 return svg;
}
// Illustrative composition only, not an installation drawing.
function joinedSvg(group, config, maxHeight, optionsFor){
 const svg=document.createElementNS(svgNS,'svg');
 const create=(tag,attrs,value)=>{const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(value)el.textContent=value;return el;};
 const dx=133, artWidth=138+dx*(group.length-1), width=artWidth+42;
 for(const [k,v] of Object.entries({viewBox:'-42 0 '+width+' 286',width,height:286,role:'img',class:'tower-joined-image','aria-label':'Ilustração de torres interligadas por plataformas','data-towers':group.length}))svg.setAttribute(k,v);
 if(group.length>2)svg.style.minWidth=(83*group.length)+'px';
 const h=i=>Number(config.height(i))||0;
 const scale=towerScale(maxHeight);
 const profile=i=>{const w=config.width(i)==='1,50 m'?60:40;return{left:57-w/2,right:57+w/2,depth:w*.32};};
 for(const [j,i] of group.entries()){
  if(j===0)continue;
  const prev=group[j-1], p=profile(prev), q=profile(i);
  const x1=(j-1)*dx+p.right,x2=j*dx+q.left, a=h(prev), b=h(i);
  if(a>0&&a===b&&config.linkPlatforms(prev)){
   const y=256-a*scale;
   svg.append(create('polygon',{points:`${x1},${y} ${x2},${y} ${x2+q.depth},${y-12} ${x1+p.depth},${y-12}`,fill:'#d57443',stroke:'#813617','stroke-width':1.5,'data-connection':'illustrated'}));
  }else{
   const y=33;
   svg.append(create('line',{x1:(j-1)*dx+60,y1:y,x2:j*dx+60,y2:y,stroke:'#a22e07','stroke-width':2,'stroke-dasharray':'5 4','data-connection':'pending'}));
  }
 }
 for(const [j,i] of group.entries()){
  const x=j*dx;
  if(h(i)){
   const tower=towerSvg(h(i),config.width(i),optionsFor(i),maxHeight,false);
   for(const [k,v] of Object.entries({x,y:0,width:138,height:286,'aria-hidden':true}))tower.setAttribute(k,v);
   svg.append(tower);
  }else{
   svg.append(create('rect',{x:x+23,y:95,width:70,height:160,rx:7,fill:'#f6f8f5',stroke:'#87928c','stroke-dasharray':'5 4'}));
   svg.append(create('text',{x:x+58,y:178,'text-anchor':'middle','font-size':11,fill:'#424b45'},'Altura a definir'));
  }
  svg.append(create('text',{x:x+60,y:18,'text-anchor':'middle','font-size':13,'font-weight':700,fill:'#252522'},'Torre '+(i+1)));
 }
 const equalHeight=h(group[0])>0&&group.every(i=>h(i)===h(group[0]));
 for(const [j,i] of group.entries()){
  if(!h(i)||equalHeight&&j>0)continue;
  const left=j*dx+profile(i).left-14;
  measureSvg(svg,left,towerTop(h(i),maxHeight),left,256,towerLabel(h(i)),'height');
 }
 const length=config.groupLength(group);
 if(length){
  const upper=Math.min(...group.map(i=>h(i)?towerTop(h(i),maxHeight)-(optionsFor(i).rail?31:12):95));
  const y=Math.max(36,upper-14), last=profile(group.at(-1));
  measureSvg(svg,profile(group[0]).left,y,(group.length-1)*dx+last.right+last.depth,y,length,'length');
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
 const optionsFor=i=>({base:assigned('base',i),wheels:!assigned('base',i)&&assigned('rodas',i),deck:assigned('plataformas',i),rail:assigned('guarda',i)});
 const groups=config.groups||Array.from({length:config.count},(_,i)=>[i]);
 if(config.count>1&&groups.length===1)list.classList.remove('multiple');
 for(const group of groups){
  if(group.length>1){
   const unit=el('section','tower-unit tower-linked');
   unit.append(el('h3',null,'Torres '+(group[0]+1)+' a '+(group.at(-1)+1)+' unidas'));
   const art=el('div','tower-linked-art');
   if(group.length>2){art.tabIndex=0;art.setAttribute('role','region');art.setAttribute('aria-label','Imagem das torres unidas, com rolagem lateral se necessário');}
   art.append(joinedSvg(group,config,tallest,optionsFor));unit.append(art);
   unit.append(el('p','tower-dimensions',config.groupDimensions(group)),
    el('p','tower-config',config.groupPlatforms(group)));
   if(group.some((i,j)=>j>0&&(!config.linkPlatforms(group[j-1])||!Number(config.height(i))||Number(config.height(i))!==Number(config.height(group[j-1])))))unit.append(el('p','tower-note','A linha tracejada indica uma união solicitada. A posição da plataforma será confirmada no projeto.'));
   list.append(unit);continue;
  }
  const i=group[0];
  const h=Number(config.height(i)),w=config.width(i),base=assigned('base',i),wheels=assigned('rodas',i);
  const both=base&&wheels;dual||=both;
  const item=el('section','tower-unit');item.append(el('h3',null,'Torre '+(i+1)),el('p','tower-dimensions',(h?h+' m':'Altura a confirmar')+' × '+w));
  const picture=el('div','tower-picture');
  if(h){const options={base,wheels:!base&&wheels,deck:assigned('plataformas',i),rail:assigned('guarda',i)};picture.append(towerSvg(h,w,options,tallest));if(both){const toggle=el('button','tower-toggle','Ver com rodas');toggle.type='button';let baseMode=true;toggle.addEventListener('click',()=>{baseMode=!baseMode;picture.replaceChildren(towerSvg(h,w,{...options,base:baseMode,wheels:!baseMode},tallest));toggle.textContent=baseMode?'Ver com rodas':'Ver com base ajustável';});item.append(picture,toggle);}else item.append(picture);}
  else{picture.append(el('p','tower-empty','Sem imagem: altura não informada.'));item.append(picture);}
  const labels=Object.entries(config.items).filter(([key])=>assigned(key,i)).map(([,name])=>name);
  item.append(el('p','tower-config',config.details?config.details(i):labels.length?labels.join(' · '):'Sem acessórios confirmados'));
  if(both)item.append(el('p','tower-note','Duas opções de apoio solicitadas. A equipe confirma a compatibilidade.'));
  list.append(item);
 }
 if(groups.some(g=>g.length>1))card.append(el('p','tower-note',config.linkNote));
 if(Array.from({length:config.count},(_,i)=>assigned('guarda',i)&&Number(config.height(i))>0).some(Boolean))card.append(el('p','tower-note','A altura indicada não inclui o guarda-corpo.'));
 const pending=Object.values(config.choices).includes('avaliar');
 card.append(el('p','tower-note','Simulação baseada no modelo do catálogo. Não é foto da montagem nem projeto técnico. Omitir um acessório no pedido não significa que ele seja dispensável na obra.'+(pending?' Acessórios a confirmar não aparecem montados.':'')+(dual?' Bases e rodas não são exibidas juntas no mesmo apoio.':'')));
 const ref=el('details','tower-reference'), sum=el('summary',null,'Ver foto original do catálogo (outra configuração)'), photo=el('img');photo.src='/assets/equipment-preview/01.png';photo.alt='Foto do andaime tubular no catálogo Franzói Andaimes';photo.width=118;photo.height=160;ref.append(sum,photo);card.append(ref);
};
