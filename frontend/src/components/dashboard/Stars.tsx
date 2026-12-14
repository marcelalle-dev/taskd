// ============================================================
// Stars.tsx : affiche une note sur 5 avec des étoiles jaunes
// (pleines pour la note, vides pour le reste).
// ============================================================

import { StarIcon } from "@/components/Icons";

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  const rounded = Math.round(value);
  return (
    // role="img" + aria-label : lu "Note : 4 sur 5" au lieu de 5 icônes muettes
    <span role="img" aria-label={`Note : ${rounded} sur 5`} style={{ display: "inline-flex", gap: 2, color: "var(--color-star)" }}>
      {/* [1, 2, 3, 4, 5] : une étoile par position */}
      {[1, 2, 3, 4, 5].map((position) => (
        <StarIcon key={position} size={size} filled={position <= rounded} />
      ))}
    </span>
  );
}
