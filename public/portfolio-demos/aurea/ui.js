// The select keeps the form value. Only the custom combobox handles user input.
let serial = 0
let current = null
const controls = new WeakMap()
const normalized = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()

function enhance(select) {
  if (controls.has(select)) return
  const label = select.closest('label')
  const name = select.getAttribute('aria-label') || label?.firstChild.textContent.trim() || 'Selecionar'
  const trigger = document.createElement('button')
  const value = document.createElement('b')
  const menu = document.createElement('div')
  const id = 'choices-' + ++serial
  trigger.type = 'button'
  trigger.className = 'picker'
  trigger.setAttribute('role','combobox')
  trigger.setAttribute('aria-label',name)
  trigger.setAttribute('aria-expanded','false')
  trigger.setAttribute('aria-haspopup','listbox')
  trigger.setAttribute('aria-controls',id)
  trigger.append(value)
  menu.id = id
  menu.className = 'choices'
  menu.setAttribute('role','listbox')
  menu.setAttribute('aria-label',name)
  menu.setAttribute('popover','manual')
  menu.hidden = true
  select.before(trigger)
  select.hidden = true
  // Keep the list outside labels and transformed sections, inside the active modal.
  const host = select.closest('dialog') || document.body
  let cursor = 0, prefix = '', lastKey = 0
  const sync = () => {
    const text = select.selectedOptions[0]?.textContent || 'Selecionar'
    if (value.textContent !== text) value.textContent = text
    trigger.disabled = select.disabled || !select.length
  }
  controls.set(select,sync)
  select.addEventListener('change',sync)
  sync()

  function close() {
    if (current?.trigger !== trigger) return
    current = null
    trigger.setAttribute('aria-expanded','false')
    trigger.removeAttribute('aria-activedescendant')
    menu.hidePopover?.()
    menu.hidden = true
    menu.remove()
    prefix = ''
  }

  function position() {
    const anchor = trigger.closest('#search label') || trigger
    const r = anchor.getBoundingClientRect()
    const search = anchor.closest('#search')
    if (search && search.getBoundingClientRect().height < 125) {
      const bar = search.getBoundingClientRect()
      r.y = bar.y
      r.height = bar.height
    }
    const edge = 12, gap = anchor === trigger ? 8 : 13
    const height = document.documentElement.clientHeight
    const width = Math.min(innerWidth - edge*2, Math.max(r.width, 214))
    const below = height - r.bottom - gap - edge
    const above = r.top - gap - edge
    const up = below < Math.min(316,menu.scrollHeight+2) && above > below
    Object.assign(menu.style,{
      width:width+'px',maxHeight:Math.min(316,Math.max(76,up?above:below))+'px',
      left:Math.max(edge,Math.min(r.left,innerWidth-edge-width))+'px',
      top:up?'auto':r.bottom+gap+'px',bottom:up?height-r.top+gap+'px':'auto'
    })
  }

  function highlight(i) {
    cursor = Math.max(0,Math.min(i,select.length-1))
    const item = menu.children[cursor]
    menu.querySelector('.pointed')?.classList.remove('pointed')
    item.classList.add('pointed')
    trigger.setAttribute('aria-activedescendant',item.id)
    if (item.offsetTop < menu.scrollTop) menu.scrollTop = item.offsetTop
    if (item.offsetTop+item.offsetHeight > menu.scrollTop+menu.clientHeight)
      menu.scrollTop = item.offsetTop+item.offsetHeight-menu.clientHeight
  }

  function commit(i) {
    close()
    trigger.focus({preventScroll:true})
    if (select.selectedIndex === i) return
    select.selectedIndex = i
    select.dispatchEvent(new Event('input',{bubbles:true}))
    select.dispatchEvent(new Event('change',{bubbles:true}))
  }

  function open() {
    current?.close()
    if (!select.length) return
    current = {trigger,menu,close,position}
    trigger.focus({preventScroll:true})
    trigger.setAttribute('aria-expanded','true')
    menu.replaceChildren()
    for (const option of select.options) {
      const item = document.createElement('div')
      item.id = id+'-'+option.index
      item.setAttribute('role','option')
      item.setAttribute('aria-selected',option.selected)
      item.textContent = option.textContent
      item.onclick = () => commit(option.index)
      menu.append(item)
    }
    host.append(menu)
    menu.hidden = false
    menu.showPopover?.()
    position()
    highlight(select.selectedIndex)
  }

  menu.onmousedown = e => e.preventDefault()
  trigger.onclick = () => current?.trigger===trigger ? close() : open()
  trigger.onkeydown = e => {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    const expanded = current?.trigger===trigger
    if (e.key==='Tab') { close(); return }
    const keys = ['ArrowDown','ArrowUp','Home','End','Enter',' ']
    if (!keys.includes(e.key) && e.key.length!==1) return
    e.preventDefault()
    if (!expanded) open()
    if (e.key==='Enter'||e.key===' ') {
      if (expanded) commit(cursor)
    } else if (e.key==='Home') highlight(0)
    else if (e.key==='End') highlight(select.length-1)
    else if (e.key==='ArrowDown'||e.key==='ArrowUp') {
      if (expanded) highlight(cursor+(e.key==='ArrowDown'?1:-1))
    } else {
      const now = Date.now()
      prefix = (now-lastKey<700 ? prefix : '') + normalized(e.key)
      lastKey = now
      const option = [...select.options].find(o=>normalized(o.text).startsWith(prefix))
      if (option) highlight(option.index)
    }
  }
}

