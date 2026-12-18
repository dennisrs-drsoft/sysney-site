import {simulate} from './demo.js'
import './ui.js'
export const $=q=>document.querySelector(q)
export const money=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export const opts=(a,v='')=>a.map(x=>'<option '+(v===x?'selected':'')+'>'+esc(x)+'</option>').join('')
export async function api(route,data,token){
 let r
 try{r=await simulate(route,data?{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)}:{})}
 catch{throw Error('Sem conexão. Tente novamente.')}
 const result=await r.json()
 if(!r.ok)throw Object.assign(Error(result.error),{status:r.status})
 return result
}
const paths={
 menu:'M2 7h20M2 17h20',search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6',
 bag:'M4 7h16l1 15H3L4 7ZM8.5 9V5.5a3.5 3.5 0 0 1 7 0V9',
 user:'M16.5 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0M3 22a9 8 0 0 1 18 0',
 heart:'M20.5 5.5a5.5 5.5 0 0 0-8 .1L12 6l-.5-.4a5.5 5.5 0 0 0-8 7.6L12 21l8.5-7.8a5.5 5.5 0 0 0 0-7.7Z',
 arrow:'M2 12h20m-7-7 7 7-7 7',close:'M4 4l16 16M4 20 20 4',
 filter:'M2 7h6m4 0h10M2 17h12m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 plus:'M3 12h18M12 3v18'
}
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(el=>{
 if(el.tagName==='I')el.outerHTML=icon(el.dataset.icon)
 else el.innerHTML=icon(el.dataset.icon)
})
export function btn(parent,text,fn,cls='line'){
 const b=document.createElement('button')
 b.type='button';b.className=cls;b.innerHTML=text;b.onclick=fn;parent.append(b);return b
}
export const drawer=$('#drawer'),box=$('#content')
export function show(title,html='',mode=''){
 $('#title').textContent=title
 $('#error').textContent=''
 drawer.className=mode
 box.innerHTML=html
 if(!drawer.open)drawer.showModal()
 drawer.scrollTop=0
 $('#close').focus({preventScroll:true})
}
export function problem(e){
 $('#error').textContent=e.message
 $('#error').scrollIntoView({block:'nearest'})
}
$('#close').onclick=()=>drawer.close()
drawer.onclick=e=>{
 const r=drawer.getBoundingClientRect()
 if(e.target===drawer&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))drawer.close()
}
export const orderNumber=id=>'Nº '+String(id).padStart(5,'0')
export function summary(sum){
 return `<dl><div><dt>Subtotal</dt><dd>${money(sum.subtotal)}</dd></div>
 ${sum.discount?'<div><dt>Desconto</dt><dd>− '+money(sum.discount)+'</dd></div>':''}
 <div><dt>Frete</dt><dd>${sum.shipping?money(sum.shipping):'Grátis'}</dd></div>
 <div><dt>Total</dt><dd>${money(sum.total)}</dd></div></dl>`
}
export function orderDetails(o){
 const c=o.customer
 return `<p>${new Date(o.created).toLocaleString('pt-BR')} · <strong>${o.status}</strong></p>
 ${o.lines.map(l=>`<div class="mini"><img src="${esc(l.photo)}" alt=""><div>${esc(l.name)}<small>${esc(l.color)} · ${esc(l.size)} · ${Number(l.qty)} un.</small></div><b>${money(l.price*l.qty)}</b></div>`).join('')}
 ${summary(o)}<p>${o.payment} · Simulação sem cobrança</p>
 <h3>Entrega ${o.delivery==='normal'?'normal':'expressa'}</h3><p>${esc(c.name)} · ${esc(c.email)}<br>${esc(c.street)}, ${esc(c.number)} ${esc(c.extra)}<br>${esc(c.city)} / ${esc(c.state)} · ${esc(c.cep)}</p>`
}
