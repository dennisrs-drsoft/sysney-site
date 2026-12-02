"use client";

import Image from "next/image";
import { flushSync } from "react-dom";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "./sites-lab.css";

const projects = [
  { name: "Meih Carvalho", action: "Explore os retratos", kind: "Fotografia & expressão", src: "/cases/sysney/meih-carvalho.png", width: 1400, height: 780, href: "https://meihcarvalho.com.br/", description: "Quando o trabalho é imagem, o site dá espaço para olhar. Um portfólio que deixa a fotografia conduzir a experiência.", color: "photo" },
  { name: "Agora Tem Play", action: "Encontre sua partida", kind: "Esporte & conexão", src: "/cases/sysney/agora-tem-play.png", width: 1905, height: 938, href: "https://agoratemplay.com.br/", description: "Um universo de esporte, arenas e pessoas. Uma plataforma com linguagem própria para aproximar quem quer jogar.", color: "play" },
  { name: "SYSNEY", action: "Conheça o SISBlink", kind: "Tecnologia & negócios", src: "/cases/sysney/depois-final-largura-total.png", width: 1905, height: 1072, href: "https://www.sysney.com/", description: "Conteúdo comercial, identidade e interação. Nossa própria transformação mostra o cuidado que levamos a cada projeto.", color: "tech" },
  { name: "Lacoste", kind: "SISBlink · B2B para empresas", action: "Conheça o B2B", src: "/cases/sysney/lacoste.webp", width: 1917, height: 940, href: "", color: "play", description: "No ambiente B2B da Lacoste, a coleção abre a experiência comercial. A equipe acessa pedidos, clientes e shopping pelo mesmo menu, enquanto a campanha da marca ocupa o centro da tela." },
  { name: "Levi’s", kind: "SISBlink · B2B para empresas", action: "Explore a coleção", src: "/cases/sysney/levis.webp", width: 1917, height: 939, href: "", color: "photo", description: "A campanha Fall/Winter apresenta a coleção no ambiente da Levi’s. O SISBlink reúne atendimento, pedidos e consulta de clientes em uma área de trabalho com a identidade da marca." },
  { name: "Pronta entrega", kind: "SISBlink · Atacado", action: "Conheça a pronta entrega", src: "/cases/sysney/pronta-entrega.webp", width: 1916, height: 940, href: "", color: "tech", description: "Na demonstração de pronta entrega da SYSNEY, o comprador parte da coleção para consultar as peças disponíveis e montar seu pedido de atacado. O menu reúne shopping, pedidos e atendimento." },
];
const brands = ["Levi’s", "Lacoste", "Vörr", "Twenty Four Seven", "Skyler", "Aeropostale", "Náutica", "Red Feather", "TXC"];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const contact = "/contato?interesse=criacao-de-sites&origem=laboratorio-sites-ia";