export function refreshFields() {
  document.querySelectorAll('select').forEach(s=>{enhance(s);controls.get(s)()})
}
refreshFields()
new MutationObserver(records=>{
  if (current && !current.trigger.isConnected) current.close()
  for (const record of records) {
    if (record.target instanceof HTMLSelectElement) controls.get(record.target)?.()
    for (const node of record.addedNodes) {
      if (node.nodeType!==1) continue
      if (node.matches('select')) enhance(node)
      node.querySelectorAll('select').forEach(enhance)
    }
  }
}).observe(document.body,{subtree:true,childList:true})

document.addEventListener('pointerdown',e=>{
  if (current && !current.menu.contains(e.target) && !current.trigger.contains(e.target)) current.close()
},true)
document.addEventListener('keydown',e=>{
  if (e.key==='Escape' && current) {
    e.preventDefault()
    e.stopPropagation()
    current.close()
  }
},true)
document.addEventListener('close',()=>current?.close(),true)
document.addEventListener('scroll',e=>{
  if (current && e.target!==current.menu) current.close()
},true)
window.addEventListener('resize',()=>current?.position())
document.addEventListener('reset',e=>{
  e.target.querySelectorAll('[aria-invalid]').forEach(clearError)
  setTimeout(refreshFields,0)
})

// Preserve HTML validation rules without native tooltip bubbles.
const errors = new WeakMap()
function clearError(field) {
  if (!errors.has(field)) return
  errors.get(field).remove()
  errors.delete(field)
  field.removeAttribute('aria-invalid')
  field.removeAttribute('aria-describedby')
}
function message(field) {
  const v=field.validity
  if (v.badInput) return 'Digite um número válido.'
  if (v.valueMissing) return 'Preencha este campo.'
  if (v.tooShort) return 'Use pelo menos '+field.minLength+' caracteres.'
  if (v.rangeUnderflow) return 'O valor mínimo é '+field.min+'.'
  if (v.rangeOverflow) return 'O valor máximo é '+field.max+'.'
  if (v.stepMismatch) return 'Use um número inteiro.'
  return 'Confira o valor informado.'
}
function mark(field,text) {
  clearError(field)
  const hint=document.createElement('span')
  hint.className='field-error'
  hint.id='hint-'+ ++serial
  hint.textContent=text
  field.setAttribute('aria-invalid','true')
  field.setAttribute('aria-describedby',hint.id)
  field.after(hint)
  errors.set(field,hint)
}
document.addEventListener('invalid',e=>{
  e.preventDefault()
  const field=e.target
  mark(field,message(field))
  if(field.form?.querySelector(':invalid')===field) field.focus()
},true)
document.addEventListener('input',e=>clearError(e.target))
document.addEventListener('submit',e=>{
  const phone=e.target.querySelector('input[type=tel]')
  if(phone&&!/^\d{10,11}$/.test(phone.value.replace(/\D/g,''))){
    e.preventDefault()
    e.stopPropagation()
    mark(phone,'Informe o DDD e o número com 8 ou 9 dígitos.')
    phone.focus()
  }
},true)

export function ask(title,description,action,keep) {
  current?.close()
  const modal=document.createElement('dialog')
  modal.className='decision'
  modal.setAttribute('aria-labelledby','decision-title')
  modal.setAttribute('aria-describedby','decision-detail')
  modal.innerHTML='<h2 id="decision-title"></h2><p id="decision-detail"></p><form method="dialog"><button autofocus value="stay"></button><button value="accept" class="accept"></button></form>'
  modal.querySelector('h2').textContent=title
  modal.querySelector('p').textContent=description
  modal.querySelector('button').textContent=keep
  modal.querySelector('.accept').textContent=action
  document.body.append(modal)
  return new Promise(resolve=>{
    modal.onclose=()=>{modal.remove();resolve(modal.returnValue==='accept')}
    modal.showModal()
  })
}
