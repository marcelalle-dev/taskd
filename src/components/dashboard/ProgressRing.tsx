// ============================================================
// ProgressRing.tsx : l'anneau "65% quiz" de la maquette.
// Dessiné en SVG : un cercle gris (le rail) et un arc coloré par-dessus.
// L'arc est bleu, et sa dernière partie jaune, comme sur la maquette.
//
// Astuce : un cercle SVG a un contour en pointillés réglable
// (stroke-dasharray). Un seul "trait" de la bonne longueur suivi d'un
// grand "vide" dessine un arc qui représente le pourcentage.
// ============================================================

import styles from "./ProgressRing.module.css";

const SIZE = 170;
const STROKE = 14;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS; // longueur totale du cercle

export function ProgressRing({ value, label }: { value: number; label: string }) {
  const percent = Math.max(0, Math.min(100, value)); // on borne entre 0 et 100
  const total = (percent / 100) * CIRCUMFERENCE; // longueur de l'arc complet
  const yellow = total * 0.3; // les 30 % de fin de l'arc sont jaunes
  const blue = total - yellow;

  return (
    <div className={styles.ring} role="img" aria-label={`${percent} % de réussite au ${label}`}>
      {/* rotate(-90) : l'arc commence en haut (midi) au lieu de 3 heures */}
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
        <g transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`} fill="none" strokeWidth={STROKE} strokeLinecap="round">
          <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke="#f5f5f5" />
          {/* partie jaune : dessinée sur toute la longueur, puis recouverte par le bleu */}
          {percent > 0 && (
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              stroke="var(--color-star)"
              strokeDasharray={`${total} ${CIRCUMFERENCE}`}
            />
          )}
          {blue > 0 && (
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              stroke="var(--color-primary)"
              strokeDasharray={`${blue} ${CIRCUMFERENCE}`}
            />
          )}
        </g>
      </svg>
      <div className={styles.center}>
        <strong>{percent}%</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}
