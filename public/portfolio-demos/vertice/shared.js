import {simulate} from './demo.js'
export const $=q=>document.querySelector(q)
export const money=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0})
export const value=l=>money(l.price)+(l.deal==='Alugar'?' / mês':'')
export const types=['Casa','Apartamento','Cobertura','Loft','Duplex','Studio']
export function esc(s){
 return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
}
export function options(items,empty){
 return (empty?'<option value="">'+esc(empty)+'</option>':'')+items.map(v=>'<option>'+esc(v)+'</option>').join('')
}
export async function api(route,data,token){
 let response
 try{response=await simulate(route,data?{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)}:{})}
 catch{throw Error('Falha na conexão. Verifique a rede e tente novamente.')}
 const result=await response.json()
 if(!response.ok)throw Object.assign(Error(result.error),{status:response.status})
 return result
}
export function btn(parent,label,fn,cls='outline'){
 const b=document.createElement('button')
 b.type='button';b.className=cls;b.innerHTML=label;b.onclick=fn
 parent.append(b);return b
}
export function show(title,html='',wide=false){
 const dialog=$('dialog')
 dialog.classList.toggle('wide',wide)
 $('#body').innerHTML='<h2 id="title">'+esc(title)+'</h2>'+html
 $('#error').textContent=''
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
 $('#close').focus()
}
export function problem(e){
 $('#error').textContent=e.message
 $('#error').scrollIntoView({block:'nearest'})
}
$('#close').onclick=()=>$('dialog').close()
$('dialog').onclick=e=>{
 const r=e.target.getBoundingClientRect()
 if(e.target===$('dialog')&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))e.target.close()
}
