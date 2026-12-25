"use client";

import Image from "next/image";
import { flushSync } from "react-dom";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { portfolioDemos } from "../../../lib/portfolio-demos";
import { mensalidades, projetos } from "../../criacao-de-sites/planos";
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

function PortfolioDemos() {
  return <section id="portfolio" className="sl-demo-portfolio">
    <div className="sl-wrap">
      <div className="sl-section-heading">
        <h2>Explore outras<br /><em>possibilidades.</em></h2>
        <p>Explore {portfolioDemos.length} experiências criadas pela SYSNEY para diferentes segmentos. Abra os sites para conhecer as demonstrações e propostas conceituais de design.</p>
      </div>
      <div className="sl-demo-grid">
        {portfolioDemos.map(demo => <a className="sl-demo-card" data-analytics-project={demo.slug} key={demo.slug} href={`/portfolio/${demo.slug}`} aria-label={`Abrir demonstração de ${demo.name} — ${demo.category}`}>
          <div className="sl-demo-window">
            <BrowserBar title={demo.name} />
            <Image src={"preview" in demo ? demo.preview : `/portfolio-previews/${demo.slug}.webp`} width={960} height={600} alt={`Página inicial da demonstração ${demo.name}`} sizes="(max-width: 599px) 88vw, (max-width: 1099px) 44vw, 23vw" loading="eager" fetchPriority="low" />
          </div>
          <div className="sl-demo-caption">
            <div><h3>{demo.name}</h3><p>{demo.category}</p></div>
            <Arrow />
          </div>
          <p className="sl-demo-detail">{demo.description}</p>
        </a>)}
      </div>
    </div>
  </section>;
}

type WingProject = (typeof projects)[number] & { demo?: boolean; demoSlug?: string };

const demonstrationProjects: WingProject[] = portfolioDemos.map(demo => ({
  name: demo.name,
  action: "Abrir demonstração",
  kind: demo.category,
  src: "preview" in demo ? demo.preview : `/portfolio-previews/${demo.slug}.webp`,
  width: 960,
  height: 600,
  href: `/portfolio/${demo.slug}`,
  description: `${demo.description} ${demo.slug === "fitforall" ? "Proposta independente, sem vendas ou pedidos reais." : "conceptual" in demo ? "Proposta não oficial, sem vínculo comercial declarado com o artista." : "Projeto fictício para demonstrar a experiência criada pela SYSNEY."}`,
  color: "tech",
  demo: true,
  demoSlug: demo.slug,
}));

const galleryProjects: WingProject[] = [
  ...demonstrationProjects,
  projects[0], // Meih Carvalho
  projects[3], // Lacoste
  projects[1], // Agora Tem Play
  projects[2], // SYSNEY
  projects[4], // Levi’s
  projects[5], // Pronta entrega
];
// The gallery order is independent of the stack: SYSNEY stays in the foreground of the wing.
const wingProjects: WingProject[] = [...galleryProjects.filter(project => project.name !== "SYSNEY"), projects[2]];
const wingPositions = galleryProjects.map(project => wingProjects.findIndex(item => item.name === project.name));

function wingPose(index: number) {
  const spread = index * 2 / (wingProjects.length - 1);
  return { x: .635 + spread * .016, y: .295 + spread * .115, angle: 33 - spread * 9 };
}

function flapWing(button: HTMLButtonElement, group: HTMLElement | null, featherSelector: string) {
  if (!group || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const feathers = Array.from(group.querySelectorAll<HTMLElement>(featherSelector));
  if (button.getAnimations().some(animation => animation.id === "sysney-flap")) return;

  const timing = { duration: 620, easing: "ease-in-out", composite: "add" } as const;
  button.animate([
    { transform: "translateY(0)" },
    { transform: "translateY(-4px)", offset: .28 },
    { transform: "translateY(2px)", offset: .60 },
    { transform: "translateY(0)" },
  ], { ...timing, id: "sysney-flap" });
  feathers.forEach((feather, index) => {
    const lift = 10.8 + (1 - index / Math.max(1, feathers.length - 1)) * 4;
    feather.animate([
      { transform: "rotate(0deg) scaleY(1)" },
      { transform: `rotate(${lift}deg) scaleY(.94)`, offset: .28 },
      { transform: "rotate(-7deg) scaleY(.98)", offset: .60 },
      { transform: "rotate(0deg) scaleY(1)" },
    ], { ...timing, delay: index / Math.max(1, feathers.length - 1) * 45, id: "sysney-flap" });
  });
}

const stories = [
  { title: "Quero apresentar meu trabalho.", description: "Como no portfólio da Meih Carvalho, o visitante conhece seu trabalho e encontra um caminho claro para entrar em contato.", image: projects[0], label: "Criar meu site", href: contact },
  { title: "Meu site precisa evoluir.", description: "Veja como a remodelação da SYSNEY organizou os serviços e abriu novos caminhos para conversar com a equipe.", image: projects[2], label: "Remodelar meu site", href: "/contato?interesse=remodelacao-de-sites&origem=laboratorio-sites-ia" },
  { title: "Quero que o visitante faça algo.", description: "No Agora Tem Play, a pessoa chega ao site e pode buscar onde jogar. Seu projeto também pode nascer de uma ação que o visitante precisa realizar.", image: projects[1], label: "Conversar sobre meu projeto", href: contact + "&projeto=especial" },
  { title: "Preciso vender minha coleção no atacado.", description: "Com o SISBlink, a equipe apresenta a coleção e o comprador consulta produtos e monta o pedido no mesmo ambiente.", image: projects[5], label: "Conhecer o SISBlink", href: "/plataforma-vendas-b2b" },
  { title: "Quero colocar meu site no ar logo.", description: "Sites de escopo simples podem ir ao ar em até três dias úteis após aprovação e recebimento dos materiais e acessos.", image: projects[2], label: "Conversar sobre meu site", href: contact },
];

const publicLab = "https://www.sysney.com/criacao-de-sites";

function ShareAction({ anchor }: { anchor: string }) {
  const url = "https://wa.me/?text=" + encodeURIComponent(publicLab + anchor);
  return <a className="sl-social-action" href={url} target="_blank" rel="noopener noreferrer" aria-label="Compartilhar pelo WhatsApp" title="Compartilhar pelo WhatsApp">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 4 18 7-18 9 4-8-4-8Zm4 8 14-1" /></svg>
  </a>;
}

function Heart() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 4 13a5 5 0 0 1 7-7l1 1 1-1a5 5 0 0 1 7 7z" /></svg>;
}

