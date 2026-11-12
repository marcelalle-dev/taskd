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

export default function LoginPage() {
  return (
    // AuthShell dessine le cadre (titre, sous-titre, illustration, carte blanche).
    // Ce qu'on met ENTRE <AuthShell> et </AuthShell> est affiché dans la carte : ici le formulaire.
    <AuthShell
      title="Connectez-vous"
      subtitle="Bienvenue à vous. Accédez maintenant à votre univers"
      imageSrc="/illustrations/connexion.png" // fichier dans public/illustrations/
      imageAlt="Personnage assis sur un nuage avec un ordinateur portable"
    >
      <LoginForm />
    </AuthShell>
  );
}
