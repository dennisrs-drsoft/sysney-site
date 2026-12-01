import type { Metadata } from "next";
import SitesLab from "./sites-lab";

export const metadata: Metadata = {
  title: "Sites com IA e identidade própria | Laboratório SYSNEY",
  description: "Conheça uma nova experiência da SYSNEY: criação e remodelação de sites com IA, direção criativa e experiência em tecnologia para negócios.",
  robots: { index: false, follow: false },
};

export default function SitesLaboratoryPage() { return <SitesLab />; }
