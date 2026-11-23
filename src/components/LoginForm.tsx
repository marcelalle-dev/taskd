"use client";
// ============================================================
// LoginForm.tsx : le formulaire de connexion.
//
// "use client" (obligatoirement en première ligne) : ce composant s'exécute
// dans le navigateur, car il garde un état (ce qui est tapé) et réagit aux
// événements (saisie, envoi). Sans cette ligne, Next l'exécuterait seulement
// côté serveur et useState ne fonctionnerait pas.
// ============================================================

import Link from "next/link";
// useRouter : permet de changer de page depuis le code (après la connexion).
import { useRouter } from "next/navigation";
// useState : permet à un composant de "se souvenir" d'une valeur et de se
// réafficher quand elle change. ChangeEvent / FormEvent : types des événements.
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { api, errorMessage } from "@/lib/api";
import { safeRedirect } from "@/lib/format";
import { setSession } from "@/lib/session";
import { validateLogin, type LoginErrors, type LoginValues } from "@/lib/validation";
// Les styles sont partagés avec RegisterForm (même fichier CSS).
import styles from "./Form.module.css";

// redirectTo : la page à ouvrir après la connexion (ex. "/delegate"),
// transmise par la page /login quand on y a été renvoyé.
export function LoginForm({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();

  // --- Les "états" du formulaire -----------------------------------------
  // useState(valeurInitiale) renvoie [valeurActuelle, fonctionPourLaChanger].

  // 1. Ce que l'utilisateur a tapé dans chaque champ.
  const [values, setValues] = useState<LoginValues>({ identifier: "", password: "" });
  // 2. Les messages d'erreur à afficher sous les champs (vide au départ).
  const [errors, setErrors] = useState<LoginErrors>({});
  // 3. true pendant l'attente de la réponse du serveur (bouton désactivé).
  const [loading, setLoading] = useState(false);
  // 4. Erreur renvoyée par le serveur (ex. "mot de passe incorrect").
  const [serverError, setServerError] = useState<string | null>(null);

  // --- Appelé à CHAQUE frappe dans n'importe quel champ ------------------
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    // event.target = l'<input> modifié. On récupère son attribut name ("identifier"
    // ou "password") et sa nouvelle valeur.
    const { name, value } = event.target;
    // { ...values } recopie l'objet, puis [name]: value remplace UN champ.
    setValues({ ...values, [name]: value });
    // On efface l'erreur du champ qu'on vient de modifier (les autres restent).
    setErrors({ ...errors, [name]: undefined });
  }

  // --- Appelé quand on clique sur le bouton ou qu'on appuie sur Entrée ---
  // `async` : la fonction attend la réponse du serveur avec `await`.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Par défaut, un formulaire HTML recharge la page : on l'en empêche.
    event.preventDefault();
    const newErrors = validateLogin(values);
    setErrors(newErrors);
    // Object.keys(obj) = liste des clés de l'objet. Au moins 1 clé = au moins 1 erreur.
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    setServerError(null);
    try {
      const session = await api.login(values.identifier, values.password);
      setSession(session); // la barre du haut se met à jour toute seule
      // Page par défaut selon le type de compte, sauf si une page était demandée.
      const home = session.user.role === "client" ? "/dashboard/offers" : "/tasks";
      router.push(safeRedirect(redirectTo, home));
    } catch (error) {
      setServerError(errorMessage(error));
      setLoading(false);
    }
  }

  return (
    // noValidate : on désactive les messages d'erreur du navigateur,
    // puisqu'on gère nous-mêmes la validation (messages en français, même style partout).
    <form onSubmit={handleSubmit} noValidate className={styles.form}>
      <TextField
        label="Nom d'utilisateur ou email"
        name="identifier" // doit correspondre à une clé de LoginValues
        autoComplete="username" // aide le navigateur à proposer l'identifiant enregistré
        placeholder="ex. marie@exemple.com"
        value={values.identifier} // le champ affiche la valeur de l'état
        onChange={handleChange} // et toute frappe met l'état à jour
        error={errors.identifier}
      />
      <TextField
        label="Mot de passe"
        name="password"
        type="password" // masque les caractères
        autoComplete="current-password"
        placeholder="Votre mot de passe"
        value={values.password}
        onChange={handleChange}
        error={errors.password}
      />

      <div className={styles.actions}>
        {/* type="submit" : cliquer déclenche l'événement onSubmit du <form>. */}
        <Button type="submit" disabled={loading}>
          {loading ? "Connexion…" : "Se connecter"}
        </Button>

        {/* role="alert" : le message est lu immédiatement par les lecteurs d'écran. */}
        {serverError && (
          <p role="alert" className={styles.serverError}>
            {serverError}
          </p>
        )}

        {/* {" "} force un espace entre le texte et le lien (sinon JSX le supprime). */}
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