function ReplyBox() {
  const [reply, setReply] = useState("");
  return <form className="sl-social-reply" onSubmit={event => {
    event.preventDefault();
    setReply(String(new FormData(event.currentTarget).get("reply") || "").trim());
    event.currentTarget.reset();
  }}>
    <input name="reply" aria-label="Escrever comentário" placeholder="Escreva um comentário…" required maxLength={300} />
    <button type="submit" hidden>Enviar comentário</button>
    {reply && <output>{reply} <small>Visível nesta visita</small></output>}
  </form>;
}

function PostActions({ index }: { index: number }) {
  const [liked, setLiked] = useState<boolean>();
  const [saved, setSaved] = useState(false);
  return <div className="sl-post-actions">
    <button className="sl-social-action sl-post-heart" type="button" aria-label={liked === false ? "Curtir post" : "Alternar curtida"} data-manual-like={liked}
      onClick={event => setLiked(!(liked ?? event.currentTarget.closest("li")?.hasAttribute("data-liked")))}><Heart /></button>
    <details className="sl-post-reply">
      <summary className="sl-social-action" aria-label="Comentar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 1-8 8 9 9 0 0 1-3-.5L4 20l1.5-5A8 8 0 1 1 20 11Z" /></svg></summary>
      <ReplyBox />
    </details>
    <ShareAction anchor={`#sl-post-${index + 1}`} />
    <button className="sl-social-action sl-post-save" type="button" aria-pressed={saved} aria-label="Salvar post" onClick={() => setSaved(!saved)} title="Salvar post nesta visita">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16l-6-4-6 4z" /></svg>
    </button>
  </div>;
}

const miniSiteScenes = [
  { label: "Arena", src: "01-apresentacao-da-arena", description: "Apresentação da Arena Brisa da Areia, com foto, localização e chamada para conhecer as atividades." },
  { label: "Atividades", src: "02-atividades-e-atendimento", description: "Opções de day use, aluguel de quadras e aulas, com caminho para consultar a arena." },
  { label: "Horários", src: "03-horarios-da-arena", description: "Horários de funcionamento da arena fictícia e orientação para consultar a disponibilidade." },
  { label: "Estrutura", src: "04-estrutura-e-experiencia", description: "Fotos das quadras e da área de convivência, com detalhes da estrutura da arena." },
  { label: "Contato", src: "05-contato-e-localizacao", description: "Canais de atendimento, localização e links da Arena Brisa da Areia." },
];

function MiniSiteShowcase() {
  const [scene, setScene] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const item = miniSiteScenes[scene];

  useEffect(() => {
    const container = track.current;
    const panel = stage.current;
    if (!container || !panel) return;
    let frame = 0;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const travel = container.offsetHeight - panel.offsetHeight;
        if (!motion.matches || travel <= 0) return;
        const inset = parseFloat(getComputedStyle(panel).top);
        const progress = clamp((inset - container.getBoundingClientRect().top) / travel);
        setScene(Math.round(progress * (miniSiteScenes.length - 1)));
      });
    };
    const observer = new ResizeObserver(() => {
      container.style.setProperty("--reel-stage-height", `${panel.offsetHeight}px`);
      update();
    });
    observer.observe(panel);
    addEventListener("scroll", update, { passive: true });
    motion.addEventListener("change", update);
    update();
    return () => {
      observer.disconnect();
      removeEventListener("scroll", update);
      motion.removeEventListener("change", update);
      cancelAnimationFrame(frame);
    };
  }, []);

  function select(index: number) {
    setScene(index);
    const container = track.current;
    const panel = stage.current;
    if (!container || !panel) return;
    const travel = container.offsetHeight - panel.offsetHeight;
    if (travel <= 0) return;
    const inset = parseFloat(getComputedStyle(panel).top);
    scrollTo({ top: scrollY + container.getBoundingClientRect().top - inset + travel * index / (miniSiteScenes.length - 1), behavior: "instant" });
  }

  return <section id="mini-site" className="sl-mini-showcase" data-scene={item.src}>
    <div className="sl-wrap sl-mini-track" ref={track}>
      <div className="sl-mini-layout" ref={stage}>
        <div className="sl-mini-copy">
          <h2>Um mini-site<br /><em>no link da bio.</em></h2>
          <p>No Agora Tem Play, cada arena pode ter sua própria página para apresentar o espaço, os horários e o atendimento.</p>
          <a href="#planos" className="sl-button">Ver planos <Arrow /></a>
        </div>
        <div className="sl-mini-preview">
        <div className="sl-mini-reel" role="region" aria-label="Demonstração ilustrativa de uma arena fictícia do Agora Tem Play">
          <div className="sl-mini-island" aria-hidden="true" />
          <div className="sl-mini-progress" aria-hidden="true">{miniSiteScenes.map((option, index) =>
            <span key={option.src} data-complete={index <= scene} />)}</div>
          <header><strong>Agora Tem Play</strong><span aria-live="polite">{scene + 1} / {miniSiteScenes.length}</span><ShareAction anchor="#mini-site" /></header>
          <div className="sl-mini-screen" key={item.src}>
            <Image
              src={`/cases/sysney/atp/${item.src}.webp`}
              alt={item.description}
              width={1080}
              height={1620}
              sizes="(max-width:759px) 264px, 292px"
            />
          </div>
          <div className="sl-mini-controls" role="group" aria-label="Telas do mini-site">{miniSiteScenes.map((option, index) =>
            <button key={option.src} type="button" aria-label={option.label} title={option.label} aria-pressed={scene === index} onClick={() => select(index)}><span aria-hidden="true">{index + 1}</span></button>)}</div>
          <div className="sl-mini-home-indicator" aria-hidden="true" />
        </div>
        <p className="sl-mini-caption" aria-live="polite">{item.description}</p>
        </div>
      </div>
    </div>
  </section>;
}

