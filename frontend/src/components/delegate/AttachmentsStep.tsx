"use client";
// ============================================================
// AttachmentsStep.tsx : étape "Pièces jointes" (maquette "MacBook Pro - 6").
//  - à gauche : zone où glisser-déposer les fichiers, ou bouton "Ajouter un fichier"
//  - à droite : la liste des fichiers avec barre de progression et croix rouge
// Chaque fichier est envoyé à POST /tasks/{task_id}/attachments dès qu'il est ajouté.
// ============================================================

import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { CloseSquareIcon, FileIcon } from "@/components/Icons";
import { formatFileSize } from "@/lib/format";
import { ALLOWED_EXTENSIONS } from "@/lib/validation";
import type { useUploads } from "./useUploads";
import styles from "./wizard.module.css";

type AttachmentsStepProps = {
  uploads: ReturnType<typeof useUploads>; // l'objet renvoyé par le hook useUploads
  nav: ReactNode; // les boutons Précédent / Suivant
};

export function AttachmentsStep({ uploads, nav }: AttachmentsStepProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false); // un fichier survole la zone ?

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault(); // sinon le navigateur ouvre le fichier à la place de la page
    setDragging(false);
    uploads.addFiles(event.dataTransfer.files);
  }

  return (
    <>
      <div
        className={`${styles.left} ${styles.dropzone} ${dragging ? styles.dragging : ""}`}
        // onDragOver doit appeler preventDefault() pour AUTORISER le dépôt
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <p className={styles.dropTitle}>Glisser déposer les images et/ou documents</p>
        <p className={styles.dropFormats}>format : jpg, png, pdf, docx, ppt, pptx · 50 Mo max par fichier · 10 fichiers max</p>
        <p className={styles.or}>
          <span>OU</span>
        </p>
        {/* Le vrai <input type="file"> est caché ; le bouton bleu le déclenche. */}
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(",")}
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            if (event.target.files) uploads.addFiles(event.target.files);
            event.target.value = ""; // permet de re-choisir le même fichier
          }}
        />
        <Button type="button" fullWidth onClick={() => inputRef.current?.click()} className={styles.addFile}>
          Ajouter un fichier
        </Button>

        {uploads.rejected.length > 0 && (
          <ul role="alert" className={styles.rejected}>
            {uploads.rejected.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        )}
      </div>

      <div className={styles.right}>
        {uploads.removeError && (
          <p role="alert" className={styles.fileError}>
            {uploads.removeError}
          </p>
        )}
        {uploads.items.length === 0 ? (
          <p className={styles.empty}>
            Aucune pièce jointe pour l&apos;instant. Elles sont facultatives : vous pouvez passer à l&apos;étape suivante.
          </p>
        ) : (
          <ul className={styles.fileList}>
            {uploads.items.map((item) => (
              <li key={item.id} className={styles.fileCard}>
                {item.previewUrl ? (
                  // Aperçu d'un fichier local (adresse "blob:") : next/image ne sait pas
                  // l'optimiser, on utilise donc une simple balise <img>.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.previewUrl} alt="" className={styles.thumb} />
                ) : (
                  <span className={`${styles.thumb} ${styles.thumbDoc}`}>
                    <FileIcon size={36} />
                  </span>
                )}
                <div className={styles.fileInfo}>
                  <p className={styles.fileName}>{item.name}</p>
                  <p className={styles.fileSize}>{formatFileSize(item.size)}</p>
                  {item.error ? (
                    <p className={styles.fileError}>{item.error}</p>
                  ) : (
                    // role="progressbar" + aria-valuenow : la progression est annoncée
                    <div
                      className={styles.progress}
                      role="progressbar"
                      aria-label={`Envoi de ${item.name}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={item.progress}
                    >
                      <span style={{ width: `${item.progress}%` }} />
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className={styles.remove}
                  onClick={() => uploads.remove(item.id)}
                  aria-label={`Retirer ${item.name}`}
                >
                  <CloseSquareIcon size={26} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {nav}
      </div>
    </>
  );
}
