(function () {
  "use strict";
  if (window.__sysneyAnalytics || navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" || window.doNotTrack === "1") return;
  window.__sysneyAnalytics = true;
  const endpoint = "/api/analytics";
  const sites = new Set(["/", "/criacao-de-sites", "/remodelacao-de-sites", "/contato", "/links", "/tour-sisblink", "/sisblink-em-acao", "/compras-reposicao-multimarcas", "/integracoes-erp", "/plataforma-vendas-b2b", "/sistema-forca-de-vendas", "/sistema-pedidos-confeccao-moda", "/sistema-vendas-pequenas-marcas", "/vendas-para-franquias-e-multimarcas", "/suporte/confirmacao-whatsapp"]);
  const demos = new Set(["aurea", "blackwood", "vertice", "north", "brasa", "lumina", "pulso", "orbe", "russ"]);
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (Number(c) ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> Number(c)/4).toString(16));
  const clean = value => String(value || "").replace(/\s+/g, " ").trim().slice(0, 100);
  const safeToken = value => clean(value).replace(/[^\p{L}\p{N} _.-]/gu, "").slice(0, 80);
  function get(storage,key){try{return JSON.parse(window[storage].getItem(key)||"null");}catch{return null;}}
  function set(storage,key,value){try{window[storage].setItem(key,JSON.stringify(value));}catch{}}
  function canonical(raw){
    const path=raw.replace(/\/$/,"")||"/";
    if(sites.has(path))return path;
    const match=path.match(/^\/portfolio(?:-demos)?\/([a-z]+)(?:\/(?:en|es))?(?:\/index\.html)?$/);
    return match&&demos.has(match[1])?`/portfolio/${match[1]}`:null;
  }
  function origin(){
    const query=new URLSearchParams(location.search);let referrer="";
    try{const host=new URL(document.referrer).hostname;if(host!==location.hostname&&!/^(www\.)?sysney\.com$/i.test(host))referrer=host;}catch{}
    const source=safeToken(query.get("utm_source")||query.get("origem"))||(/google\./i.test(referrer)?"Google":/instagram/i.test(referrer)?"Instagram":/facebook|fb\.com/i.test(referrer)?"Facebook":/linkedin/i.test(referrer)?"LinkedIn":/whatsapp|wa\.me/i.test(referrer)?"WhatsApp":referrer?referrer:"Direto");
    return {source,medium:safeToken(query.get("utm_medium")),campaign:safeToken(query.get("utm_campaign")),referrer};
  }
  function visitor(){
    const previous=get("localStorage","sysney-analytics-visitor-v1"),now=Date.now();
    const current=previous?.id&&previous.expires>now?previous:{id:uuid(),expires:now+30*86400000};
    set("localStorage","sysney-analytics-visitor-v1",current);return current.id;
  }

  const optOutKey = "sysney-analytics-optout";
  function ignored() {
    try { return localStorage.getItem(optOutKey) === "1"; } catch { return false; }
  }
  let tracking;
  function syncPreference() {
    if (ignored()) {
      tracking?.abort();
      tracking = undefined;
      try {
        sessionStorage.removeItem("sysney-analytics-session-v1");
        sessionStorage.removeItem("sysney-analytics-pending-lead");
      } catch {}
    } else if (!tracking && document.visibilityState !== "hidden") {
      tracking = new AbortController();
      start(tracking.signal);
    }
  }
  addEventListener("storage", event => {
    if (event.key === optOutKey || event.key === null) syncPreference();
  });
  addEventListener("sysney:analytics-preference", syncPreference);
  addEventListener("pageshow", syncPreference);
  document.addEventListener("visibilitychange", syncPreference);
  syncPreference();

  function start(signal) {
    const visitorId=visitor();let session=get("sessionStorage","sysney-analytics-session-v1");
    function sessionInfo(){
      const now=Date.now();if(!session?.id||now-session.last>1800000||session.visitor!==visitorId)session={id:uuid(),visitor:visitorId,...origin(),last:now};
      session.last=now;set("sessionStorage","sysney-analytics-session-v1",session);return session;
    }
    function dimensions(){
      const ua=navigator.userAgent||"",mobile=/Mobi|iPhone|iPod/i.test(ua)||matchMedia("(max-width:600px) and (pointer:coarse)").matches;
      const tablet=!mobile&&(/iPad|Tablet/i.test(ua)||matchMedia("(max-width:1100px) and (pointer:coarse)").matches||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1));
      return {device:mobile?"mobile":tablet?"tablet":"desktop",browser:/SamsungBrowser/i.test(ua)?"Samsung Internet":/Edg/i.test(ua)?"Edge":/Chrome|CriOS/i.test(ua)?"Chrome":/Firefox|FxiOS/i.test(ua)?"Firefox":/Safari/i.test(ua)?"Safari":"Outros",
        os:/iPhone|iPad|iPod/i.test(ua)||tablet&&navigator.platform==="MacIntel"?"iOS":/Android/i.test(ua)?"Android":/Windows/i.test(ua)?"Windows":/Mac/i.test(ua)?"macOS":/Linux/i.test(ua)?"Linux":"Outros",
        viewport:`${Math.round(innerWidth)}x${Math.round(innerHeight)}`,screen:`${Math.round(screen.width)}x${Math.round(screen.height)}`,language:(document.documentElement.lang||"pt").slice(0,2)};
    }
    let page=null,lastTick=performance.now(),lastActivity=performance.now(),sending=false;
    const pending=[];
    function emit(type,values={}){if(!page)return;page.events.push({type,...values});if(page.events.length>=24)flush();}
    function enqueue(){
      if(!page||!page.events.length)return;
      while(page.events.length){pending.push({...page.context,id:uuid(),events:page.events.splice(0,24)});}
      if(pending.length>20)pending.splice(0,pending.length-20);
    }
    async function flush(){
      enqueue();if(sending||!pending.length)return;sending=true;
      try{while(pending.length && !signal.aborted && !ignored()){const current=pending[0];let response;
        try{response=await fetch(endpoint,{signal,method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify(current),keepalive:true,credentials:"same-origin"});}catch{break;}
        if(response.ok||[400,403,413].includes(response.status))pending.shift();else break;
      }}finally{sending=false;}
    }
    function beacon(){if(signal.aborted || ignored())return;enqueue();if(!navigator.sendBeacon){void flush();return;}for(const item of pending)navigator.sendBeacon(endpoint,new Blob([JSON.stringify(item)],{type:"text/plain;charset=UTF-8"}));}
    function sectionName(element){
      if(!element)return "Página";
      if(element.classList.contains("sl-hero"))return element.querySelector(".sl-stage")?.dataset.gallery==="true"?"Galeria de projetos":"Apresentação do cisne";
      return clean(element.getAttribute("data-analytics-section")||element.getAttribute("aria-label")||document.getElementById(element.getAttribute("aria-labelledby")||"")?.textContent||element.querySelector("h1,h2,h3")?.textContent||element.id||"Seção");
    }
    function sectionNow(){
      const modal=document.querySelector("dialog[open][data-analytics-modal]");
      if(modal)return "Detalhes do projeto";
      const nodes=document.querySelectorAll("main section, [data-analytics-section], main footer, footer.sl-final");let best=null,score=0;
      const center=innerHeight*.5;
      for(const el of nodes){const r=el.getBoundingClientRect(),visible=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));if(!visible)continue;const weight=visible*(r.top<=center&&r.bottom>=center?1.25:1);if(weight>score){best=el;score=weight;}}
      return sectionName(best);
    }
    function measureProjects(now){
      const visible=new Set();
      for(const element of document.querySelectorAll("[data-analytics-project]")){
        if(element.inert||element.closest("[inert]"))continue;
        if(typeof element.checkVisibility==="function"&&!element.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;
        const key=clean(element.getAttribute("data-analytics-project"));if(!key||page.projects.has(key))continue;
        const r=element.getBoundingClientRect();const area=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0))*Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));
        if(r.width*r.height>0&&area/(r.width*r.height)>.55){
          let exposed=0;
          for(const x of [.25,.5,.75])for(const y of [.25,.5,.75]){
            const top=document.elementFromPoint(r.left+r.width*x,r.top+r.height*y);
            if(top&&element.contains(top))exposed++;
          }
          if(exposed>=4)visible.add(key);
        }
      }
      for(const key of page.projectVisible.keys())if(!visible.has(key))page.projectVisible.delete(key);
      for(const key of visible){
        const since=page.projectVisible.get(key)||now;page.projectVisible.set(key,since);
        if(now-since>=1000){page.projects.add(key);emit("project_view",{key});}
      }
    }
    function tick(){
      const now=performance.now(),delta=Math.min(5000,Math.max(0,now-lastTick));lastTick=now;
      if(!page||document.visibilityState!=="visible"||!delta)return;
      const active=now-lastActivity<60000?delta:0,section=sectionNow();
      if(active&&Date.now()-session.last>30000){session.last=Date.now();set("sessionStorage","sysney-analytics-session-v1",session);}
      page.time+=delta;page.active+=active;
      const previous=page.sections.get(section)||{ms:0,activeMs:0};previous.ms+=delta;previous.activeMs+=active;page.sections.set(section,previous);
      const modal=document.querySelector("dialog[open][data-analytics-modal]");
      const project=modal?.getAttribute("data-analytics-modal");
      if(project){const time=page.projectTimes.get(project)||{ms:0,activeMs:0};time.ms+=delta;time.activeMs+=active;page.projectTimes.set(project,time);}
      measureProjects(now);
      const total=document.documentElement.scrollHeight-innerHeight;const depth=total>0?Math.min(100,Math.round(scrollY/total*100)):100;
      const reached=Math.floor(depth/25)*25;if(reached>page.depth){page.depth=reached;emit("depth",{value:reached});}
      const lead=document.querySelector("[data-analytics-success]");const attempted=get("sessionStorage","sysney-analytics-pending-lead");
      if(lead&&attempted&&Date.now()-attempted<600000&&!page.lead){page.lead=true;set("sessionStorage","sysney-analytics-pending-lead",null);emit("lead",{key:"Contato confirmado"});}
      if(page.time>=10000)flushTime();
    }
    function flushTime(){
      if(!page)return;
      if(page.time>0)emit("time",{ms:Math.round(page.time),activeMs:Math.round(page.active)});
      for(const [key,value] of page.sections)emit("section",{key,ms:Math.round(value.ms),activeMs:Math.round(value.activeMs)});
      for(const [key,value] of page.projectTimes)emit("project_time",{key,ms:Math.round(value.ms),activeMs:Math.round(value.activeMs)});
      page.time=0;page.active=0;page.sections.clear();page.projectTimes.clear();void flush();
    }
    function navigate(){
      const path=canonical(location.pathname);if(page?.context.path===path&&page.realPath===location.pathname)return;
      if(page){tick();flushTime();enqueue();page=null;}
      lastTick=lastActivity=performance.now();if(!path)return;
      const s=sessionInfo();page={context:{visitor:visitorId,session:s.id,pageId:uuid(),path,source:s.source,medium:s.medium,campaign:s.campaign,referrer:s.referrer,...dimensions()},realPath:location.pathname,events:[],time:0,active:0,sections:new Map(),projectTimes:new Map(),projectVisible:new Map(),projects:new Set(),depth:-1,lead:false};
      emit("view");void flush();
    }
    function clickTarget(element){
      const href=element.getAttribute("href");if(!href)return "";
      if(href.startsWith("#"))return /^#[\w-]{1,80}$/.test(href)?href:"";
      try{const url=new URL(href,location.href);if(url.origin===location.origin)return canonical(url.pathname)||"";return /^https?:$/.test(url.protocol)?url.hostname:"";}catch{return "";}
    }
    document.addEventListener("click",event=>{
      if(!page||!event.isTrusted)return;
      if(!(event.target instanceof Element)||event.target.closest("[data-analytics-ignore],input,textarea,select,[contenteditable]"))return;
      const element=event.target.closest("a,button,summary,[role=button],[data-analytics-action]");
      if(!element){
        const area=event.target.closest("main section,main footer,[data-analytics-section]");
        if(area)emit("click",{key:"Área de conteúdo",section:sectionName(area)});
        return;
      }
      const key=clean(element.getAttribute("data-analytics-action")||element.getAttribute("aria-label")||element.getAttribute("title")||element.textContent||element.tagName);
      const target=clickTarget(element),section=element.closest("main section,main footer,[data-analytics-section]")?sectionName(element.closest("main section,main footer,[data-analytics-section]")):sectionNow();emit("click",{key,section,target});
      const project=element.closest("[data-analytics-project]");if(project){const name=clean(project.getAttribute("data-analytics-project"));if(name)emit("project_open",{key:name,section});}
      if(target==="/contato"||target==="wa.me"||target==="api.whatsapp.com"||target==="web.whatsapp.com")emit("contact",{key:target,section});
    },{capture:true,signal});
    document.addEventListener("submit",event=>{
      if(!page||!event.isTrusted)return;emit("submit",{key:"Formulário",section:sectionNow()});
      if(page.context.path==="/contato")set("sessionStorage","sysney-analytics-pending-lead",Date.now());
    },{capture:true,signal});
    for(const name of ["pointerdown","pointermove","keydown","touchstart","scroll"])addEventListener(name,()=>{lastActivity=performance.now();},{passive:true,signal});
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){flushTime();beacon();}else{lastTick=performance.now();navigate();}},{signal});
    addEventListener("pagehide",()=>{tick();flushTime();beacon();},{signal});
    addEventListener("pageshow",()=>{lastTick=performance.now();navigate();},{signal});
    addEventListener("popstate",navigate,{signal});addEventListener("sysney:navigation",navigate,{signal});
    const clock = setInterval(()=>{navigate();tick();},1000);
    const sender = setInterval(()=>void flush(),12000);
    signal.addEventListener("abort", () => {
      clearInterval(clock);
      clearInterval(sender);
      pending.length = 0;
      page = null;
    }, {once:true});
    navigate();
  }
})();