function PlanIllustration({ id }: { id: (typeof projetos)[number]["id"] }) {
  const artwork = {
    "mini-site": <><rect x="16" y="2" width="25" height="38" rx="5" /><path d="M25 6h7M26 36h5" /><g className="sl-accent"><circle cx="28.5" cy="14" r="4" /><path d="M22 23h13m-13 6h13" /></g></>,
    "landing-page": <><rect x="4" y="5" width="47" height="31" rx="4" /><path d="M4 13h47M10 9h1m4 0h1M11 20h13m-13 5h8" /><path className="sl-accent" d="m32 21 17 7-7 2 5 7-4 3-5-7-4 5Z" /></>,
    institucional: <><path d="M10 29H8a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4h29a4 4 0 0 1 4 4v2M4 9h29" /><rect x="12" y="11" width="40" height="28" rx="4" /><path d="M12 18h40" /><path className="sl-accent" d="M19 24h10v9H19zM35 25h10m-10 6h7" /></>,
    experiencia: <><path d="m4 21 24 12 24-12M4 28l24 12 24-12" /><path className="sl-accent" d="m4 14 24-12 24 12-24 12zM21 14l7-3.5 7 3.5-7 3.5z" /></>,
  };
  return <svg viewBox="0 0 56 42" width="56" height="42" aria-hidden="true" className="sl-plan-art"
    fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {artwork[id]}
  </svg>;
}

function planContact(id: string) {
  return `/contato?interesse=criacao-de-sites&origem=criacao-de-sites&plano=${id}`;
}

function SitePlans() {
  useEffect(() => {
    // Re-align direct links after the gallery and stories measure their scroll tracks.
    const hash = location.hash;
    if (hash !== "#planos" && hash !== "#mensalidades") return;
    let cancelled = false;
    void document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!cancelled && location.hash === hash) {
        document.querySelector(hash)?.scrollIntoView({ behavior: "instant" });
      }
    })));
    return () => { cancelled = true; };
  }, []);

  return <section id="planos" className="sl-plans" aria-labelledby="sl-plans-title">
    <div className="sl-wrap">
      <header className="sl-plans-heading">
        <h2 id="sl-plans-title">Escolha o formato<br /><em>para o seu projeto.</em></h2>
        <div>
          <p>Você paga uma vez pela criação do site. Depois, decide se quer acompanhamento.</p>
          <a href="#mensalidades">Ver mensalidades opcionais <Arrow down /></a>
        </div>
      </header>
      <div className="sl-plan-list">
        {projetos.map(plan => <article key={plan.id}>
          <PlanIllustration id={plan.id} />
          <h3>{plan.nome}</h3>
          <p className="sl-plan-price"><small>A partir de</small><strong>R$ {plan.preco}</strong></p>
          <p className="sl-plan-description">{plan.resumo}</p>
          <ul>{plan.itens.map(item => <li key={item}>
            <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none">
              <path d="m2 8 4 4 8-8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>{item}
          </li>)}</ul>
          <Link className="sl-button" href={planContact(plan.id)}>{plan.acao} <Arrow /></Link>
        </article>)}
      </div>
      <p className="sl-plan-note">A proposta detalha o valor final, o prazo e os custos de domínio, hospedagem e integrações.</p>
      <section id="mensalidades" className="sl-monthly" aria-labelledby="sl-monthly-title">
        <header>
          <h2 id="sl-monthly-title">Acompanhamento<br /><em>mensal opcional.</em></h2>
          <p>De onde vêm as visitas? Quantas pessoas clicam no WhatsApp? Os planos Profissional e Performance mostram esses dados no painel de audiência.</p>
        </header>
        <ul>{mensalidades.map(plan => <li key={plan.id}>
          <Link href={planContact(plan.id)} aria-label={`Consultar plano ${plan.nome} por R$ ${plan.preco} por mês`}>
            <h3>{plan.nome}</h3>
            <span>R$ {plan.preco}<small>/mês</small></span>
            <p>{plan.resumo}</p>
            <Arrow />
          </Link>
        </li>)}</ul>
      </section>
    </div>
  </section>;
}

