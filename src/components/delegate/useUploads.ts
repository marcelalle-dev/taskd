"use client";
// ============================================================
// useUploads.ts : gère la liste des pièces jointes de l'assistant.
//  - vérifie chaque fichier (format, taille) avec validateAttachment
//  - lance l'envoi et suit sa progression (la barre bleue de la maquette)
//  - permet de retirer un fichier (la croix rouge)
//
// C'est un "hook" personnalisé : une fonction qui commence par "use"
// et regroupe de l'état React réutilisable. TaskWizard l'appelle une
// fois, pour que la liste survive quand on change d'étape.
// ============================================================

import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage, newId } from "@/lib/api";
import type { Attachment } from "@/lib/types";
import { validateAttachment } from "@/lib/validation";

export type UploadItem = {
  id: string;
  file: File;
  previewUrl: string | null; // aperçu pour les images, null pour les documents
  progress: number; // 0 à 100
  attachment: Attachment | null; // rempli quand l'envoi est terminé
  error: string | null;
};

export function useUploads() {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [rejected, setRejected] = useState<string[]>([]); // messages des fichiers refusés

  // Modifie UN élément de la liste (s'il existe encore : il a pu être retiré entre-temps).
  const update = useCallback((id: string, changes: Partial<UploadItem>) => {
    setItems((list) => list.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }, []);

  function addFiles(files: FileList | File[]) {
    const accepted: UploadItem[] = [];
    const errors: string[] = [];

    for (const file of Array.from(files)) {
      const problem = validateAttachment(file);
      if (problem) {
        errors.push(problem);
        continue; // on passe au fichier suivant
      }
      accepted.push({
        id: newId(),
        file,
        // URL.createObjectURL fabrique une adresse temporaire pour afficher le fichier local
        previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
        progress: 0,
        attachment: null,
        error: null,
      });
    }

    setRejected(errors);
    setItems((list) => [...list, ...accepted]);

    // On lance les envois en parallèle, sans attendre (pas de await ici).
    for (const item of accepted) {
      api
        .uploadAttachment(item.file, (progress) => update(item.id, { progress }))
        .then((attachment) => update(item.id, { attachment, progress: 100 }))
        .catch((error) => update(item.id, { error: errorMessage(error) }));
    }
  }

  function remove(id: string) {
    setItems((list) => {
      const item = list.find((i) => i.id === id);
      // On libère la mémoire occupée par l'aperçu.
      if (item?.previewUrl) URL.revokeObjectURL(item.previewUrl);
      return list.filter((i) => i.id !== id);
    });
  }

  function reset() {
    items.forEach((item) => item.previewUrl && URL.revokeObjectURL(item.previewUrl));
    setItems([]);
    setRejected([]);
  }

  // Quand le composant disparaît (changement de page), on libère tous les aperçus.
  // itemsRef garde la dernière liste connue, lisible depuis le "nettoyage" final.
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(
    () => () => itemsRef.current.forEach((item) => item.previewUrl && URL.revokeObjectURL(item.previewUrl)),
    [],
  );

  const uploading = items.some((item) => !item.attachment && !item.error);
  // Seuls les fichiers bien arrivés partent avec la tâche.
  const attachments = items.flatMap((item) => (item.attachment ? [item.attachment] : []));

  return { items, rejected, uploading, attachments, addFiles, remove, reset };
}
