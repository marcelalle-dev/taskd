"use client";
// ============================================================
// RegisterForm.tsx : le formulaire d'inscription.
// Il fonctionne exactement comme LoginForm (lire ses commentaires d'abord),
// avec simplement plus de champs et une autre fonction de validation.
// ============================================================

import Link from "next/link";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { validateRegister, type RegisterErrors, type RegisterValues } from "@/lib/validation";
import styles from "./Form.module.css";

export function RegisterForm() {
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
  const [submitted, setSubmitted] = useState(false);

  // Une seule fonction pour les 6 champs : c'est l'attribut `name` de l'input
  // qui indique quel champ mettre à jour.
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    setValues({ ...values, [name]: value });
    setErrors({ ...errors, [name]: undefined });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newErrors = validateRegister(values);
    setErrors(newErrors);
    if (Object.keys(newErrors).length === 0) {
      setSubmitted(true);
      // Plus tard : envoyer `values` à l'API ici.
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={styles.form}>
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
        <Button type="submit">Continuer</Button>
        {submitted && (
          <p role="status" className={styles.status}>
            Formulaire valide. L&apos;inscription sera branchée à l&apos;API ensuite.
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
  );
}
