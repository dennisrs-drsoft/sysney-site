const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const ease = 'cubic-bezier(.18,.78,.18,1)'
const story = document.querySelector('#story')
const hero = document.querySelector('#inicio')

function play(node, frames, duration, delay = 0) {
  if (reduced.matches) return
  node.animate(frames, {duration, delay, easing:ease, fill:'backwards', id:'aurea'})
}

function lettering(first, direction = 1) {
  const title = story.querySelector('h1')
  const line = document.createElement('span')
  line.textContent = title.firstChild.textContent
  title.firstChild.replaceWith(line)
  const duration = first ? 960 : 590
  ;[line,title.querySelector('em')].forEach((part,i)=>{
    play(part, [
      {clipPath:'inset(0 -15% 100% -15%)',transform:'translateY(.42em)'},
      {clipPath:'inset(-20% -15% -22% -15%)',transform:'translateY(0)'}
    ], duration, i * (first ? 150 : 75))
  })
  play(story.querySelector('p'), [
    {opacity:0, transform:'translateX('+direction*15+'px)'}, {opacity:1,transform:'none'}
  ], first ? 740 : 440, first ? 350 : 90)
}

export function presentSlide(images, index, html, direction) {
  images.forEach((image,i)=>{
    image.classList.toggle('current',i===index)
    image.getAnimations().filter(a=>a.id==='aurea').forEach(a=>a.cancel())
  })
  story.innerHTML = html
  lettering(false, direction)
}

export function transitionContent(box) {
  box.getAnimations().forEach(a=>a.cancel())
  play(box, [{opacity:.4,transform:'translateY(9px)'},{opacity:1,transform:'none'}],260)
}

export function stagePage(changeSlide) {
  lettering(true)
  play(document.querySelector('#portrait'), [
    {transform:'scale(1.09)', opacity:.55},{transform:'scale(1)',opacity:1}
  ], 2100)
  play(hero.querySelector('.book'), [
    {opacity:0, transform:'translateY(12px)'},{opacity:1,transform:'none'}
  ], 620, 470)

  let start
  hero.addEventListener('touchstart',e=>{
    start = e.touches.length===1 ? e.touches[0] : null
  },{passive:true})
  hero.addEventListener('touchend',e=>{
    if (!start) return
    const end = e.changedTouches[0]
    const dx = end.clientX-start.clientX
    if(Math.abs(dx)>60 && Math.abs(dx)>2*Math.abs(end.clientY-start.clientY))changeSlide(dx<0?1:-1)
    start=null
  },{passive:true})

  bindScroll()
}

// Each effect is a function of the current viewport, including on reverse scroll.
// Measure stable frames and move only their children, never the observed box.
function bindScroll() {
  const frames = [...document.querySelectorAll('.block h2,.treatment,.split .photo,.team figure,.visit .map,.visit dl')]
  for (const heading of document.querySelectorAll('.block h2')) {
    const line = document.createElement('span')
    line.append(...heading.childNodes)
    heading.append(line)
  }
  const clamp = value => Math.min(1, Math.max(0,value))
  let pending = false
  function update() {
    pending = false
    if (reduced.matches) return
    const height = window.innerHeight
    const stagger = window.innerWidth > 700
    const rects = frames.map(frame=>frame.getBoundingClientRect())
    frames.forEach((frame,i)=>{
      const {top,bottom,height:size} = rects[i]
      if (top>height || bottom<0) return
      const order = stagger && frame.matches('.treatment,figure')
        ? [...frame.parentElement.children].indexOf(frame) : 0
      const start = height * (1 - order*.054)
      const enter = clamp((start-top)/(height*.43))
      const exit = clamp(bottom/(height*.22))
      const visible = Math.min(enter,exit)
      const travel = clamp((height-top)/(height+size))
      frame.style.setProperty('--reveal',visible.toFixed(4))
      frame.style.setProperty('--drift',(travel-.5).toFixed(4))
    })
    hero.style.setProperty('--departure',clamp(-hero.getBoundingClientRect().top/height).toFixed(4))
  }
  function requestUpdate(){
    if (!pending && !reduced.matches) {
      pending = true
      requestAnimationFrame(update)
    }
  }
  window.addEventListener('scroll',requestUpdate,{passive:true})
  window.addEventListener('resize',requestUpdate)
  new ResizeObserver(requestUpdate).observe(document.body)
  reduced.addEventListener('change',()=>{
    if(reduced.matches)document.getAnimations().filter(a=>a.id==='aurea').forEach(a=>a.cancel())
    else requestUpdate()
  })
  update()
}
