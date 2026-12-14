// ============================================================
// Logo.tsx : le logo "TaskD", cliquable, qui ramène à l'accueil.
// `light` = version blanche, pour les fonds sombres (pied de page).
// ============================================================

import Image from "next/image";
import Link from "next/link";

export function Logo({ light = false, height = 34 }: { light?: boolean; height?: number }) {
  // Les deux fichiers n'ont pas tout à fait les mêmes proportions :
  // on calcule la largeur pour garder la forme exacte du logo.
  const ratio = light ? 369 / 124 : 310 / 104;
  return (
    <Link href="/" aria-label="TaskD, retour à l'accueil" style={{ display: "inline-flex" }}>
      <Image
        src={light ? "/logo/taskd-blanc.png" : "/logo/taskd.png"}
        alt="TaskD"
        width={Math.round(height * ratio)}
        height={height}
        priority
      />
    </Link>
  );
}
