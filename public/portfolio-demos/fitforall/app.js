import data from './data.js?v=21'
const $=s=>document.querySelector(s), dialog=$('dialog'), panel=$('#panel')
const paths={arrow:'M3 12h18m-7-7 7 7-7 7',heart:'M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',bag:'M4 7h16l1 14H3ZM9 9V5a3 3 0 1 1 6 0v4',chev:'m6 9 6 6 6-6',plus:'M4 12h16M12 4v16',minus:'M4 12h16',x:'M5 5l14 14M5 19 19 5',menu:'M2 6h20M2 12h20M2 18h20',copy:'M9 9h11v12H9zM5 15H3V3h11v2',filter:'M2 7h5m4 0h11M7 4v6h4V4ZM2 17h11m4 0h5m-9-3v6h4v-6Z'}
const svg=n=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[n]+'"/></svg>',icon=n=>'<i>'+svg(n)+'</i>'
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=svg(i.dataset.icon))
$('#rays').innerHTML=Array.from({length:11},(_,i)=>'<path d="M60 45V34" transform="rotate('+(i-5)*15+' 60 66)"/>').join('')
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)addEventListener('scroll',()=>$('.seal').style.setProperty('--turn',scrollY*.16+'deg'),{passive:true})
const money=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
const colors={'Preto':'#171614','Vinho':'#72182a','Manteiga':'#ffefb2','Branco':'#fff','Azul Marinho':'#1d2540','Marrom':'#653621','Verde Militar':'#535638','Off White':'#eeeadd','Terracota':'#ac593d','Areia':'#dcc5a5','Rosa':'#edabbc','Lilás':'#b291cf','Azul':'#27589d','Cinza':'#aaa','Bordô':'#5f1b33','Amarelo':'#fddc59','Azul Claro':'#9cc8e4','Verde Claro':'#afcda5','Pink':'#ea387c','Vermelho':'#c62827','Melancia':'#ef6969'}
const cats=['Novidades','Vestidos','Saias e shorts','Tops','Regatas e camisetas','Calças e macacões','Acessórios']
const order=[31,1,32,15,11,0,9,33,4,5,6,7,8,12,10,3,2,...data.map((_,i)=>i)]
const list=[...new Set(order)].map(id=>{
 const p=data[id],brand=p.title.match(/(Hook\S*(?: Sportswear)?|Trilha Verão|Fit For All|Mormaii)$/i)?.[0]||''
 const type=/^Vestido/.test(p.title)?1:/^(Saia|Shorts)/.test(p.title)?2:/^Top/.test(p.title)?3:/^(Regata|Camiseta)/.test(p.title)?4:/^Boné/.test(p.title)?6:5
 return Object.assign(p,{id,name:p.title.slice(0,p.title.length-brand.length).trim(),brand:brand.startsWith('Hook')?'Hook Sportswear':brand||'Fit For All',cat:cats[type],beach:[1,2,6].includes(type)||/Beach/i.test(p.title),fitness:[3,4,5].includes(type)||/^Shorts /.test(p.title)})
})
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('ffa_'+k))??d}catch{return d}}
let likes=read('likes',[]),bag=read('bag',[]),category=cats[0],limit=8,size='',color='',sort='',selected={},product,shade,fit,timer
for(const item of bag)if(item.id===30&&item.shade==='Cinza')item.shade='Azul Marinho'
const save=()=>{try{localStorage.setItem('ffa_likes',JSON.stringify(likes));localStorage.setItem('ffa_bag',JSON.stringify(bag))}catch{}$('#count').textContent=bag.reduce((s,x)=>s+x.qty,0)}
const img=(p,c=Object.keys(p.colors)[0])=>'<img loading="lazy" alt="'+p.name.replaceAll('"','&quot;')+' — '+c+'" src="/portfolio-demos/fitforall/assets/'+p.colors[c].img+'.webp">'
const swatches=(p,current,kind)=>Object.keys(p.colors).map(c=>'<button class="swatch '+(current===c?'sel':'')+'" data-color="'+c+'" title="'+c+'" aria-label="'+c+'" aria-pressed="'+(c===current)+'" data-'+kind+'="'+c+'" data-id="'+p.id+'"></button>').join('')
const options=p=>Object.keys(p.colors).filter(c=>(!color||c===color)&&(!size||p.colors[c].sizes.includes(size)))
const current=p=>options(p).includes(selected[p.id])?selected[p.id]:options(p)[0]
function card(p){
 const c=current(p),liked=likes.includes(p.id)
 return '<article><div class="pic"><button class="photo" data-open="'+p.id+'">'+img(p,c)+'</button><button class="like '+(liked?'liked':'')+'" data-like="'+p.id+'" aria-label="Favoritar" aria-pressed="'+liked+'">'+icon('heart')+'</button><button class="plus" aria-label="Escolher tamanho" data-open="'+p.id+'">'+icon('plus')+'</button></div><span class="label">'+p.brand+'</span><button class="name" data-open="'+p.id+'">'+p.name+'</button><div class="price">'+money(p.price)+'</div><div class="dots">'+(size||color?'<small>'+c+'</small>':swatches(p,c,'pick'))+'</div></article>'
}
function render(){
 const group=category==='Beach Tennis'||category==='Fitness'
 $('#heading').textContent=category
 $('#tabs').innerHTML=cats.map(c=>'<button class="'+(category===c?'sel':'')+'" data-cat="'+c+'">'+(c===cats[0]?'Tudo':c)+'</button>').join('')
 const rows=list.filter(p=>(category===cats[0]||(group?(category==='Fitness'?p.fitness:p.beach):category===p.cat))&&options(p).length)
 if(sort)rows.sort((a,b)=>(a.price-b.price)*(sort==='Menor preço'?1:-1))
 $('#active').innerHTML=[color,size,sort].filter(Boolean).length?'<button class="under" data-act="clear">'+[color,size,sort].filter(Boolean).join(' · ')+' — Limpar filtros ×</button>':''
 $('#products').innerHTML=rows.slice(0,limit).map(card).join('')||'<p>Nenhuma peça nessa combinação. Experimente outro filtro.</p>'
 $('#more').hidden=rows.length<=limit
 $('#more').innerHTML='Ver mais peças ('+(rows.length-limit)+') '+icon('plus')
}
function sheet(title,html,detail=false){
 dialog.classList.toggle('detail',detail)
 $('#panelTitle').textContent=title;panel.innerHTML=html
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function go(cat){
 dialog.close();category=cat;limit=8;size=color=sort='';render()
 const tab=$('.tabs .sel');$('#tabs').scrollLeft=tab?tab.offsetLeft-$('#tabs').offsetLeft:0
 $('#shop').scrollIntoView()
}
function row(p){return '<button class="cartline" data-open="'+p.id+'">'+img(p)+'<span>'+p.name+'<small>'+p.brand+' · '+money(p.price)+'</small></span></button>'}
function search(){
 sheet('Buscar','<input type="search" aria-label="Buscar produtos" placeholder="Peça, marca ou cor" maxlength="80"><div id="results"></div>')
 const input=$('input'),clean=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 input.oninput=()=>{
 const query=clean(input.value.trim()).split(/\s+/)
 const matches=list.filter(p=>query.every(word=>clean(p.title+' '+p.brand+' '+Object.keys(p.colors).join(' ')).includes(word)))
 $('#results').innerHTML=matches.map(row).join('')||'<p>Nenhuma peça encontrada.</p>'
 };input.oninput();input.focus()
}

function details(){
 const p=product
 sheet('Detalhes da peça','<div class="detailmain">'+img(p,shade)+'<div><span class="label">'+p.brand+'</span><h3>'+p.name+'</h3><div class="price">'+money(p.price)+'</div><span class="label">Cor · '+shade+'</span><div class="dots">'+swatches(p,shade,'shade')+'</div><span class="label">Tamanho</span><div class="chips">'+[...new Set(p.colors[shade].sizes)].map(s=>'<button data-fit="'+s+'" class="'+(fit===s?'sel':'')+'">'+s+'</button>').join('')+'</div><small role="status" id="error"></small><button class="cta" data-act="add">Adicionar à sacola '+icon('bag')+'</button>'+(fitting.accepts(p,shade)?'<button data-act="tryOn" class="try">Experimentar no look '+icon('arrow')+'</button>':'')+'<p>Demonstração independente. Preços ilustrativos e sacola simulada.</p><button class="under" data-like="'+p.id+'">'+(likes.includes(p.id)?'Remover dos favoritos':'Salvar nos favoritos')+'</button></div></div>',true)
}
function cart(){
 const total=bag.reduce((a,x)=>a+data[x.id].price*x.qty,0)

 sheet('Sacola ('+$('#count').textContent+')',bag.length?bag.map((x,i)=>'<div class="cartline">'+img(data[x.id],x.shade)+'<div><strong>'+data[x.id].name+'</strong><small>'+x.shade+' · '+x.fit+' · '+money(x.qty*data[x.id].price)+'</small><div class="qty"><button data-dec="'+i+'" aria-label="Diminuir">'+icon('minus')+'</button>'+x.qty+'<button data-inc="'+i+'" aria-label="Aumentar">'+icon('plus')+'</button></div></div><button aria-label="Remover" data-remove="'+i+'">'+icon('x')+'</button></div>').join('')+'<h3 class="row">Subtotal <span>'+money(total)+'</span></h3><p>Simulação sem pagamento ou envio à loja.</p><button class="cta" data-act="simulate">Simular pedido</button><button class="under" data-act="close">Continuar comprando</button>':'<p>Sua sacola está vazia.</p><button class="cta" data-cat="Novidades">Explorar coleção '+icon('arrow')+'</button>')
}
function filter(){
 const chips=(key,values,val)=>'<div class="chips">'+values.map(x=>'<button data-filter="'+key+'" class="'+(x===val?'sel':'')+'">'+x+'</button>').join('')+'</div>'
 sheet('Filtros','<h3>Ordenar</h3>'+chips('sort',['Menor preço','Maior preço'],sort)+'<h3>Tamanho</h3>'+chips('size',['P','M','G','GG','U'],size)+'<h3>Cor</h3>'+chips('color',Object.keys(colors),color)+'<button class="cta" data-act="apply">Ver peças '+icon('arrow')+'</button><button class="under" data-act="clear">Limpar filtros</button>')
}
function addLine({id,shade,fit}){
 const line=bag.find(x=>x.id===id&&x.shade===shade&&x.fit===fit)
 if(line)line.qty++;else bag.push({id,shade,fit,qty:1})
}
const actions={
 simulate:()=>sheet('Pedido simulado','<p>Você concluiu a demonstração. Nenhum pedido foi enviado e nenhuma cobrança foi feita.</p><button class="cta" data-act="close">Voltar à vitrine</button>'),
 tryOn:()=>fitting.tryOn(product,shade,fit),
 close:()=>dialog.close(),menu:()=>sheet('Coleções','<button class="link" data-act="look">Monte seu look '+icon('arrow')+'</button>'+['Novidades','Beach Tennis','Fitness',...cats.slice(1)].map(c=>'<button class="link" data-cat="'+c+'">'+c+icon('arrow')+'</button>').join('')),
 look:()=>{dialog.close();location.hash='look';$('#look').scrollIntoView()},
 filter,search,bag:cart,likes:()=>sheet('Favoritos',likes.map(id=>row(data[id])).join('')||'<p>Toque no coração de uma peça para salvar aqui.</p><button data-cat="Novidades" class="cta">Explorar coleção</button>'),
 clear:()=>{size=color=sort='';actions.apply()},
 apply:()=>{if(dialog.open){for(const b of panel.querySelectorAll('[data-filter].sel')){if(b.dataset.filter==='sort')sort=b.textContent;if(b.dataset.filter==='size')size=b.textContent;if(b.dataset.filter==='color')color=b.textContent}dialog.close()}limit=8;render();$('#shop').scrollIntoView()},
 more:()=>{limit+=12;render()},

 add:()=>{
 if(!fit){$('#error').textContent='Escolha seu tamanho.';return}
 addLine({id:product.id,shade,fit})
 save();cart()
 }}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b){if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close();return}
 const d=b.dataset
 if(d.act){if(d.act==='apply')size=color=sort='';if(d.act==='clear')dialog.close();actions[d.act]()}
 if(d.cat)go(d.cat)
 if(d.pick){selected[d.id]=d.pick;b.closest('article').outerHTML=card(data[d.id])}
 if(d.open){product=data[d.open];shade=dialog.open?Object.keys(product.colors)[0]:current(product);fit=(!dialog.open&&size)||'';details()}
 if(d.shade){shade=d.shade;fit='';details()}
 if(d.fit){fit=d.fit;panel.querySelectorAll('[data-fit]').forEach(x=>x.classList.toggle('sel',x===b));$('#error').textContent=''}
 if(d.filter){const was=b.classList.contains('sel');b.parentNode.querySelectorAll('button').forEach(x=>x.classList.remove('sel'));if(!was)b.classList.add('sel')}
 if(d.like){const id=+d.like;likes=likes.includes(id)?likes.filter(x=>x!==id):[id,...likes];save();render();if(dialog.open)details()}
 for(const k of ['inc','dec','remove'])if(k in d){const i=+d[k];if(k==='remove'||(bag[i].qty+=k==='inc'?1:-1)<=0)bag.splice(i,1);save();cart()}
})
$('#edits').innerHTML=[['Beach Tennis','41-0'],['Fitness','52-0'],['Acessórios','37-0']].map(([c,f])=>'<button data-cat="'+c+'"><img loading="lazy" src="/portfolio-demos/fitforall/assets/'+f+'.webp" alt="">'+c+icon('arrow')+'</button>').join('')
save();render()
dialog.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();dialog.close()}
})

import {initLooks} from './look.js?v=21'
const fitting=initLooks({colors,list,data,img,money,icon,sheet,dialog,addLine,save,cart})
