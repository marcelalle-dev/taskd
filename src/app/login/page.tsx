// ============================================================
// Page "/login" (le dossier s'appelle "login", donc l'URL est /login).
// Elle ne contient presque rien : elle assemble deux composants.
// ============================================================

import type { Metadata } from "next";
// "@/..." est un raccourci vers le dossier src/ (défini dans tsconfig.json).
// Ça évite d'écrire "../../components/AuthShell".
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/LoginForm";

// Titre de l'onglet : grâce au template du layout, il devient "Connexion · TaskD".
export const metadata: Metadata = { title: "Connexion" };

// ?redirect=/delegate : la page à rouvrir après la connexion
// (ajouté automatiquement quand on tente d'ouvrir une page réservée).
// Avec Next.js 16, searchParams est une Promise : on l'attend avec `await`.
type LoginPageProps = {
  searchParams: Promise<{ redirect?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { redirect } = await searchParams;
  return (
    // AuthShell dessine le cadre (titre, sous-titre, illustration, carte blanche).
    // Ce qu'on met ENTRE <AuthShell> et </AuthShell> est affiché dans la carte : ici le formulaire.
    <AuthShell
      title="Connectez-vous"
      subtitle="Bienvenue à vous. Accédez maintenant à votre univers"
      imageSrc="/illustrations/connexion.png" // fichier dans public/illustrations/
      imageAlt="Personnage assis sur un nuage avec un ordinateur portable"
    >
      <LoginForm redirectTo={redirect} />
    </AuthShell>
  );
}
