// ============================================================
// layout.tsx : l'enveloppe commune à TOUTES les pages du site.
// Next.js l'utilise automatiquement : chaque page est affichée
// à l'intérieur de ce composant, à la place de {children}.
// ============================================================

// `type Metadata` : la forme attendue pour décrire la page (titre, description…).
// Le mot `type` signifie qu'on importe seulement une définition TypeScript, pas du code.
import type { Metadata } from "next";
import type { ReactNode } from "react";
// Next sait télécharger une police Google et l'intégrer au site sans requête externe.
import { Archivo, Montserrat } from "next/font/google";
// Les styles globaux (couleurs, police, reset) s'appliquent à tout le site.
import "./globals.css";

// On prépare la police Montserrat.
// `variable` crée une variable CSS (--font-montserrat) qu'on réutilise dans globals.css.
// `weight` liste les graisses dont on a besoin (400 = normal, 700 = gras…).
const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

// Archivo : la police des boutons et du menu sur la maquette.
// Sans `weight`, Next charge la version "variable" qui contient toutes les graisses.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
});

// Informations affichées dans l'onglet du navigateur et lues par Google.
// `default` : titre quand une page n'en précise pas.
// `template` : si une page dit title = "Connexion", l'onglet affichera "Connexion · TaskD".
export const metadata: Metadata = {
  title: { default: "TaskD", template: "%s · TaskD" },
  description: "Déléguez facilement les tâches n'importe quand et n'importe où",
};

// `children` = le contenu de la page en cours (login, register…).
// ReactNode = "n'importe quoi que React sait afficher".
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // lang="fr" aide les lecteurs d'écran et les correcteurs orthographiques.
    // className={montserrat.variable} rend la variable CSS de la police disponible partout.
    <html lang="fr" className={`${montserrat.variable} ${archivo.variable}`}>
      <body>{children}</body>
    </html>
  );
}
