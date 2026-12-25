import type { Metadata } from "next";
import AnalyticsDashboard from "@/app/admin/metricas/analytics-dashboard";

export const metadata: Metadata = {
  title: { absolute: "Audiência do meu site | SYSNEY" },
  description: "Acompanhe as visitas, as páginas mais acessadas e os contatos do seu site.",
  robots: { index: false, follow: false, nocache: true },
  alternates: { canonical: null },
};

export default function ClientAudiencePage() {
  return <AnalyticsDashboard client />;
}
