import type { Metadata } from "next";
import SitesLab from "../laboratorio/sites-com-ia/sites-lab";

const title = "Criação de sites e planos | SYSNEY";
const description = "Compare mini-sites, landing pages, sites institucionais e experiências digitais da SYSNEY. Conheça o portfólio e as opções de acompanhamento mensal.";
const canonical = "https://www.sysney.com/criacao-de-sites";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical },
  openGraph: { title, description, url: canonical },
};

export default function SitesPage() {
  return <SitesLab />;
}
