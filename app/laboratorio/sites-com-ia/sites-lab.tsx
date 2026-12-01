"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "./sites-lab.css";

const projects = [
  { name: "Meih Carvalho", kind: "Fotografia & expressão", src: "/cases/sysney/meih-carvalho.png", width: 1400, height: 780, href: "https://meihcarvalho.com.br/", description: "Quando o trabalho é imagem, o site dá espaço para olhar. Um portfólio que deixa a fotografia conduzir a experiência.", color: "photo" },
  { name: "Agora Tem Play", kind: "Esporte & conexão", src: "/cases/sysney/agora-tem-play.png", width: 1905, height: 938, href: "https://agoratemplay.com.br/", description: "Um universo de esporte, arenas e pessoas. Uma plataforma com linguagem própria para aproximar quem quer jogar.", color: "play" },
  { name: "SYSNEY", kind: "Tecnologia & negócios", src: "/cases/sysney/depois-final-largura-total.png", width: 1905, height: 1072, href: "https://www.sysney.com/", description: "Conteúdo comercial, identidade e interação. Nossa própria transformação mostra o cuidado que levamos a cada projeto.", color: "tech" },
];
const brands = ["Levi’s", "Lacoste", "Vörr", "Twenty Four Seven", "Skyler", "Aeropostale", "Náutica", "Red Feather", "TXC"];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const contact = "/contato?interesse=criacao-de-sites&origem=laboratorio-sites-ia";

