const note=document.createElement('aside')
note.id='sysney-demo'
note.textContent='Demonstração fictícia · Use dados fictícios'
const portfolioLink=document.createElement('a')
portfolioLink.href='/criacao-de-sites#portfolio'
portfolioLink.textContent='Voltar ao portfólio'
note.append(' · ',portfolioLink)
document.body.append(note)
document.addEventListener('submit',e=>{if(e.target.method!=='dialog')e.preventDefault()},true)
document.addEventListener('click',e=>{
 const link=e.target.closest('a')
 if(!link||link.origin!==location.origin||!link.hash)return
 const dest=document.getElementById(link.hash.slice(1))
 if(dest){e.preventDefault();dest.scrollIntoView()}
},true)
function prepare(){
 for(const f of document.forms){
  f.autocomplete='off'
  const pwd=f.querySelector('[type=password]')
  if(pwd&&!pwd.readOnly){pwd.value='simulacao';pwd.readOnly=true;pwd.autocomplete='off';pwd.insertAdjacentHTML('afterend','<small>Senha fictícia preenchida para a demonstração.</small>')}
 }
}
new MutationObserver(prepare).observe(document.body,{childList:true,subtree:true})
prepare()
