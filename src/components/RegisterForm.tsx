"use client";
// ============================================================
// RegisterForm.tsx : le formulaire d'inscription.
// Il fonctionne exactement comme LoginForm (lire ses commentaires d'abord),
// avec simplement plus de champs et une autre fonction de validation.
//
// Deux sortes de comptes (prop `role`) :
//  - "freelancer" (réalise des tâches) : bouton "Continuer", puis la fenêtre
//    "Quiz test" annonce le petit test de compétences (maquette UPDATE).
//  - "client" (délègue des tâches) : bouton "S'inscrire", puis direction
//    la page "Déléguer une tâche".
// ============================================================

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { InfoModal, QuizIllustration } from "@/components/Modal";
import { TextField } from "@/components/TextField";
import { api, errorMessage } from "@/lib/api";
import { setSession } from "@/lib/session";
import type { Role } from "@/lib/types";
import { validateRegister, type RegisterErrors, type RegisterValues } from "@/lib/validation";
import styles from "./Form.module.css";

export function RegisterForm({ role }: { role: Role }) {
  const router = useRouter();
  // Tous les champs commencent vides. Les clés doivent être celles de RegisterValues.
  const [values, setValues] = useState<RegisterValues>({
    lastName: "",
    firstName: "",
    phone: "",
    email: "",
    profession: "",
    password: "",
  });
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  // true = la fenêtre "Quiz test" est affichée (prestataires seulement)
  const [quizOpen, setQuizOpen] = useState(false);

  // Une seule fonction pour les 6 champs : c'est l'attribut `name` de l'input
  // qui indique quel champ mettre à jour.
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    setValues({ ...values, [name]: value });
    setErrors({ ...errors, [name]: undefined });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newErrors = validateRegister(values);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    setServerError(null);
    try {
      // { ...values, role } = toutes les valeurs du formulaire + le type de compte
      const session = await api.register({ ...values, role });
      setSession(session);
      if (role === "freelancer") {
        setQuizOpen(true); // on annonce le test avant de continuer
      } else {
        router.push("/delegate");
      }
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      // finally : exécuté dans tous les cas, réussite ou erreur
      setLoading(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className={styles.form}>
        {/* Choix du type de compte : deux liens vers la même page avec ?role=… */}
        <nav aria-label="Type de compte" className={styles.roleSwitch}>
          <Link
            href="/register?role=client"
            replace
            aria-current={role === "client" ? "page" : undefined}
            className={role === "client" ? `${styles.roleOption} ${styles.roleActive}` : styles.roleOption}
          >
            Je délègue des tâches
          </Link>
          <Link
            href="/register"
            replace
            aria-current={role === "freelancer" ? "page" : undefined}
            className={role === "freelancer" ? `${styles.roleOption} ${styles.roleActive}` : styles.roleOption}
          >
            Je réalise des tâches
          </Link>
        </nav>

        {/* .row place Nom et Prénoms côte à côte sur les écrans assez larges. */}
        <div className={styles.row}>
          <TextField
            label="Nom"
            name="lastName"
            autoComplete="family-name"
            placeholder="Votre nom"
            value={values.lastName}
            onChange={handleChange}
            error={errors.lastName}
          />
          <TextField
            label="Prénoms"
            name="firstName"
            autoComplete="given-name"
            placeholder="Vos prénoms"
            value={values.firstName}
            onChange={handleChange}
            error={errors.firstName}
          />
        </div>

        {/* type="tel" / "email" : sur mobile, le clavier affiché s'adapte (chiffres, @…). */}
        <TextField
          label="Téléphone"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="ex. +229 01 00 00 00 00"
          value={values.phone}
          onChange={handleChange}
          error={errors.phone}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="ex. marie@exemple.com"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
        />
        <TextField
          label="Profession"
          name="profession"
          autoComplete="organization-title"
          placeholder="ex. Conception de site web"
          value={values.profession}
          onChange={handleChange}
          error={errors.profession}
        />
        <TextField
          label="Mot de passe"
          name="password"
          type="password"
          autoComplete="new-password" // "new" : le navigateur peut proposer un mot de passe fort
          placeholder="Choisissez un mot de passe"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />

        <div className={styles.actions}>
          <Button type="submit" disabled={loading}>
            {loading ? "Envoi…" : role === "client" ? "S'inscrire" : "Continuer"}
          </Button>
          {serverError && (
            <p role="alert" className={styles.serverError}>
              {serverError}
            </p>
          )}
          <p className={styles.hint}>
            Déjà inscrit ?{" "}
            <Link href="/login" className={styles.link}>
              Connectez-vous ici
            </Link>
          </p>
        </div>
      </form>

      {/* Fenêtre "Quiz test" (maquette UPDATE.png) */}
      <InfoModal
        open={quizOpen}
        onClose={() => router.push("/tasks")}
        illustration={<QuizIllustration />}
        title="Quiz test"
        text="Vous serez soumis à un petit test pour affirmer vos compétences"
      >
        <Button fullWidth onClick={() => router.push("/tasks")}>
          Okay
        </Button>
      </InfoModal>
    </>
  );
}
