"use client";
// ============================================================
// Testimonials.tsx : "Nos utilisateurs disent", avec les flèches
// ‹ › de la maquette pour faire défiler les cartes.
// La rangée défile horizontalement (scroll) ; les flèches la font
// avancer d'une carte. Au doigt sur mobile, on peut aussi glisser.
// ============================================================

import Image from "next/image";
import { useRef } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/Icons";
import styles from "./Testimonials.module.css";

const TEXT = "Recevez des tâches rapides à réaliser et gagnez en ressources financières autant que vous voulez";

const TESTIMONIALS = [
  { name: "Marc Tayson", role: "Ingénieur en informatique", photo: "/images/accueil/temoin-marc.jpg", text: TEXT },
  { name: "Ella TOKO", role: "Gestionnaire d'entreprises", photo: "/images/accueil/temoin-ella.jpg", text: TEXT },
  { name: "Marc Tayson", role: "Ingénieur en informatique", photo: "/images/accueil/temoin-marc.jpg", text: TEXT },
];

export function Testimonials() {
  const trackRef = useRef<HTMLUListElement>(null);

  // direction = -1 (gauche) ou 1 (droite) : on défile de la largeur d'une carte.
  function scrollBy(direction: -1 | 1) {
    const track = trackRef.current;
    const card = track?.firstElementChild as HTMLElement | null;
    if (!track || !card) return;
    track.scrollBy({ left: direction * (card.offsetWidth + 24), behavior: "smooth" });
  }

  return (
    <>
      <div className={styles.head}>
        <h2 className={styles.title}>Nos utilisateurs disent</h2>
        <div className={styles.arrows}>
          <button type="button" onClick={() => scrollBy(-1)} aria-label="Témoignage précédent">
            <ChevronLeftIcon size={18} />
          </button>
          <button type="button" onClick={() => scrollBy(1)} aria-label="Témoignage suivant">
            <ChevronRightIcon size={18} />
          </button>
        </div>
      </div>

      <ul ref={trackRef} className={styles.track}>
        {TESTIMONIALS.map((item, index) => (
          <li key={index} className={styles.card}>
            <Image src={item.photo} alt="" width={200} height={200} className={styles.photo} />
            <div>
              <p className={styles.name}>{item.name}</p>
              <p className={styles.role}>{item.role}</p>
              <p className={styles.text}>{item.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
