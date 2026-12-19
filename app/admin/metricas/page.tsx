import type { Metadata } from "next";
import AnalyticsDashboard from "./analytics-dashboard";

export const metadata: Metadata = { title: "Audiência do site | SYSNEY", robots: { index: false, follow: false } };

export default function AnalyticsPage() {
  return <AnalyticsDashboard />;
}