function Arrow({ down = false }: { down?: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={down ? "sl-arrow sl-arrow-down" : "sl-arrow"}><path d="M5 19 19 5M5 5h14v14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export default function SitesLab() {
  const root = useRef<HTMLElement>(null);
  const hero = useRef<HTMLElement>(null);
  const [paused, setPaused] = useState(false);
  const [comparison, setComparison] = useState<"before" | "after">("after");

  useEffect(() => {
    const host = root.current, track = hero.current;
    if (!host || !track) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const globalHost = host.closest(".sysney-experience");
    const stage = host.querySelector<HTMLElement>(".sl-stage")!;
    const title = host.querySelector<HTMLElement>(".sl-hero-copy")!;
    const galleryLabel = host.querySelector<HTMLElement>(".sl-gallery-label")!;
    const proof = host.querySelector<HTMLElement>(".sl-first-proof")!;
    const windows = [...host.querySelectorAll<HTMLElement>(".sl-floating-project")];
    const projectSections = [...host.querySelectorAll<HTMLElement>(".sl-project")];
    const process = host.querySelector<HTMLElement>(".sl-process")!;
    let width = 0, height = 0, start = 0, length = 1, target = 0, current = 0, lastTime = 0, frame = 0, dirty = true, reduced = false;
    let sections: { node: HTMLElement; start: number; height: number }[] = [];
    let processTop = 0;
    const readMode = () => {
      reduced = paused || preference.matches || Boolean(globalHost?.classList.contains("motion-paused"));
      host.dataset.motion = reduced ? "off" : "on";
      if (reduced) title.inert = false;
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
      sections = projectSections.map(node => ({ node, start: node.getBoundingClientRect().top + scrollY, height: node.offsetHeight }));
      processTop = process.getBoundingClientRect().top + scrollY;
      dirty = true;
      wake();
    };
    const draw = (time: number) => {
      frame = 0;
      const dt = lastTime ? Math.min((time - lastTime) / 1000, .1) : 1 / 60;
      lastTime = time;
      if (dirty) { target = clamp((scrollY - start) / length); dirty = false; }
      current = reduced ? target : current + (target - current) * -Math.expm1(-dt / .16);
      if (Math.abs(target - current) < .0001) current = target;
      if (!reduced) {
        const mobile = width < 760;
        const spread = smooth((current - .08) / .64);
        const exit = Math.max(0, scrollY - start - length);
        stage.style.visibility = scrollY > start + track.offsetHeight ? "hidden" : "visible";
        stage.style.transform = exit ? `translate3d(0,${-exit}px,0)` : "none";
        title.style.opacity = String(1 - smooth(current / .35));
        title.inert = current >= .35;
        galleryLabel.style.opacity = String(smooth((current - .48) / .25));
        windows.forEach((node, i) => {
          const cardWidth = mobile ? Math.min(width * .70, (height * .22 - 66) * 1.98, 360) : width * .285;
          const x0 = mobile ? (width - cardWidth) / 2 + (i - 1) * width * .025 : width * (.56 + i * .035);
          const y0 = mobile ? height * (.57 + i * .018) : height * (.20 + i * .115);
          const x1 = mobile ? (width - cardWidth) / 2 : width * (.055 + i * .305);
          const y1 = mobile ? height * (.29 + i * .22) : height * (.32 + (i === 1 ? .08 : 0));
          node.style.width = `${cardWidth}px`;
          node.style.transform = `translate3d(${x0 + (x1 - x0) * spread}px,${y0 + (y1 - y0) * spread}px,0) rotate(${(i - 1) * -7 * (1 - spread)}deg)`;
        });
        proof.style.opacity = String(mobile ? 1 - smooth(current / .35) : 1);
        sections.forEach(({ node, start: top, height: sectionHeight }) => {
          const p = clamp((scrollY + height - top) / (height + sectionHeight));
          node.style.setProperty("--project-lift", `${(1 - p) * 38 - 18}px`);
        });
        process.style.setProperty("--process", String(clamp((scrollY + height * .6 - processTop) / process.offsetHeight)));
      }
      if (current !== target) frame = requestAnimationFrame(draw);
    };
    function wake() { if (!frame) { lastTime = 0; frame = requestAnimationFrame(draw); } }
    const scroll = () => { dirty = true; wake(); };
    const modeObserver = new MutationObserver(readMode);
    if (globalHost) modeObserver.observe(globalHost, { attributes: true, attributeFilter: ["class"] });
    const observer = new ResizeObserver(resize);
    observer.observe(track);
    projectSections.forEach(node => observer.observe(node));
    readMode();
    preference.addEventListener("change", readMode);
    addEventListener("resize", resize);
    addEventListener("scroll", scroll, { passive: true });
    return () => { cancelAnimationFrame(frame); observer.disconnect(); modeObserver.disconnect(); preference.removeEventListener("change", readMode); removeEventListener("resize", resize); removeEventListener("scroll", scroll); };
  }, [paused]);

  return <main ref={root} className="sites-lab" data-motion="off">
    <a className="sl-skip" href="#sl-content">Pular apresentação</a>
    <header className="sl-nav">
      <Link href="/" aria-label="SYSNEY, página inicial"><Image src="/sysney-logo.svg" alt="SYSNEY" width={104} height={102} priority /></Link>
      <nav aria-label="Navegação do laboratório"><a href="#sl-projects">Projetos</a><a href="#sl-method">Como criamos</a></nav>
      <Link className="sl-nav-cta" href={contact}>Vamos criar <Arrow /></Link>
    </header>

    <section ref={hero} className="sl-hero" aria-label="Sites com IA e identidade própria">
      <div className="sl-stage">
        <div className="sl-hero-copy">
          <h1>Sua empresa<br />já tem valor.<br /><em>Faça isso<br /> aparecer.</em></h1>
          <p>Sites com IA, direção criativa e experiência em tecnologia. Para apresentar sua empresa à altura do que ela entrega.</p>
          <Link className="sl-button" href={contact}>Quero criar meu site <Arrow /></Link>
          <a className="sl-text-link" href="#sl-projects">Conheça nossos projetos <Arrow down /></a>
        </div>
        <p className="sl-gallery-label">Três projetos. Três identidades.<br /><span>A mesma atenção em cada detalhe.</span></p>
        <div className="sl-floating-projects" aria-label="Projetos desenvolvidos pela SYSNEY">
          {projects.map((project, i) => <a className={`sl-floating-project sl-floating-${i}`} key={project.name} href={project.href} target="_blank" rel="noreferrer" aria-label={`Visitar ${project.name} em nova aba`}>
            <div className="sl-window-top"><span aria-hidden="true">● ● ●</span><span>{project.name}</span><Arrow /></div>
            <Image src={project.src} alt={`Site ${project.name} desenvolvido pela SYSNEY`} width={project.width} height={project.height} priority sizes="(max-width: 759px) 76vw, 29vw" />
            <div className="sl-window-caption"><strong>{project.name}</strong><span>{project.kind}</span></div>
          </a>)}
        </div>
        <div className="sl-first-proof"><span>Clientes da SYSNEY</span><strong className="sl-levis">Levi’s</strong><strong className="sl-lacoste">LACOSTE</strong><span>Experiência com marcas que você conhece.</span></div>
        <p className="sl-scroll-note">Role. Veja a identidade ganhar espaço. <Arrow down /></p>
      </div>
    </section>

    <section id="sl-content" className="sl-clients sl-wrap">
      <div className="sl-section-heading"><h2>Grandes marcas.<br /><em>Relações de verdade.</em></h2><p>Levi’s, Lacoste e outras marcas são clientes da SYSNEY. A experiência construída nesses relacionamentos também está por trás do site que podemos criar para sua empresa.</p></div>
      <div className="sl-brand-list" aria-label="Clientes da SYSNEY">{brands.map((brand, i) => <span key={brand} className={i === 0 ? "sl-levis" : i === 1 ? "sl-lacoste" : ""}>{brand}</span>)}</div>
      <p className="sl-proof-note">Clientes da SYSNEY · Experiência em tecnologia para negócios</p>
    </section>

    <section className="sl-manifesto"><div className="sl-wrap"><h2>Seu próximo cliente<br />ainda não conhece<br /><em>o seu melhor.</em></h2><p>Seu site pode ser o primeiro encontro. Nós cuidamos para que ele mostre quem você é, o que faz e por que vale a pena conversar.</p><a href="#sl-projects" className="sl-circle-link" aria-label="Conhecer projetos"><Arrow down /></a></div><Image className="sl-swan" src="/sysney-cisne.svg" alt="" width={500} height={500} /></section>

    <section id="sl-projects" className="sl-portfolio">
      <div className="sl-wrap sl-portfolio-intro"><h2>Cada negócio,<br /><em>uma presença própria.</em></h2><p>Sites desenvolvidos pela SYSNEY.<br />Conheça três formas de dar expressão a uma marca.</p></div>
      {projects.map((project, i) => <article className={`sl-project sl-project-${project.color}`} key={project.name}>
        <div className="sl-wrap sl-project-grid">
          <div className="sl-project-copy"><span className="sl-project-kind">{project.kind}</span><h3>{project.name}</h3><p>{project.description}</p><a className="sl-project-link" href={project.href} target="_blank" rel="noreferrer">Explorar projeto <Arrow /><span className="sr-only"> (abre em nova aba)</span></a></div>
          <div className="sl-project-visual"><div className="sl-project-browser"><div className="sl-window-top"><span aria-hidden="true">● ● ●</span><span>{new URL(project.href).hostname}</span></div><Image src={project.src} alt={`Visão desktop do projeto ${project.name}`} width={project.width} height={project.height} sizes="(max-width: 759px) 90vw, 63vw" /></div><span className="sl-project-signature">{i === 0 ? "O olhar encontra espaço." : i === 1 ? "O próximo jogo começa aqui." : "Tecnologia com identidade."}</span></div>
        </div>
      </article>)}
    </section>

    <section id="sl-method" className="sl-process sl-wrap">
      <div className="sl-process-intro"><h2>A IA acelera.<br /><em>A SYSNEY dá direção.</em></h2><p>Menos tempo em tarefas repetitivas. Mais atenção ao que faz seu site ser seu.</p><button className="sl-motion-switch" type="button" onClick={() => setPaused(!paused)} aria-pressed={paused}>{paused ? "Ativar movimentos" : "Pausar movimentos"}</button></div>
      <ol className="sl-process-steps">{[
        ["Entender antes de criar.", "Sua empresa, seu público e o próximo passo que o visitante precisa dar. O projeto começa por essa conversa."],
        ["Criar com inteligência.", "A IA apoia a exploração visual, o conteúdo e o desenvolvimento. A identidade e o objetivo do projeto orientam as escolhas."],
        ["Refinar com cuidado.", "Revisamos textos, navegação, imagens e a experiência no celular. Cada detalhe precisa funcionar no conjunto."],
        ["Validar para entregar.", "Conferimos funcionamento, carregamento e os caminhos de contato. Você acompanha a prévia antes da publicação."],
      ].map(([title, text], index) => <li key={title}><span className="sl-step-number" aria-hidden="true">{index + 1}</span><h3>{title}</h3><p>{text}</p></li>)}</ol>
    </section>

    <section className="sl-comparison"><div className="sl-wrap"><div className="sl-section-heading"><h2>A mudança<br /><em>pode ser vista.</em></h2><p>O próprio site da SYSNEY passou por essa transformação: identidade, clareza e novos caminhos para conhecer nossas soluções.</p></div>
      <div className="sl-comparison-controls" role="group" aria-label="Comparar versões do site SYSNEY"><button type="button" aria-pressed={comparison === "before"} onClick={() => setComparison("before")}>Antes</button><button type="button" aria-pressed={comparison === "after"} onClick={() => setComparison("after")}>Depois</button><span aria-live="polite">{comparison === "before" ? "Versão anterior" : "Nova apresentação"}</span></div>
      <div className="sl-comparison-image"><Image src={comparison === "before" ? "/cases/sysney/antes-home.png" : "/cases/sysney/depois-home.png"} alt={comparison === "before" ? "Página inicial anterior da SYSNEY" : "Nova página inicial da SYSNEY"} width={1905} height={1080} sizes="90vw" /></div><p className="sl-comparison-note">Comparativo visual real. As imagens não representam resultados de vendas medidos.</p>
    </div></section>

    <section className="sl-offer sl-wrap"><h2>O que sua empresa<br /><em>precisa agora?</em></h2><div className="sl-offer-paths">
      <Link href={contact}><h3>Criar meu site</h3><p>Um site institucional, portfólio ou página de divulgação com a sua identidade.</p><Arrow /></Link>
      <Link href="/contato?interesse=remodelacao-de-sites&origem=laboratorio-sites-ia"><h3>Remodelar meu site</h3><p>Reorganizar a mensagem, atualizar a apresentação e melhorar a navegação.</p><Arrow /></Link>
      <Link href={contact + "&projeto=especial"}><h3>Ir além do básico</h3><p>Uma experiência interativa ou funcionalidades próprias, com escopo sob medida.</p><Arrow /></Link>
    </div><div className="sl-delivery"><p>Seu site no ar<br /><strong>em até 3 dias úteis.</strong></p><div><p>A IA torna a produção mais ágil e permite um investimento mais acessível. A proposta define exatamente o que será entregue.</p><small>Prazo para projetos de escopo simples, após aprovação e recebimento dos materiais e acessos. Experiências exclusivas e integrações têm cronograma próprio.</small></div></div></section>

    <section className="sl-faq sl-wrap"><h2>Antes de começar.</h2><div>{[
      ["Preciso ter os textos e as imagens?", "Podemos apoiar a organização e a produção do conteúdo. Você fornece as informações corretas sobre sua empresa e aprova o material. Fotos e identidade disponíveis ajudam a dar personalidade ao projeto."],
      ["Todo projeto fica pronto em três dias?", "Esse prazo se aplica a sites de escopo simples, após aprovação e recebimento dos materiais e acessos. Funcionalidades próprias, integrações e animações exclusivas são avaliadas na proposta."],
      ["O site será igual a um modelo pronto?", "O projeto considera sua identidade, seu público e seu conteúdo. A IA apoia a produção; as escolhas e a revisão são conduzidas pela SYSNEY."],
      ["Hospedagem, domínio e manutenção estão incluídos?", "A proposta informa o que está incluído, os serviços recorrentes e os custos de terceiros. Se você já tem domínio ou hospedagem, avaliamos como aproveitar a estrutura existente."],
      ["Posso ver antes de publicar?", "Sim. Apresentamos uma prévia para avaliação. O escopo e as rodadas de ajustes são combinados na proposta antes do início."],
    ].map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div></section>

    <footer className="sl-final"><div className="sl-wrap"><Image src="/sysney-cisne.svg" alt="" width={160} height={160} /><h2>O próximo projeto<br />pode ser <em>o seu.</em></h2><p>Conte o que sua empresa faz.<br />Vamos encontrar a melhor forma de mostrar.</p><Link className="sl-button" href={contact}>Vamos criar seu site <Arrow /></Link><div className="sl-footer-line"><Link href="/">SYSNEY Informática</Link><span>Experiência que dá forma ao próximo passo.</span><a href="#">Voltar ao início <Arrow /></a></div></div></footer>
    <div className="sl-lab-label">Laboratório SYSNEY · Prévia para avaliação</div>
  </main>;
}
