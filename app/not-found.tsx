import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import styles from "./not-found.module.css";

const title = "404 · Página não encontrada | SYSNEY";
const description = "Não encontramos esta página. Volte ao início ou explore os links oficiais da SYSNEY.";

export const metadata: Metadata = {
  title: { absolute: title }, description,
  robots: { index: false, follow: true },
  alternates: { canonical: null },
  openGraph: { title, description, locale: "pt_BR", siteName: "SYSNEY" },
  twitter: { card: "summary", title, description },
};

function Arrow({ back = false }: { back?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={back ? "M21 12H3m7-7-7 7 7 7" : "M5 19 19 5M6 5h13v13"}/>
  </svg>;
}

function Lake() {
  return <svg aria-hidden="true" className={styles.lake} viewBox="0 0 1600 330" preserveAspectRatio="none">
    <defs>
      <linearGradient id="mist" x2="0" y2="1">
        <stop stopColor="#407c9b"/><stop offset="1" stopColor="#17485e"/>
      </linearGradient>
      <linearGradient id="water" x2="0" y2="1">
        <stop stopColor="#21617b"/><stop offset=".22" stopColor="#0a344c"/><stop offset="1" stopColor="#061c2b" stopOpacity="0"/>
      </linearGradient>
    </defs>
    <path fill="url(#mist)" opacity=".46" d="M0 25 94 81 150 67 270 123 361 98 467 144 524 130 670 163H954L1042 135 1120 140 1238 88 1286 97 1354 62 1428 86 1600 14V171H0Z"/>
    <path fill="#0d334a" d="M0 50 104 88 198 114 264 97 415 150 482 148 625 170H1030L1150 135 1268 126 1350 93 1394 104 1600 46V175H0Z"/>
    <path fill="#082639" d="M0 68Q68 75 132 116L200 128 256 118 337 153 522 170H1108L1233 147 1335 151 1443 104 1498 113 1600 64V176H0Z"/>
    <path fill="url(#water)" d="M0 170H1600V330H0Z"/>
    <path stroke="#a3f1ff" strokeOpacity=".38" d="M0 170H1600"/>
    <g stroke="#99efff" strokeLinecap="round">
      {Array.from({length:84},(_,i)=>{
        const x=i*173%1600, y=175+(i*31%107);
        return <path key={i} d={`M${x} ${y}h${10+i*13%90}`} opacity={(285-y)/570}/>;
      })}
    </g>
  </svg>;
}

function Beacon() {
  // Mirror about the waterline at y=302, foreshortened by perspective.
  const mirror = "translate(0 302) scale(1 -.42) translate(0 -302)";
  return <svg className={styles.beacon} viewBox="0 0 800 410" aria-hidden="true">
    <defs>
      <linearGradient id="ice" x1=".1" y1="0" x2=".47" y2="1">
        <stop stopColor="#efffff"/><stop offset=".47" stopColor="#ace3fa"/>
        <stop offset=".94" stopColor="#53adcf"/><stop offset="1" stopColor="#85dded"/>
      </linearGradient>
      <linearGradient id="feather" x2=".35" y2="1">
        <stop stopColor="white"/><stop offset=".54" stopColor="#bcf9ff"/><stop offset="1" stopColor="#4bbada"/>
      </linearGradient>
      <linearGradient id="fade" x2="0" y2="1">
        <stop stopColor="white" stopOpacity=".57"/>
        <stop offset=".60" stopColor="white" stopOpacity=".31"/>
        <stop offset="1" stopColor="white" stopOpacity="0"/>
      </linearGradient>
      <mask id="reflection"><path fill="url(#fade)" d="M0 302H800V402H0Z"/></mask>
      <filter id="water-ripple" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".012 .12" numOctaves="2" result="waves"/>
        <feDisplacementMap in="SourceGraphic" in2="waves" scale="10" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <path id="four" fill="url(#ice)" fillRule="evenodd" d="M158 57h52v156h33v34h-33v48h-41v-48H41v-33Zm11 48-83 108h83Z"/>
      <g id="digits">
        <use href="#four"/><use href="#four" x="516"/>
        <circle cx="400" cy="175" r="127" fill="#0b3655" fillOpacity=".58" stroke="#9af6f5" strokeWidth="2"/>
        <circle cx="400" cy="175" r="120" fill="none" stroke="#adfaff" strokeOpacity=".38" strokeWidth="1"/>
        <circle cx="400" cy="175" r="131" fill="none" stroke="#afffff" strokeOpacity=".22"/>
      </g>
      <g id="lake-orbit">
        <circle cx="400" cy="175" r="127" stroke="#d2ffff" strokeWidth="3" strokeDasharray="56 742" strokeLinecap="round" fill="none"/>
        <circle cx="527" cy="175" r="4" fill="white"/>
      </g>
    </defs>
    <use href="#digits"/>
    <use href="#lake-orbit" className={styles.orbit}/>
    {/* Slight optical offset to balance the neck on the right. */}
    <g className={styles.swan}>
      <g id="lake-swan" transform="translate(238.85 74.76) scale(.34)" fill="url(#feather)">
        <path fillRule="evenodd" d="M618 33C600 35 577 62 549 59C455 43 448 151 491 218C522 271 603 330 605 401C609 460 552 497 509 500L514 474Q436 500 362 486C419 589 656 590 669 418C678 305 514 228 516 164C517 137 542 136 567 113Q613 69 620 38Z M527 90a10 10 0 1 0 20 0a10 10 0 1 0-20 0"/>
        <g className={styles.wing}>
          <path d="M514 500C582 453 572 386 481 333L247 205Q240 258 298 284L470 369Q526 397 528 429Q508 407 474 393L267 296Q260 344 317 365L473 426Q491 433 491 442L299 391Q306 449 387 454L519 469Q496 493 436 496L506 506Z"/>
        </g>
      </g>
    </g>
    <g mask="url(#reflection)">
      <g transform={mirror}>
        <use href="#digits" opacity=".72"/>
        <g filter="url(#water-ripple)">
          <use href="#lake-swan"/>
        </g>
      </g>
    </g>
    {/* Keep the moving light visible beyond the fade at the far edge of the orbit. */}
    <g transform={mirror} opacity=".64">
      <use href="#lake-orbit" className={styles.orbit}/>
    </g>
    <g className={styles.ripples} fill="none" stroke="#a0faff">
      <ellipse cx="400" cy="303" rx="86" ry="6"/>
      <ellipse cx="400" cy="303" rx="86" ry="6"/>
      <ellipse cx="400" cy="303" rx="86" ry="6"/>
    </g>
    <path d="M318 302Q400 305 482 302" fill="none" stroke="#c8ffff" strokeWidth="2"/>
  </svg>;
}

export default function NotFound() {
  return <main className={styles.page}>
    <header className={styles.header}>
      <Link href="/" className={styles.brand} aria-label="SYSNEY · Página inicial">
        <Image src="/sysney-cisne.svg" width={33} height={40} alt="" unoptimized/>
        SYSNEY
      </Link>
      <Link href="/contato" className={styles.contact}>Fale conosco <Arrow/></Link>
    </header>
    <div className={styles.center}>
      <div className={styles.scene} aria-hidden="true">
        <div className={styles.sky}/>
        <Lake/>
        <Beacon/>
      </div>
      <h1><span className={styles.srOnly}>Erro 404. </span>Esta página <em>bateu asas.</em></h1>
      <p>Não encontramos a página que você procurou. Confira o endereço ou escolha outro caminho.</p>
      <nav className={styles.links} aria-label="Outros caminhos">
        <Link className={styles.home} href="/"><Arrow back/> Voltar ao início</Link>
        <Link className={styles.more} href="/links">Explorar links <Arrow/></Link>
      </nav>
    </div>
  </main>;
}
