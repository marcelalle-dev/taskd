"use client";
// ============================================================
// RegisterForm.tsx : le formulaire d'inscription (POST /auth/register).
// Il fonctionne comme LoginForm, avec plus de champs.
//
// Deux sortes de comptes (prop `role`, valeurs du contrat) :
//  - "collaborator" (réalise des tâches) : bouton "Continuer", puis la
//    fenêtre "Quiz test" annonce le test de compétences.
//  - "delegator" (délègue des tâches) : bouton "S'inscrire", puis
//    direction la page "Déléguer une tâche".
//
// Le serveur crée le compte, pose le cookie de session et envoie
// l'email de confirmation. Le username est généré par le serveur.
// ============================================================

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { InfoModal, QuizIllustration } from "@/components/Modal";
import { TextField } from "@/components/TextField";
import { api, errorMessage, fieldErrors } from "@/lib/api";
import { setUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { validateRegister, type RegisterErrors, type RegisterValues } from "@/lib/validation";
import styles from "./Form.module.css";

export function RegisterForm({ role }: { role: Role }) {
  const router = useRouter();
  // Les clés sont les noms de champs de l'API (RegisterRequest).
  const [values, setValues] = useState<RegisterValues>({
    last_name: "",
    first_name: "",
    phone_number: "",
    email: "",
    profession: "",
    password: "",
    accept_cgu: false,
  });
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);

  // Une seule fonction pour tous les champs ; la case à cocher lit `checked`.
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value, type, checked } = event.target;
    setValues({ ...values, [name]: type === "checkbox" ? checked : value });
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
      const user = await api.register({
        ...values,
        role,
        last_name: values.last_name.trim(),
        first_name: values.first_name.trim(),
        phone_number: values.phone_number.replace(/\s/g, ""), // "+229 97 00 00 00" -> "+22997000000"
        email: values.email.trim(),
        profession: values.profession.trim(),
      });
      setUser(user); // le cookie de session a été posé par le serveur
      if (role === "collaborator") setQuizOpen(true);
      else router.push("/delegate");
    } catch (error) {
      // 422 : erreurs par champ (error.details) affichées sous chaque champ.
      setErrors(fieldErrors(error) as RegisterErrors);
      setServerError(errorMessage(error)); // ex. EMAIL_ALREADY_USED (409)
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className={styles.form}>
        <nav aria-label="Type de compte" className={styles.roleSwitch}>
          <Link
            href="/register?role=delegator"
            replace
            aria-current={role === "delegator" ? "page" : undefined}
            className={role === "delegator" ? `${styles.roleOption} ${styles.roleActive}` : styles.roleOption}
          >
            Je délègue des tâches
          </Link>
          <Link
            href="/register"
            replace
            aria-current={role === "collaborator" ? "page" : undefined}
            className={role === "collaborator" ? `${styles.roleOption} ${styles.roleActive}` : styles.roleOption}
          >
            Je réalise des tâches
          </Link>
        </nav>

        <div className={styles.row}>
          <TextField
            label="Nom"
            name="last_name"
            autoComplete="family-name"
            placeholder="Votre nom"
            value={values.last_name}
            onChange={handleChange}
            error={errors.last_name}
          />
          <TextField
            label="Prénoms"
            name="first_name"
            autoComplete="given-name"
            placeholder="Vos prénoms"
            value={values.first_name}
            onChange={handleChange}
            error={errors.first_name}
          />
        </div>

        <TextField
          label="Téléphone (format international)"
          name="phone_number"
          type="tel"
          autoComplete="tel"
          placeholder="ex. +22997000000"
          value={values.phone_number}
          onChange={handleChange}
          error={errors.phone_number}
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
          label="Mot de passe (8 caractères min., une lettre et un chiffre)"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="Choisissez un mot de passe"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />

        <label className={styles.checkbox}>
          <input
            type="checkbox"
            name="accept_cgu"
            checked={values.accept_cgu}
            onChange={handleChange}
            aria-invalid={errors.accept_cgu ? true : undefined}
            aria-describedby={errors.accept_cgu ? "accept_cgu-error" : undefined}
          />
          <span>J&apos;accepte les conditions générales d&apos;utilisation</span>
        </label>
        {errors.accept_cgu && (
          <p id="accept_cgu-error" className={styles.checkboxError}>
            {errors.accept_cgu}
          </p>
        )}

        <div className={styles.actions}>
          <Button type="submit" disabled={loading}>
            {loading ? "Envoi…" : role === "delegator" ? "S'inscrire" : "Continuer"}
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

      <InfoModal
        open={quizOpen}
        onClose={() => router.push("/profile")}
        illustration={<QuizIllustration />}
        title="Quiz test"
        text="Complétez votre profil : certaines tâches vous soumettront à un petit test pour affirmer vos compétences"
      >
        <Button fullWidth onClick={() => router.push("/profile")}>
          Okay
        </Button>
      </InfoModal>
    </>
  );
}