function Arrow({ down = false }: { down?: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={down ? "sl-arrow sl-arrow-down" : "sl-arrow"}><path d="M5 19 19 5M5 5h14v14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function BrowserBar({ title }: { title: string }) {
  return <div className="sl-window-top"><span className="sl-window-lights" aria-hidden="true"><i /><i /><i /></span><span>{title}</span><Arrow /></div>;
}

const wingProjects = [...projects.filter(project => project.name !== "SYSNEY"), projects[2]];

function wingPose(index: number) {
  const spread = index * 2 / (projects.length - 1);
  return { x: .635 + spread * .016, y: .295 + spread * .115, angle: 33 - spread * 9 };
}

export default function SitesLab() {
  const source = useRef<HTMLElement | null>(null);
  const [selected, setSelected] = useState(projects[0]);
  const dialog = useRef<HTMLDialogElement>(null);
  const animation = useRef<Animation | null>(null);
  const moveDialog = (closing: boolean) => {
    const panel = dialog.current;
    if (!panel?.open) return;
    animation.current?.cancel();
    const from = source.current?.getBoundingClientRect();
    const image = panel.querySelector("img")?.getBoundingClientRect();
    if (!from?.width || !image?.width || root.current?.dataset.motion === "off") {
      if (closing) panel.close();
      return;
    }
    const box = panel.getBoundingClientRect();
    const sx = from.width / image.width, sy = from.height / image.height;
    const x = from.left - box.left - (image.left - box.left) * sx;
    const y = from.top - box.top - (image.top - box.top) * sy;
    const small = { transform: `translate(${x}px,${y}px) scale(${sx},${sy})`, opacity: .4 };
    const full = { transform: "none", opacity: 1 };
    const motion = panel.animate(closing ? [full, small] : [small, full], { duration: closing ? 280 : 480, easing: "cubic-bezier(.22,.72,.22,1)" });
    animation.current = motion;
    motion.onfinish = () => { if (closing) panel.close(); animation.current = null; };
  };
  const explain = (project: typeof projects[number], trigger: HTMLElement) => {
    source.current = trigger.querySelector("img") || trigger.closest("article")?.querySelector("img") || trigger;
    flushSync(() => setSelected(project));
    dialog.current?.showModal();
    moveDialog(false);
  };
  const root = useRef<HTMLElement>(null);
  const hero = useRef<HTMLElement>(null);
  const [comparison, setComparison] = useState(100);

  useEffect(() => {
    const sections = root.current?.querySelectorAll("section:not(.sl-hero), .sl-final");
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        (entry.target as HTMLElement).dataset.visible = String(entry.isIntersecting);
      }
    });
    sections?.forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const host = root.current, track = hero.current;
    if (!host || !track) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const globalHost = host.closest(".sysney-experience");
    const stage = host.querySelector<HTMLElement>(".sl-stage")!;
    const title = host.querySelector<HTMLElement>(".sl-hero-copy")!;
    const galleryLabel = host.querySelector<HTMLElement>(".sl-gallery-label")!;
    const swan = host.querySelector<HTMLElement>(".sl-wing-swan")!;
    const windows = [...host.querySelectorAll<HTMLElement>(".sl-floating-project")];
    const beats = Array.from(host.querySelectorAll<HTMLElement>(
      ".sl-clients h2, .sl-section-heading p, .sl-client-case, .sl-brand-list span, .sl-manifesto h2 span, .sl-manifesto h2 em, .sl-manifesto p, .sl-process-intro h2, .sl-process-intro p, .sl-process-steps li, .sl-comparison h2, .sl-offer h2, .sl-offer-paths a, .sl-delivery, .sl-faq h2, .sl-faq details, .sl-final h2, .sl-final .sl-wrap > p, .sl-final .sl-button"
    ));
    const steps = beats.filter(node => node.matches(".sl-process-steps li"));
    const offers = beats.filter(node => node.matches(".sl-offer-paths a"));
    const finale = host.querySelector<HTMLElement>(".sl-final")!;
    const closingWing = finale.querySelector<HTMLElement>(".sl-closing-wing")!;
    let finaleTop = 0;
    let layout: { node: HTMLElement; top: number; size: number; previous: string }[] = [];
    let activeStep: HTMLElement | undefined;
    let activeQuestion: HTMLElement | undefined;
    // Layout offsets exclude the visual movement applied to the text and cards.
    function measureBeats() {
      finaleTop = finale.getBoundingClientRect().top + scrollY;
      layout = beats.map(node => {
        let top = 0;
        for (let el: HTMLElement | null = node; el; el = el.offsetParent as HTMLElement | null) top += el.offsetTop;
        node.classList.add("sl-scroll-beat");
        return { node, top, size: node.offsetHeight, previous: "" };
      });
    }
    function paintBeats() {
      const viewport = document.documentElement.clientHeight;
      const line = scrollY + viewport * .46;
      const finish = clamp((scrollY + viewport - finaleTop) / Math.max(1, Math.min(viewport, document.documentElement.scrollHeight - finaleTop)));
      finale.style.setProperty("--flight", finish.toFixed(3));
      let nearest: HTMLElement | undefined;
      let distance = Infinity;
      let question: HTMLElement | undefined;
      let questionDistance = Infinity;
      for (const beat of layout) {
        const { node, top, size } = beat;
        const center = top + size / 2;
        if (steps.includes(node) && Math.abs(center - line) < distance) {
          nearest = node;
          distance = Math.abs(center - line);
        }
        if (node.tagName === "DETAILS" && Math.abs(center - line) < questionDistance) {
          question = node;
          questionDistance = Math.abs(center - line);
        }
        const offer = offers.indexOf(node);
        const panel = offer >= 0 || steps.includes(node);
        const delay = offer >= 0 && width >= 760 ? offer * viewport * .075 : 0;
        const entry = smooth((scrollY + viewport - top - delay) / (panel ? viewport * .52 : Math.min(viewport * .26, 190)));
        const exit = smooth((top + size - scrollY) / Math.min(viewport * .2, 150));
        const exposure = Math.min(entry, exit).toFixed(3);
        const phase = entry < exit ? "in" : "out";
        if (beat.previous === exposure + phase) continue;
        beat.previous = exposure + phase;
        node.style.setProperty("--beat", exposure);
        node.style.setProperty("--beat-shift", ((1 - Number(exposure)) * (phase === "in" ? (panel ? 105 : 42) : -30)) + "px");
      }
      if (question !== activeQuestion) {
        activeQuestion?.removeAttribute("data-reading");
        question?.setAttribute("data-reading", "");
        activeQuestion = question;
      }
      if (nearest !== activeStep) {
        activeStep?.removeAttribute("data-lit");
        nearest?.setAttribute("data-lit", "");
        activeStep = nearest;
      }
    }
    let width = 0, height = 0, start = 0, length = 1, target = 0, current = 0, lastTime = 0, frame = 0, dirty = true, reduced = false;
    let mobileFanTop = 0, mobileFanWidth = 0;
    let galleryRowTop = 0, endWidth = 0, rowStep = 0;
    const readMode = () => {
      reduced = preference.matches || Boolean(globalHost?.classList.contains("motion-paused"));
      host.dataset.motion = reduced ? "off" : "on";
      if (reduced) title.inert = false;
      const anchor = host.querySelector<HTMLElement>("#sl-projects")!;
      const marker = host.querySelector<HTMLElement>(reduced ? ".sl-gallery-anchor" : ".sl-track-anchor")!;
      if (anchor !== marker) { anchor.removeAttribute("id"); marker.id = "sl-projects"; }
      resize();
    };
    const resize = () => {
      const nextWidth = document.documentElement.clientWidth;
      // Toolbar-only height changes must not reframe the touch choreography.
      if (!height || nextWidth !== width || matchMedia("(hover:hover) and (pointer:fine)").matches) {
        width = nextWidth;
        height = Math.max(620, innerHeight);
        host.style.setProperty("--sl-height", `${height}px`);
      }
      start = track.getBoundingClientRect().top + scrollY;
      length = Math.max(1, track.offsetHeight - height);
      const mobile = width < 760;
      galleryRowTop = galleryLabel.offsetTop + galleryLabel.offsetHeight + (mobile ? 8 : 14);
      const proof = host.querySelector<HTMLElement>(".sl-first-proof")!;
      const action = title.querySelector<HTMLElement>(".sl-button")!;
      const actionBounds = action.getBoundingClientRect();
      mobileFanTop = title.offsetTop + actionBounds.top - title.getBoundingClientRect().top - 2;
      const sideSpace = width * .94 - actionBounds.right - 12;
      const verticalSpace = proof.offsetTop - mobileFanTop - 18;
      // The rotated windows and the swan share a footprint wider than one window.
      mobileFanWidth = Math.min(width * .37, sideSpace / 1.38, verticalSpace / 1.45);
      if (mobileFanWidth < width * .23) {
        mobileFanTop = title.offsetTop + title.offsetHeight + 3;
        mobileFanWidth = Math.max(28, Math.min(width * .37, (proof.offsetTop - mobileFanTop - 18) / 1.45));
      }
      rowStep = (proof.offsetTop - (mobile ? 20 : 10) - galleryRowTop) / (mobile ? 3 : 2);
      const bar = windows[0].querySelector<HTMLElement>(".sl-window-top")!.offsetHeight;
      endWidth = Math.max(1, Math.min(width * .89 / (mobile ? 2 : 3) - 10, (rowStep - bar - 10) * 16 / 9));
      const windowWidth = mobile ? mobileFanWidth : width * .255;
      const swanWidth = mobile ? windowWidth * 1.16 : Math.min(width * .28, height * .515);
      closingWing.style.setProperty("--closing-card-width", `${windowWidth}px`);
      closingWing.style.setProperty("--closing-bird-width", `${swanWidth}px`);
      closingWing.style.setProperty("--closing-bar-height", `${bar}px`);
      closingWing.style.setProperty("--closing-card-offset", `${(windowWidth * 9 / 16 + (mobile ? 22 : 86)) * .22}px`);
      measureBeats();
      dirty = true;
      wake();
    };
    const draw = (time: number) => {
      frame = 0;
      const dt = lastTime ? Math.min((time - lastTime) / 1000, .1) : 1 / 60;
      lastTime = time;
      if (dirty) { target = clamp((scrollY - start) / length); dirty = false; if (!reduced) paintBeats(); }
      current = reduced ? target : current + (target - current) * -Math.expm1(-dt / .16);
      if (Math.abs(target - current) < .0001) current = target;
      if (!reduced) {
        const mobile = width < 760;
        const spread = smooth(current);
        const galleryStart = .25;
        stage.style.setProperty("--gallery-light", String(smooth((current - .16) / .17)));
        stage.dataset.gallery = String(current >= galleryStart);
        const exit = Math.max(0, scrollY - start - length);
        stage.style.visibility = scrollY > start + track.offsetHeight ? "hidden" : "visible";
        stage.style.transform = exit ? `translate3d(0,${-exit}px,0)` : "none";
        const showGallery = current >= galleryStart;
        title.style.opacity = showGallery ? "0" : "1";
        title.inert = showGallery;
        galleryLabel.inert = !showGallery;
        galleryLabel.style.opacity = showGallery ? "1" : "0";
        galleryLabel.style.translate = showGallery ? `0 ${8 * (1 - smooth((current - galleryStart) / .09))}px` : "";
        const beginWidth = mobile ? mobileFanWidth : width * .255;
        const birdWidth = mobile ? beginWidth * 1.16 : Math.min(width * .28, height * .515);
        const birdRight = width * (mobile ? .94 : .987);
        const birdLeft = birdRight - birdWidth;
        const cardHeight = beginWidth * 9 / 16 + (mobile ? 22 : 86);
        const startY = mobile
          ? mobileFanTop + beginWidth * .60 - birdWidth * .295 + cardHeight * .22
          : height * .36;
        const logoTop = height * .065;
        const logoWidth = Math.min(birdWidth, (galleryRowTop - logoTop - 24) * 475 / 575);
        const visibleWidth = birdWidth + (logoWidth - birdWidth) * spread;
        const initialTop = startY - birdWidth * .53;
        swan.style.width = visibleWidth + "px";
        swan.style.transform = `translate3d(${birdRight - visibleWidth}px,${initialTop + (logoTop - initialTop) * spread}px,0)`;
        const columns = mobile ? 2 : 3;
        windows.forEach((node, index) => {
          const i = index * 2 / (windows.length - 1);
          const t = smooth((current - i * .075) / .85);
          const arc = 4 * t * (1 - t);
          const cardWidth = beginWidth + (endWidth - beginWidth) * t;
          // The right edge of the closed fan meets the wing inside the logo.
          const pose = wingPose(index);
          const x0 = birdLeft + birdWidth * pose.x - beginWidth * .95;
          const y0 = startY + birdWidth * pose.y - cardHeight * .22;
          const x1 = width * .055 + (index % columns) * (width * .89 - endWidth) / (columns - 1);
          const y1 = galleryRowTop + Math.floor(index / columns) * rowStep;
          // Separate the tips vertically before the cards travel across the stage.
          const x = x0 + (x1 - x0) * t * t;
          const arcHeight = birdWidth * (-.24 + i * .08);
          const y = y0 + (y1 - y0) * t - arc * arcHeight;
          const angle = pose.angle * (1 - t) + arc * (16 - i * 13);
          node.style.width = cardWidth + "px";
          node.style.transform = `translate3d(${x}px,${y}px,0) perspective(900px) rotateY(${arc * (13 - i * 8)}deg) rotate(${angle}deg)`;
        });
      }
      if (current !== target) frame = requestAnimationFrame(draw);
    };
    function wake() { if (!frame) { lastTime = 0; frame = requestAnimationFrame(draw); } }
    const scroll = () => { dirty = true; wake(); };
    const modeObserver = new MutationObserver(readMode);
    if (globalHost) modeObserver.observe(globalHost, { attributes: true, attributeFilter: ["class"] });
    const observer = new ResizeObserver(resize);
    observer.observe(track);
    observer.observe(host);
    readMode();
    preference.addEventListener("change", readMode);
    addEventListener("resize", resize);
    addEventListener("scroll", scroll, { passive: true });
    return () => { cancelAnimationFrame(frame); observer.disconnect(); modeObserver.disconnect(); preference.removeEventListener("change", readMode); removeEventListener("resize", resize); removeEventListener("scroll", scroll); };
  }, []);

  return <main ref={root} className="sites-lab" data-motion="off">
    <a className="sl-skip" href="#sl-content">Pular apresentação</a>
    <header className="sl-nav">
      <Link href="/" aria-label="SYSNEY, página inicial"><Image src="/sysney-logo.svg" alt="SYSNEY" width={104} height={102} priority /></Link>
      <nav aria-label="Navegação do laboratório"><a href="#sl-projects">Projetos</a><a href="#sl-method">Como criamos</a></nav>
      <Link className="sl-nav-cta" href={contact}>Vamos criar <Arrow /></Link>
    </header>

    <section ref={hero} className="sl-hero" aria-label="Sites com IA e identidade própria">
      <span className="sl-track-anchor" aria-hidden="true" />
      <div className="sl-stage">
        <div className="sl-gallery-texture" aria-hidden="true" />
        <div className="sl-hero-copy">
          <h1>Sua empresa<br />já tem valor.<br /><em>Faça isso<br /> aparecer.</em></h1>
          <p>Sites com IA, direção criativa e experiência em tecnologia. Para apresentar sua empresa à altura do que ela entrega.</p>
          <Link className="sl-button" href={contact}>Quero criar meu site <Arrow /></Link>
          <a className="sl-text-link" href="#sl-projects">Conheça nossos projetos <Arrow down /></a>
        </div>
        <div className="sl-gallery-label"><h2>O que seu site<br /><em>convida a fazer?</em></h2><p>Escolha uma tela para conhecer o projeto.</p></div>
        <Image className="sl-wing-swan" src="/sysney-cisne.svg" alt="" width={475} height={575} priority />
        <span id="sl-projects" className="sl-gallery-anchor" aria-hidden="true" />
        <div className="sl-floating-projects" aria-label="Projetos desenvolvidos pela SYSNEY">
          {wingProjects.map((project, i) => <button type="button" className={`sl-floating-project sl-floating-${i}`} key={project.name} style={{zIndex: 3 + i}} onClick={event => explain(project, event.currentTarget)} aria-haspopup="dialog" aria-label={`Sobre o projeto ${project.name}`}>
            <BrowserBar title={project.name} />
            <Image src={project.src} alt={`Site ${project.name} desenvolvido pela SYSNEY`} width={project.width} height={project.height} priority sizes="(max-width: 759px) 76vw, 29vw" />
            <div className="sl-window-caption"><strong>{project.name}</strong><span>{project.action} ↗</span></div>
          </button>)}
        </div>
        <div className="sl-first-proof"><span>Clientes da SYSNEY</span><strong className="sl-levis">Levi’s</strong><strong className="sl-lacoste">LACOSTE</strong>{brands.slice(2).map(brand => <b className="sl-proof-brand" key={brand}>{brand}</b>)}</div>
        <p className="sl-scroll-note">Role. Veja a identidade ganhar espaço. <Arrow down /></p>
      </div>
    </section>

    <section id="sl-content" className="sl-clients sl-wrap">
      <div className="sl-section-heading"><h2>Grandes marcas.<br /><em>Relações de verdade.</em></h2><p>A SYSNEY desenvolve o SISBlink para quem vende moda no atacado. Veja como a identidade de dois dos nossos clientes aparece na plataforma.</p></div>
      <div className="sl-client-cases">{[projects[4], projects[3]].map(project => <button className="sl-client-case" key={project.name} type="button" onClick={event => explain(project,event.currentTarget)} aria-haspopup="dialog" aria-label={`Conhecer o ambiente SISBlink da ${project.name}`}>
        <BrowserBar title={project.name} />
        <Image src={project.src} alt="" width={project.width} height={project.height} sizes="(max-width:759px) 88vw, 44vw" />
      </button>)}</div>
      <p className="sl-client-label">Também são clientes da SYSNEY</p>
      <div className="sl-brand-list" aria-label="Outros clientes da SYSNEY">{brands.slice(2).map(brand => <span key={brand}>{brand}</span>)}</div>
    </section>

    <section className="sl-manifesto"><svg className="sl-current" viewBox="0 0 1200 600" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({length: 14}, (_, index) => <path key={index} d={`M -80 ${490 + index * 9} C 280 ${570 + index * 5}, 680 ${170 - index * 9}, 840 ${280 - index * 7} S 1100 ${410 - index * 12}, 1280 ${50 + index * 12}`} />)}
      </svg><div className="sl-wrap"><h2><span>Seu próximo cliente</span><br /><span>ainda não conhece</span><br /><em>o seu melhor.</em></h2><p>Seu site pode ser o primeiro encontro. Nós cuidamos para que ele mostre quem você é, o que faz e por que vale a pena conversar.</p><a href="#sl-projects" className="sl-circle-link" aria-label="Conhecer projetos"><Arrow down /></a></div><Image className="sl-swan" src="/sysney-cisne.svg" alt="" width={500} height={500} /></section>

    <section id="sl-method" className="sl-process sl-wrap">
      <div className="sl-process-intro"><h2>A IA acelera.<br /><em>A SYSNEY dá direção.</em></h2><p>Menos tempo em tarefas repetitivas. Mais atenção ao que faz seu site ser seu.</p></div>
      <ol className="sl-process-steps">{[
        ["Entender antes de criar.", "Sua empresa, seu público e o próximo passo que o visitante precisa dar. O projeto começa por essa conversa."],
        ["Criar com inteligência.", "A IA apoia a exploração visual, o conteúdo e o desenvolvimento. A identidade e o objetivo do projeto orientam as escolhas."],
        ["Refinar com cuidado.", "Revisamos textos, navegação, imagens e a experiência no celular. Cada detalhe precisa funcionar no conjunto."],
        ["Validar para entregar.", "Conferimos funcionamento, carregamento e os caminhos de contato. Você acompanha a prévia antes da publicação."],
      ].map(([title, text], index) => <li key={title}><span className="sl-step-number" aria-hidden="true">0{index + 1}</span><h3>{title}</h3><p>{text}</p></li>)}</ol>
    </section>

    <section className="sl-comparison"><div className="sl-wrap"><div className="sl-section-heading"><h2>A mudança<br /><em>pode ser vista.</em></h2><p>O próprio site da SYSNEY passou por essa transformação: identidade, clareza e novos caminhos para conhecer nossas soluções.</p></div>
      <p className="sl-drag-help" id="sl-drag-help">Mova o ponteiro para comparar. No celular, arraste a divisória.</p>
      <div className="sl-compare-stage" onPointerMove={event => {
        if (event.pointerType !== "mouse" || event.buttons) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        setComparison(Math.round(100 * clamp((event.clientX - bounds.left) / bounds.width)));
      }}>
        <Image src="/cases/sysney/depois-home.png" alt="Página inicial remodelada da SYSNEY" width={1905} height={1080} sizes="90vw" />
        <Image className="sl-compare-before" style={{clipPath: `inset(0 ${100 - comparison}% 0 0)`}} src="/cases/sysney/antes-home.png" alt="Página inicial anterior da SYSNEY" width={1905} height={1080} sizes="90vw" />
        <span className="sl-tag-before" hidden={comparison < 5}>Antes</span><span className="sl-tag-after" hidden={comparison > 95}>Depois</span>
        <span aria-hidden="true" className="sl-divider" style={{left: comparison + "%"}}><b>‹ ›</b></span>
        <input type="range" min="0" max="100" value={comparison} aria-label="Comparar as versões do site" aria-describedby="sl-drag-help" aria-valuetext={comparison + "% da versão anterior"} onChange={event => setComparison(Number(event.currentTarget.value))} />
      </div><p className="sl-comparison-note">Comparativo visual real. As imagens não representam resultados de vendas medidos.</p>
    </div></section>

    <section className="sl-offer sl-wrap"><h2>O que sua empresa<br /><em>precisa agora?</em></h2><div className="sl-offer-paths">
      <Link href={contact}><h3>Criar meu site</h3><p>Um site institucional, portfólio ou página de divulgação com a sua identidade.</p><Arrow /></Link>
      <Link href="/contato?interesse=remodelacao-de-sites&origem=laboratorio-sites-ia"><h3>Remodelar meu site</h3><p>Reorganizar a mensagem, atualizar a apresentação e melhorar a navegação.</p><Arrow /></Link>
      <Link href={contact + "&projeto=especial"}><h3>Ir além do básico</h3><p>Uma experiência interativa ou funcionalidades próprias, com escopo sob medida.</p><Arrow /></Link>
    </div><div className="sl-delivery"><p>Seu site no ar<br /><strong>em até 3 dias úteis.</strong></p><div><p>A IA torna a produção mais ágil e permite um investimento mais acessível. A proposta define exatamente o que será entregue.</p><small>Prazo para projetos de escopo simples, após aprovação e recebimento dos materiais e acessos. Experiências exclusivas e integrações têm cronograma próprio.</small></div></div></section>

    <section id="perguntas" className="sl-faq sl-wrap"><header><h2>Antes de<br /><em>começar.</em></h2><svg className="sl-faq-waves" viewBox="0 0 320 110" aria-hidden="true">{Array.from({length: 9}, (_, i) => <path key={i} d={`M-10 ${85+i*2} C65 ${85+i*3} 88 ${5+i*2} 158 ${36+i*4} S250 ${100-i*2} 335 ${8+i*3}`} />)}</svg></header><div>{[
      ["Preciso ter os textos e as imagens?", "Podemos apoiar a organização e a produção do conteúdo. Você fornece as informações corretas sobre sua empresa e aprova o material. Fotos e identidade disponíveis ajudam a dar personalidade ao projeto."],
      ["Todo projeto fica pronto em três dias?", "Esse prazo se aplica a sites de escopo simples, após aprovação e recebimento dos materiais e acessos. Funcionalidades próprias, integrações e animações exclusivas são avaliadas na proposta."],
      ["O site será igual a um modelo pronto?", "O projeto considera sua identidade, seu público e seu conteúdo. A IA apoia a produção; as escolhas e a revisão são conduzidas pela SYSNEY."],
      ["Hospedagem, domínio e manutenção estão incluídos?", "A proposta informa o que está incluído, os serviços recorrentes e os custos de terceiros. Se você já tem domínio ou hospedagem, avaliamos como aproveitar a estrutura existente."],
      ["Posso ver antes de publicar?", "Sim. Apresentamos uma prévia para avaliação. O escopo e as rodadas de ajustes são combinados na proposta antes do início."],
    ].map(([question, answer], index) => <details key={question}><summary><small>{["Materiais", "Prazo", "Design", "Serviços", "Aprovação"][index]}</small>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></section>

    <footer id="proximo-projeto" className="sl-final"><div className="sl-wrap"><div className="sl-closing-wing" aria-hidden="true">
      <Image className="sl-closing-bird" src="/sysney-cisne.svg" alt="" width={475} height={575} />
      {wingProjects.map((project, index) => {
        const pose = wingPose(index);
        return <div className="sl-closing-feather" key={project.name} style={{
          right: `calc(var(--closing-bird-width, 60%) * ${1 - pose.x} - var(--closing-card-width, 52%) * .05)`,
          top: `calc(var(--closing-bird-width, 60%) * ${pose.y + .53} - var(--closing-card-offset, 0px))`,
          transform: `rotate(calc(${pose.angle}deg + ${14 - index * 6}deg * (1 - var(--wing-close, 1))))`,
          translate: `calc(${(index - 2.5) * 8}% * (1 - var(--wing-close, 1))) 0`,
        }}>
          <BrowserBar title={project.name} />
          <Image src={project.src} alt="" width={project.width} height={project.height} sizes="(max-width:759px) 42vw, 21vw" />
        </div>;
      })}
    </div><h2>O próximo projeto<br />pode ser <em>o seu.</em></h2><p>Conte o que sua empresa faz.<br />Vamos encontrar a melhor forma de mostrar.</p><Link className="sl-button" href={contact}>Vamos criar seu site <Arrow /></Link><div className="sl-footer-line"><Link href="/">SYSNEY Informática</Link><span>Experiência que dá forma ao próximo passo.</span><a href="#">Voltar ao início <Arrow /></a></div></div></footer>
    <div className="sl-lab-label">Laboratório SYSNEY · Prévia para avaliação</div>
    <dialog ref={dialog} className="sl-case-dialog" aria-labelledby="sl-case-name" onCancel={event => { event.preventDefault(); moveDialog(true); }} onClick={event => { if (event.target === event.currentTarget) moveDialog(true); }}>
      <div className="sl-case-content">
        <button type="button" className="sl-case-close" onClick={() => moveDialog(true)} autoFocus>Fechar ×</button>
        <Image src={selected.src} alt={`Tela de ${selected.name}`} width={selected.width} height={selected.height} sizes="(max-width:759px) 90vw, 760px" />
        <div><small>{selected.kind}</small><h2 id="sl-case-name">{selected.name}</h2><p>{selected.description}</p></div>
      </div>
    </dialog>
  </main>;
}
