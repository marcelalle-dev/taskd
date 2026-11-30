"use client";
// ============================================================
// LoginForm.tsx : le formulaire de connexion (POST /auth/login).
//
// "use client" (obligatoirement en première ligne) : ce composant s'exécute
// dans le navigateur, car il garde un état (ce qui est tapé) et réagit aux
// événements (saisie, envoi).
//
// En cas de succès, le serveur pose le cookie HttpOnly `taskd_session`
// et renvoie l'utilisateur : on le range dans la session EN MÉMOIRE.
// ============================================================

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { api, errorMessage } from "@/lib/api";
import { safeRedirect } from "@/lib/format";
import { getSessionState, setUser } from "@/lib/session";
import { validateLogin, type LoginErrors, type LoginValues } from "@/lib/validation";
import styles from "./Form.module.css";

// redirectTo : la page à ouvrir après la connexion (ex. "/delegate").
export function LoginForm({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();
  const [values, setValues] = useState<LoginValues>({ identifier: "", password: "" });
  const [errors, setErrors] = useState<LoginErrors>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    setValues({ ...values, [name]: value });
    setErrors({ ...errors, [name]: undefined });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newErrors = validateLogin(values);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    setServerError(null);
    try {
      const user = await api.login(values.identifier.trim(), values.password);
      setUser(user); // la barre du haut se met à jour toute seule
      // Page d'accueil selon le rôle actif, sauf si une page précise était demandée.
      const home = getSessionState().activeRole === "delegator" ? "/dashboard/offers" : "/tasks";
      router.push(safeRedirect(redirectTo, home));
    } catch (error) {
      // INVALID_CREDENTIALS, ACCOUNT_LOCKED (avec délai), ACCOUNT_SUSPENDED…
      setServerError(errorMessage(error));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={styles.form}>
      <TextField
        label="Nom d'utilisateur ou email"
        name="identifier"
        autoComplete="username"
        placeholder="ex. marie@exemple.com"
        value={values.identifier}
        onChange={handleChange}
        error={errors.identifier}
      />
      <TextField
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="current-password"
        placeholder="Votre mot de passe"
        value={values.password}
        onChange={handleChange}
        error={errors.password}
      />

      <div className={styles.actions}>
        <Button type="submit" disabled={loading}>
          {loading ? "Connexion…" : "Se connecter"}
        </Button>

        {serverError && (
          <p role="alert" className={styles.serverError}>
            {serverError}
          </p>
        )}

        <p className={styles.hint}>
          Pas encore inscrit ?{" "}
          <Link href="/register" className={styles.link}>
            Inscrivez-vous ici
          </Link>
        </p>
      </div>
    </form>
  );
}
