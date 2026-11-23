"use client";
// ============================================================
// Modal.tsx : une fenêtre qui s'affiche par-dessus la page.
//
// On utilise la balise HTML <dialog> : le navigateur gère pour nous
// le fond grisé, la touche Échap et le blocage du reste de la page
// (on ne peut plus cliquer derrière). showModal() l'ouvre, close() la ferme.
//
// <InfoModal> est la version "illustration + titre + texte + boutons"
// des maquettes (Félicitation, Quiz test).
// ============================================================

import Image from "next/image";
import { useEffect, useId, useRef, type ReactNode } from "react";
import styles from "./Modal.module.css";

type ModalProps = {
  open: boolean;
  onClose: () => void; // appelé quand l'utilisateur ferme (Échap, clic à côté)
  labelledBy?: string; // id du titre, lu par les lecteurs d'écran
  children: ReactNode;
};

export function Modal({ open, onClose, labelledBy, children }: ModalProps) {
  // useRef donne accès à l'élément <dialog> réel, pour appeler showModal()/close().
  const ref = useRef<HTMLDialogElement>(null);

  // Synchronise l'état React (open) avec le <dialog> du navigateur.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={labelledBy}
      // "cancel" = touche Échap. On laisse le parent décider de fermer.
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // Un clic sur le fond grisé (en dehors de la carte) ferme la fenêtre.
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className={styles.card}>{children}</div>
    </dialog>
  );
}

type InfoModalProps = {
  open: boolean;
  onClose: () => void;
  illustration: ReactNode; // une image ou un dessin SVG
  title: string;
  text: string;
  children: ReactNode; // les boutons
};

export function InfoModal({ open, onClose, illustration, title, text, children }: InfoModalProps) {
  // useId fabrique un identifiant unique, pour relier la fenêtre à son titre.
  const titleId = useId();
  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId}>
      <div className={styles.illustration}>{illustration}</div>
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      <p className={styles.text}>{text}</p>
      <div className={styles.actions}>{children}</div>
    </Modal>
  );
}

// --- Les trois illustrations des maquettes ---

export function MedalIllustration() {
  return <Image src="/images/modales/medaille.png" alt="" width={220} height={219} />;
}

export function QuizIllustration() {
  return <Image src="/images/modales/quiz.png" alt="" width={220} height={221} />;
}

// Grande coche verte entourée d'étoiles jaunes (dessinée en SVG).
export function SuccessIllustration() {
  return (
    <svg width="240" height="220" viewBox="0 0 240 220" aria-hidden="true">
      <circle cx="120" cy="110" r="100" fill="#f9f9f9" />
      <path d="M78 108l30 30 58-58" fill="none" stroke="var(--color-check)" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 40l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="var(--color-star)" />
      <path d="M212 102l4 9 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1z" fill="var(--color-star)" />
      <path d="M33 166l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="var(--color-star)" />
    </svg>
  );
}