function OfferStories() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [liked, setLiked] = useState<number[]>([]);
  const [leaving, setLeaving] = useState(false);
  const shown = useRef(0);
  const pending = useRef<number | undefined>(undefined);

  function changeStory(position: number) {
    if (position === shown.current || pending.current !== undefined) return;
    setLeaving(true);
    const delay = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 380;
    pending.current = window.setTimeout(() => {
      pending.current = undefined;
      shown.current = position;
      setLeaving(false);
      setIndex(position);
    }, delay);
  }
  const touch = useRef<{ x: number; y: number } | null>(null);
  const story = stories[index];
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = track.current;
    const panel = stage.current;
    if (!section || !panel) return;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    let frame = 0;
    function measure() {
      section?.style.setProperty("--story-stage-height", `${panel?.offsetHeight ?? 0}px`);
      update();
    }
    function update() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!section || !panel || !motion.matches || paused) return;
        const distance = section.offsetHeight - panel.offsetHeight;
        if (distance <= 0) return;
        const inset = parseFloat(getComputedStyle(panel).top);
        const progress = clamp((inset - section.getBoundingClientRect().top) / distance);
        changeStory(Math.round(progress * (stories.length - 1)));
      });
    }
    addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    measure();
    return () => {
      observer.disconnect();
      removeEventListener("scroll", update);
      cancelAnimationFrame(frame);
    };
  }, [paused, index]);

  useEffect(() => () => window.clearTimeout(pending.current), []);

  function select(next: number) {
    const position = Math.max(0, Math.min(stories.length - 1, next));
    changeStory(position);
    const section = track.current;
    const panel = stage.current;
    if (!section || !panel) return;
    const distance = section.offsetHeight - panel.offsetHeight;
    if (distance <= 0) return;
    const inset = parseFloat(getComputedStyle(panel).top);
    window.scrollTo({ top: scrollY + section.getBoundingClientRect().top - inset + distance * position / (stories.length - 1), behavior: "instant" });
  }
  const go = (direction: number) => select(index + direction);

  return <div ref={track} className="sl-story-track"><div ref={stage} className="sl-story-stage">
    <h2 id="sl-story-title">O que sua empresa<br /><em>precisa agora?</em></h2>
    <div className="sl-stories" role="region" aria-labelledby="sl-story-title"
    onKeyDown={event => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      go(event.key === "ArrowLeft" ? -1 : 1);
    }}
    onTouchStart={event => {
      const finger = event.touches[0];
      touch.current = { x: finger.clientX, y: finger.clientY };
    }}
    onTouchEnd={event => {
      const start = touch.current;
      touch.current = null;
      if (!start) return;
      const finger = event.changedTouches[0];
      const dx = finger.clientX - start.x;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(finger.clientY - start.y)) go(dx < 0 ? 1 : -1);
    }}>
    <div className="sl-story-progress" aria-label="Escolher story">{stories.map((item, position) =>
      <button key={item.title} type="button" aria-label={item.title} aria-current={position === index ? "step" : undefined} onClick={() => select(position)} />)}</div>
    <div className="sl-story-profile">
      <Image src="/sysney-cisne.svg" alt="" width={32} height={32} /><strong>sysneybr</strong>
      <button type="button" className="sl-social-action" aria-label={paused ? "Retomar avanço pela rolagem" : "Pausar avanço pela rolagem"} aria-pressed={paused} onClick={() => {
        window.clearTimeout(pending.current);
        pending.current = undefined;
        setLeaving(false);
        setPaused(!paused);
      }}><svg viewBox="0 0 24 24" aria-hidden="true">{paused
        ? <path d="m8 5 12 7-12 7z" />
        : <><rect x="7" y="5" width="3.5" height="14" rx="1.2" /><rect x="13.5" y="5" width="3.5" height="14" rx="1.2" /></>}</svg></button>
      <details className="sl-story-options"><summary className="sl-social-action" aria-label="Mais opções">···</summary><div className="sl-story-note"><strong>Sobre este story</strong><p>Cada tela mostra um caminho que a SYSNEY pode criar com você. Role para explorar os cinco ou use as barras para escolher por onde começar.</p></div></details>
    </div>
    <div className="sl-story-slide" key={story.title}>
      <div className={index === 1 ? "sl-story-image sl-story-comparison" : "sl-story-image"}>
        {index === 1 && <Image src="/cases/sysney/antes-home.png" alt="Página inicial anterior da SYSNEY" width={1905} height={1080} sizes="(max-width:759px) 90vw, 50vw" />}
        <Image src={story.image.src} alt={story.image.name} width={story.image.width} height={story.image.height} sizes="(max-width:759px) 90vw, 50vw" />
      </div>
      <div className="sl-story-copy">
        <h3>{story.title}</h3><p>{story.description}</p><Link className="sl-button" href={story.href}>{story.label} <Arrow /></Link>
      </div>
    </div>
    <div className="sl-story-actions" key={index}>
      <ReplyBox />
      <button type="button" className="sl-social-action sl-story-heart" data-leaving={leaving} aria-label="Curtir story" aria-pressed={liked.includes(index)} onClick={() => setLiked(items => items.includes(index) ? items.filter(item => item !== index) : [...items, index])}><Heart /></button>
      <ShareAction anchor="#sl-servicos" />
    </div>
    <div className="sl-story-navigation">
      <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="Story anterior">←</button>
      <span aria-live="polite">{index + 1} de {stories.length} · {story.title}</span>
      <button type="button" onClick={() => go(1)} disabled={index === stories.length - 1} aria-label="Próximo story">→</button>
    </div>
  </div>
    <div className="sl-delivery"><p>Seu site no ar<br /><strong>em até 3 dias úteis.</strong></p><div><p>A IA torna a produção mais ágil e permite um investimento mais acessível. A proposta define exatamente o que será entregue.</p><small>Prazo para projetos de escopo simples, após aprovação e recebimento dos materiais e acessos. Experiências exclusivas e integrações têm cronograma próprio.</small></div></div>
  </div></div>;
}

