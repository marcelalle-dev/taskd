"use client";
// ============================================================
// useUploads.ts : gère la liste des pièces jointes de l'assistant.
//  - vérifie chaque fichier (format, taille, 10 fichiers / 250 Mo par tâche)
//  - l'envoie à POST /tasks/{task_id}/attachments (un fichier par requête)
//    et suit sa progression
//  - le retire (DELETE /tasks/{task_id}/attachments/{id})
//
// La tâche doit déjà exister (créée à l'étape 1) : on a besoin de son id.
// ============================================================

import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Attachment } from "@/lib/types";
import { MAX_FILES_PER_TASK, MAX_TOTAL_SIZE, validateAttachment } from "@/lib/validation";

export type UploadItem = {
  id: string; // identifiant local (ou id de la pièce jointe déjà enregistrée)
  name: string;
  size: number;
  previewUrl: string | null; // aperçu pour les images locales, null sinon
  progress: number; // 0 à 100
  attachment: Attachment | null; // rempli quand l'envoi est terminé
  error: string | null;
};

const localId = () => `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function useUploads(taskId: string | null, initial: Attachment[] = []) {
  const [items, setItems] = useState<UploadItem[]>(() =>
    initial.map((a) => ({ id: a.id, name: a.name, size: a.size, previewUrl: null, progress: 100, attachment: a, error: null })),
  );
  const [rejected, setRejected] = useState<string[]>([]);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const update = useCallback((id: string, changes: Partial<UploadItem>) => {
    setItems((list) => list.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }, []);

  function addFiles(files: FileList | File[]) {
    if (!taskId) return;
    const accepted: { item: UploadItem; file: File }[] = [];
    const errors: string[] = [];
    // On compte ce qui est déjà là (hors fichiers en erreur).
    const kept = items.filter((i) => !i.error);
    let count = kept.length;
    let total = kept.reduce((sum, i) => sum + i.size, 0);

    for (const file of Array.from(files)) {
      const problem = validateAttachment(file);
      if (problem) {
        errors.push(problem);
        continue;
      }
      if (count + 1 > MAX_FILES_PER_TASK) {
        errors.push(`« ${file.name} » : 10 fichiers maximum par tâche.`);
        continue;
      }
      if (total + file.size > MAX_TOTAL_SIZE) {
        errors.push(`« ${file.name} » : 250 Mo maximum au total par tâche.`);
        continue;
      }
      count += 1;
      total += file.size;
      accepted.push({
        file,
        item: {
          id: localId(),
          name: file.name,
          size: file.size,
          previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
          progress: 0,
          attachment: null,
          error: null,
        },
      });
    }

    setRejected(errors);
    setItems((list) => [...list, ...accepted.map((a) => a.item)]);

    // Envois en parallèle, sans attendre (pas de await ici).
    for (const { item, file } of accepted) {
      api
        .uploadAttachment(taskId, file, (progress) => update(item.id, { progress }))
        .then((attachment) => update(item.id, { attachment, progress: 100 }))
        .catch((error) => update(item.id, { error: errorMessage(error) }));
    }
  }

  async function remove(id: string) {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    setRemoveError(null);
    // Déjà enregistrée côté serveur : on la supprime d'abord là-bas.
    if (item.attachment && taskId) {
      try {
        await api.deleteAttachment(taskId, item.attachment.id);
      } catch (error) {
        setRemoveError(errorMessage(error));
        return;
      }
    }
    if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    setItems((list) => list.filter((i) => i.id !== id));
  }

  // Quand le composant disparaît, on libère tous les aperçus.
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(
    () => () => itemsRef.current.forEach((item) => item.previewUrl && URL.revokeObjectURL(item.previewUrl)),
    [],
  );

  const uploading = items.some((item) => !item.attachment && !item.error);

  return { items, rejected, removeError, uploading, addFiles, remove };
}
