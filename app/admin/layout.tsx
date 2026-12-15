import type { Metadata } from "next";
import {DialogosAdmin} from "./dialogos-admin";
import {ProvedorLeitorDocumentos} from "../design-system/leitor-documentos";
import styles from "./admin-theme.module.css";

export const metadata: Metadata = {
  title: "Administração financeira",
  description: "Área administrativa privada da SYSNEY e da DRSOFT.",
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
};

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <div className={styles.scope}><DialogosAdmin><ProvedorLeitorDocumentos>{children}</ProvedorLeitorDocumentos></DialogosAdmin></div>;
}