export default function SitesLab() {
  const source = useRef<HTMLElement | null>(null);
  const [selected, setSelected] = useState<WingProject>(projects[0]);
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
  const explain = (project: WingProject, trigger: HTMLElement) => {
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
    const navigation = host.querySelector<HTMLElement>(".sl-nav")!;
    const title = host.querySelector<HTMLElement>(".sl-hero-copy")!;
    const galleryLabel = host.querySelector<HTMLElement>(".sl-gallery-label")!;
    const swan = host.querySelector<HTMLElement>(".sl-wing-swan")!;
    const galleryWindows = host.querySelector<HTMLElement>(".sl-floating-projects")!;
    const windows = [...host.querySelectorAll<HTMLElement>(".sl-floating-project")];
    const beats = Array.from(host.querySelectorAll<HTMLElement>(
      ".sl-clients h2, .sl-section-heading p, .sl-client-case, .sl-brand-list span, .sl-manifesto h2 span, .sl-manifesto h2 em, .sl-manifesto p, .sl-process-steps li, .sl-comparison h2, .sl-faq h2, .sl-faq details, .sl-final h2, .sl-final .sl-wrap > p, .sl-final .sl-button"
    ));
    const steps = beats.filter(node => node.matches(".sl-process-steps li"));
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
    const seenPosts = new WeakSet<HTMLElement>();
    const processIntro = host.querySelector<HTMLElement>(".sl-process-intro")!;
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
        const panel = steps.includes(node);
        if (panel) {
          const remaining = top + size - scrollY;
          const exitLine = width < 760 ? processIntro.offsetHeight + 154 : viewport * .31;
          if (remaining > exitLine + 40 && remaining < viewport) seenPosts.add(node);
          if (seenPosts.has(node) && remaining <= exitLine && remaining > exitLine - 70) node.setAttribute("data-liked", "");
        }
        const entry = smooth((scrollY + viewport - top) / (panel ? viewport * .52 : Math.min(viewport * .26, 190)));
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
    let mobileFanTop = 0, mobileFanWidth = 0, desktopFanTop = 0, desktopFanWidth = 0;
    let galleryRowTop = 0, galleryBottom = 0, endWidth = 0, rowStep = 0;
    let openingLength = 1, galleryPan = 0, galleryScroll = 1, bar = 0, columns = 3, columnGap = 12;
    const readMode = () => {
      reduced = preference.matches || Boolean(globalHost?.classList.contains("motion-paused"));
      host.setAttribute("data-motion", reduced ? "off" : "on");
      if (reduced) {
        title.inert = false;
        windows.forEach(node => { node.inert = false; });
        galleryWindows.style.removeProperty("clip-path");
      }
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
        height = Math.max(nextWidth < 760 ? 620 : 540, innerHeight);
        host.style.setProperty("--sl-height", `${height}px`);
      }
      start = track.getBoundingClientRect().top + scrollY;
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
      if (mobileFanWidth < width * .18) {
        mobileFanTop = title.offsetTop + title.offsetHeight + 3;
        mobileFanWidth = Math.max(28, Math.min(width * .37, (proof.offsetTop - mobileFanTop - 18) / 1.45));
      }
      // At short desktop heights leave room for the navigation above the swan's head.
      desktopFanTop = navigation.offsetHeight + 6;
      desktopFanWidth = Math.max(28, Math.min(width * .255, height * .395, (proof.offsetTop - desktopFanTop - 18) / 1.68));
      galleryBottom = proof.offsetTop - (mobile ? 20 : 10);
      bar = windows[0].querySelector<HTMLElement>(".sl-window-top")!.offsetHeight;
      const availableWidth = width * (mobile ? .88 : .89);
      const availableHeight = Math.max(1, galleryBottom - galleryRowTop);
      columnGap = Math.max(10, Math.min(24, width * .014));
      const rowGap = 10;
      const preferredWidth = mobile ? Math.max(164, width * .26) : Math.max(190, Math.min(330, width * .22));
      const heightLimit = Math.max(1, (availableHeight - bar - rowGap) * 16 / 9);
      const targetWidth = Math.min(preferredWidth, heightLimit);
      // Fit as many full-width columns as the viewport permits, with a modest size tolerance.
      const minWidth = targetWidth * .9;
      columns = Math.max(1, Math.min(windows.length, Math.floor((availableWidth + columnGap) / (minWidth + columnGap))));
      const widthLimit = (availableWidth - columnGap * (columns - 1)) / columns;
      const totalRows = Math.ceil(windows.length / columns);
      const minRowHeight = bar + widthLimit * .9 * 9 / 16 + rowGap;
      const visibleRows = Math.max(1, Math.min(totalRows, Math.floor((availableHeight + rowGap) / minRowHeight)));
      rowStep = availableHeight / visibleRows;
      endWidth = Math.max(1, Math.min(widthLimit, (rowStep - bar - rowGap) * 16 / 9));
      openingLength = height * 1.35;
      galleryPan = Math.max(0, Math.ceil(windows.length / columns) - visibleRows) * rowStep;
      galleryScroll = galleryPan * 1.25;
      track.style.setProperty("--sl-gallery-extra", `${galleryScroll + height * .12}px`);
      length = Math.max(1, track.offsetHeight - height);
      const windowWidth = mobile ? mobileFanWidth : desktopFanWidth;
      const swanWidth = mobile ? windowWidth * 1.16 : windowWidth * 1.1;
      closingWing.style.setProperty("--closing-card-width", `${windowWidth}px`);
      finale.style.setProperty("--closing-art-height", `${Math.max(swanWidth * 1.22, windowWidth * 1.52)}px`);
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
        const opening = clamp(current * length / openingLength);
        const pan = galleryPan * clamp((current * length - openingLength) / Math.max(1, galleryScroll));
        const spread = smooth(opening);
        const galleryStart = .25;
        stage.style.setProperty("--gallery-light", String(smooth((opening - .16) / .17)));
        stage.dataset.gallery = String(opening >= galleryStart);
        (swan as HTMLButtonElement).disabled = opening >= galleryStart;
        const exit = Math.max(0, scrollY - start - length);
        stage.style.visibility = scrollY > start + track.offsetHeight ? "hidden" : "visible";
        stage.style.transform = exit ? `translate3d(0,${-exit}px,0)` : "none";
        const showGallery = opening >= galleryStart;
        title.style.opacity = showGallery ? "0" : "1";
        title.inert = showGallery;
        galleryLabel.inert = !showGallery;
        galleryLabel.style.opacity = showGallery ? "1" : "0";
        galleryLabel.style.translate = showGallery ? `0 ${8 * (1 - smooth((opening - galleryStart) / .09))}px` : "";
        const beginWidth = mobile ? mobileFanWidth : desktopFanWidth;
        const birdWidth = mobile ? beginWidth * 1.16 : beginWidth * 1.1;
        const birdRight = width * (mobile ? .94 : .987);
        const birdLeft = birdRight - birdWidth;
        const cardHeight = beginWidth * 9 / 16 + (mobile ? 22 : 86);
        const startY = mobile
          ? mobileFanTop + beginWidth * .60 - birdWidth * .295 + cardHeight * .22 - (height < 760 ? 12 : 0)
          : Math.max(desktopFanTop + birdWidth * .53, height * .36 - Math.max(0, 770 - height) * .22);
        const logoTop = height * .065;
        const logoWidth = Math.min(birdWidth, (galleryRowTop - logoTop - 24) * 475 / 575);
        const visibleWidth = birdWidth + (logoWidth - birdWidth) * spread;
        const initialTop = startY - birdWidth * .53;
        swan.style.width = visibleWidth + "px";
        swan.style.transform = `translate3d(${birdRight - visibleWidth}px,${initialTop + (logoTop - initialTop) * spread}px,0)`;
        // Clip the moving rows within the gallery only after the wing starts opening.
        const clipTop = Math.max(0, galleryRowTop - 5) * smooth((opening - .52) / .48);
        const clipBottom = Math.max(0, height - galleryBottom) * smooth((opening - .08) / .17);
        galleryWindows.style.clipPath = `inset(${clipTop}px 0 ${clipBottom}px 0)`;
        windows.forEach((node, index) => {
          const wingIndex = wingPositions[index];
          const i = wingIndex * 2 / (windows.length - 1);
          const t = smooth((opening - i * .075) / .85);
          const arc = 4 * t * (1 - t);
          const cardWidth = beginWidth + (endWidth - beginWidth) * t;
          // The right edge of the closed fan meets the wing inside the logo.
          const pose = wingPose(wingIndex);
          const x0 = birdLeft + birdWidth * pose.x - beginWidth * .95;
          const y0 = startY + birdWidth * pose.y - cardHeight * .22;
          const position = index;
          const row = Math.floor(position / columns);
          const rowItems = Math.min(columns, windows.length - row * columns);
          const gridWidth = rowItems * endWidth + (rowItems - 1) * columnGap;
          const x1 = (width - gridWidth) / 2 + (position % columns) * (endWidth + columnGap);
          const y1 = galleryRowTop + row * rowStep - pan;
          // Separate the tips vertically before the cards travel across the stage.
          const x = x0 + (x1 - x0) * t * t;
          const arcHeight = birdWidth * (-.24 + i * .08);
          const y = y0 + (y1 - y0) * t - arc * arcHeight;
          const angle = pose.angle * (1 - t) + arc * (16 - i * 13);
          const cardSize = cardWidth + "px";
          if (node.style.width !== cardSize) node.style.width = cardSize;
          node.style.transform = `translate3d(${x}px,${y}px,0) perspective(900px) rotateY(${arc * (13 - i * 8)}deg) rotate(${angle}deg)`;
          const cardBottom = y + (cardWidth * 9 / 16 + bar);
          const outsideGallery = opening < galleryStart ? wingIndex !== windows.length - 1 : y < clipTop - 6 || cardBottom > height - clipBottom + 6;
          if (node.inert !== outsideGallery) node.inert = outsideGallery;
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
    <a className="sl-skip" href="#portfolio">Pular apresentação</a>
    <header className="sl-nav">
      <Link href="/" aria-label="SYSNEY, página inicial"><Image src="/sysney-logo.svg" alt="SYSNEY" width={104} height={102} priority /></Link>
      <nav aria-label="Criação de sites"><a href="#sl-projects">Projetos</a><a href="#portfolio">Demonstrações</a><a href="#sl-method">Como criamos</a><a href="#planos">Planos</a></nav>
      <Link className="sl-nav-cta" href={contact}>Vamos criar <Arrow /></Link>
    </header>

    <section ref={hero} className="sl-hero" aria-label="Sites com IA e identidade própria">
      <span className="sl-track-anchor" aria-hidden="true" />
      <div className="sl-stage">
        <div className="sl-gallery-texture" aria-hidden="true" />
        <div className="sl-hero-copy">
          <h1>Sua empresa<br />já tem valor.<br /><em>Faça isso<br /> aparecer.</em></h1>
          <p>Seu site com a identidade da sua marca. Mostre o que você faz e facilite o primeiro contato com seus clientes.</p>
          <Link className="sl-button" href={contact}>Quero criar meu site <Arrow /></Link>
          <a className="sl-text-link" href="#sl-projects">Conheça nossos projetos <Arrow down /></a>
        </div>
        <div className="sl-gallery-label"><h2>O que seu site<br /><em>convida a fazer?</em></h2><p>Role para explorar os {wingProjects.length} projetos.</p></div>
        <button className="sl-wing-swan sl-swan-trigger" type="button" aria-label="Animar as asas do cisne" onClick={event => {
          const stage = event.currentTarget.closest<HTMLElement>(".sl-stage");
          if (stage?.dataset.gallery !== "true") flapWing(event.currentTarget, stage, ".sl-floating-project");
        }}><Image src="/sysney-cisne.svg" alt="" width={475} height={575} priority /></button>
        <span id="sl-projects" className="sl-gallery-anchor" aria-hidden="true" />
        <div className="sl-floating-projects" aria-label="Projetos desenvolvidos pela SYSNEY">
          {galleryProjects.map((project, i) => <button type="button" className={`sl-floating-project sl-floating-${wingPositions[i]}`} data-demo={project.demoSlug} data-analytics-project={project.demoSlug || project.name} data-wing-front={project.name === "SYSNEY" ? "true" : undefined} key={project.name} style={{zIndex: 3 + wingPositions[i]}} onClick={event => explain(project, event.currentTarget)} aria-haspopup="dialog" aria-label={`Sobre o projeto ${project.name}`}>
            <BrowserBar title={project.name} />
            <Image src={project.src} alt={`Prévia do projeto ${project.name}`} width={project.width} height={project.height} priority={!project.demo} loading={project.demo ? "eager" : undefined} fetchPriority={project.demo ? "low" : undefined} sizes="(max-width: 500px) 48vw, (max-width: 900px) 33vw, (max-width: 1600px) 26vw, 23vw" />
            <div className="sl-window-caption"><strong>{project.name}</strong><span>{project.action} ↗</span></div>
          </button>)}
        </div>
        <div className="sl-first-proof"><span>Clientes da SYSNEY</span><strong className="sl-levis">Levi’s</strong><strong className="sl-lacoste">LACOSTE</strong>{brands.slice(2).map(brand => <b className="sl-proof-brand" key={brand}>{brand}</b>)}</div>
        <p className="sl-scroll-note">Role. Veja a identidade ganhar espaço. <Arrow down /></p>
      </div>
    </section>

    <PortfolioDemos />

    <section id="sl-content" className="sl-clients sl-wrap">
      <div className="sl-section-heading"><h2>Grandes marcas.<br /><em>Relações de verdade.</em></h2><p>A SYSNEY desenvolve o SISBlink para quem vende moda no atacado. Veja como a identidade de dois dos nossos clientes aparece na plataforma.</p></div>
      <div className="sl-client-cases">{[projects[4], projects[3]].map(project => <button className="sl-client-case" data-analytics-project={project.name} key={project.name} type="button" onClick={event => explain(project,event.currentTarget)} aria-haspopup="dialog" aria-label={`Conhecer o ambiente SISBlink da ${project.name}`}>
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
      <div className="sl-process-intro"><h2>A IA acelera.<br /><em>A SYSNEY dá direção.</em></h2><p>Menos tempo em tarefas repetitivas. Mais atenção ao que faz seu site ser seu.</p><div className="sl-process-mark" aria-hidden="true">
        <div className="sl-process-swan" />
        <div className="sl-process-route"><span>Entender</span><span>Criar</span><span>Refinar</span><span>Validar</span></div>
      </div></div>
      <ol className="sl-process-steps">{[
        ["Entender antes de criar.", "Sua empresa, seu público e o próximo passo que o visitante precisa dar. O projeto começa por essa conversa."],
        ["Criar com inteligência.", "A IA apoia a exploração visual, o conteúdo e o desenvolvimento. A identidade e o objetivo do projeto orientam as escolhas."],
        ["Refinar com cuidado.", "Revisamos textos, navegação, imagens e a experiência no celular. Cada detalhe precisa funcionar no conjunto."],
        ["Validar para entregar.", "Conferimos funcionamento, carregamento e os caminhos de contato. Você acompanha a prévia antes da publicação."],
      ].map(([title, text], index) => <li key={title} id={`sl-post-${index + 1}`}>
        <article className="sl-feed-post" aria-label={title}>
        <header className="sl-post-header">
          <Image src="/sysney-cisne.svg" alt="" width={36} height={36} />
          <div><strong>sysneybr</strong><span>Como criamos</span></div>
          <span className="sl-post-position">{index + 1}/4</span>
        </header>
        <div className="sl-post-art">
          <h3>{title}</h3>
          <Image src={projects[[0, 2, 1, 5][index]].src} alt="" width={638} height={420} sizes="(max-width:759px) 85vw, 40vw" />
        </div>
        <PostActions index={index} />
        <p className="sl-post-caption"><strong>sysneybr</strong> {text}
          {index === 2 && <a className="sl-post-mini-link" href="#mini-site">Veja o mini-site criado para o Agora Tem Play <Arrow /></a>}
        </p>
        </article>
      </li>)}</ol>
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

    <section id="sl-servicos" className="sl-offer sl-wrap"><OfferStories /></section>

    <MiniSiteShowcase />
    <SitePlans />

    <section id="perguntas" className="sl-faq sl-wrap"><header><h2>Antes de<br /><em>começar.</em></h2><svg className="sl-faq-waves" viewBox="0 0 320 110" aria-hidden="true">{Array.from({length: 9}, (_, i) => <path key={i} d={`M-10 ${85+i*2} C65 ${85+i*3} 88 ${5+i*2} 158 ${36+i*4} S250 ${100-i*2} 335 ${8+i*3}`} />)}</svg></header><div>{[
      ["Preciso ter os textos e as imagens?", "Podemos apoiar a organização e a produção do conteúdo. Você fornece as informações corretas sobre sua empresa e aprova o material. Fotos e identidade disponíveis ajudam a dar personalidade ao projeto."],
      ["Todo projeto fica pronto em três dias?", "Esse prazo se aplica a sites de escopo simples, após aprovação e recebimento dos materiais e acessos. Funcionalidades próprias, integrações e animações exclusivas são avaliadas na proposta."],
      ["O site será igual a um modelo pronto?", "O projeto considera sua identidade, seu público e seu conteúdo. A IA apoia a produção; as escolhas e a revisão são conduzidas pela SYSNEY."],
      ["Preciso contratar uma mensalidade?", "Não. Você pode contratar só a criação. Se já tem domínio ou hospedagem, avaliamos como aproveitá-los. Os três planos mensais incluem hospedagem, SSL e monitoramento. Combinamos os limites de manutenção e os custos do domínio na proposta."],
      ["Posso ver antes de publicar?", "Sim. Apresentamos uma prévia para avaliação. O escopo e as rodadas de ajustes são combinados na proposta antes do início."],
    ].map(([question, answer], index) => <details key={question}><summary><small>{["Materiais", "Prazo", "Design", "Serviços", "Aprovação"][index]}</small>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></section>

    <footer id="proximo-projeto" className="sl-final"><div className="sl-wrap"><div className="sl-closing-wing">
      <button className="sl-closing-bird sl-swan-trigger" type="button" aria-label="Animar as asas do cisne no encerramento" onClick={event =>
        flapWing(event.currentTarget, event.currentTarget.parentElement, ".sl-closing-feather")
      }><Image src="/sysney-cisne.svg" alt="" width={475} height={575} /></button>
      {wingProjects.map((project, index) => {
        const pose = wingPose(index);
        const spread = index / (wingProjects.length - 1);
        return <div className="sl-closing-feather" data-demo={project.demoSlug} aria-hidden="true" key={project.name} style={{
          right: `calc(var(--closing-bird-width, 60%) * ${1 - pose.x} - var(--closing-card-width, 52%) * .05)`,
          top: `calc(var(--closing-bird-width, 60%) * ${pose.y + .53} - var(--closing-card-offset, 0px))`,
          transform: `rotate(calc(${pose.angle}deg + ${14 - spread * 30}deg * (1 - var(--wing-close, 1))))`,
          translate: `calc(${(spread - .5) * 40}% * (1 - var(--wing-close, 1))) 0`,
        }}>
          <BrowserBar title={project.name} />
          <Image src={project.src} alt="" width={project.width} height={project.height} sizes="(max-width:759px) 42vw, 21vw" />
        </div>;
      })}
    </div><h2>O próximo projeto<br />pode ser <em>o seu.</em></h2><p>Conte o que sua empresa faz.<br />Vamos encontrar a melhor forma de mostrar.</p><Link className="sl-button" href={contact}>Vamos criar seu site <Arrow /></Link><div className="sl-footer-line"><Link href="/">SYSNEY Informática</Link><span>Experiência que dá forma ao próximo passo.</span><a href="#">Voltar ao início <Arrow /></a></div></div></footer>
    <dialog ref={dialog} className="sl-case-dialog" data-analytics-modal={selected.demoSlug || selected.name} aria-labelledby="sl-case-name" onCancel={event => { event.preventDefault(); moveDialog(true); }} onClick={event => { if (event.target === event.currentTarget) moveDialog(true); }}>
      <div className="sl-case-content">
        <button type="button" className="sl-case-close" onClick={() => moveDialog(true)} autoFocus>Fechar ×</button>
        <Image src={selected.src} alt={`Tela de ${selected.name}`} width={selected.width} height={selected.height} sizes="(max-width:759px) 90vw, 760px" />
        <div><small>{selected.kind}</small><h2 id="sl-case-name">{selected.name}</h2><p>{selected.description}</p>{selected.demo && <a className="sl-button sl-demo-modal-link" href={selected.href}>Abrir demonstração <Arrow /></a>}</div>
      </div>
    </dialog>
  </main>;
}
