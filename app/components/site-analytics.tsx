"use client";

import Script from "next/script";
import { publicPages } from "@/lib/analytics-pages.generated";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function SiteAnalytics() {
  const pathname=usePathname();
  useEffect(()=>{window.dispatchEvent(new Event("sysney:navigation"));},[pathname]);
  if(pathname.startsWith("/admin") || pathname.startsWith("/cliente/")||pathname.startsWith("/api")||pathname.startsWith("/laboratorio")||pathname.startsWith("/design-system"))return null;
  return <Script id="sysney-site-analytics" src="/site-analytics.js" data-pages={publicPages.join(",")} strategy="afterInteractive" />;
}
