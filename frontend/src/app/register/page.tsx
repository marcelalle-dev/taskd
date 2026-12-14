// ============================================================
// Page "/register" : même construction que la page /login,
// avec un autre titre, une autre image et le formulaire d'inscription.
//
// L'adresse peut préciser le type de compte (valeurs du contrat) :
//   /register                  -> collaborateur
//   /register?role=delegator   -> délégueur
// ============================================================

import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { RegisterForm } from "@/components/RegisterForm";

export const metadata: Metadata = { title: "Inscription" };

type RegisterPageProps = {
  searchParams: Promise<{ role?: string }>;
};

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const { role } = await searchParams;
  const isDelegator = role === "delegator";

  return (
    <AuthShell
      title="Inscrivez-vous ici"
      subtitle={
        isDelegator ? "Bénéficiez de toutes les honneurs dont vous avez besoin" : "Devenez l'un des incontournables dans votre domaine"
      }
      imageSrc="/illustrations/inscription.png"
      imageAlt="Personnage chevauchant une fusée rouge"
    >
      <RegisterForm role={isDelegator ? "delegator" : "collaborator"} />
    </AuthShell>
  );
}
