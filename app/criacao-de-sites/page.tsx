import type { Metadata } from "next";
import SitesLab from "../laboratorio/sites-com-ia/sites-lab";

const title = "Criação de sites com IA | SYSNEY";
const description = "Crie ou remodele seu site com IA, direção criativa e revisão humana. Conheça os projetos e planos da SYSNEY.";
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
