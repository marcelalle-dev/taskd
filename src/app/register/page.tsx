// ============================================================
// Page "/register" : même construction que la page /login,
// avec un autre titre, une autre image et le formulaire d'inscription.
//
// L'adresse peut préciser le type de compte :
//   /register              -> prestataire (maquette "MacBook Pro - 23")
//   /register?role=client  -> client      (maquette "MacBook Pro - 13")
// ============================================================

import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { RegisterForm } from "@/components/RegisterForm";

export const metadata: Metadata = { title: "Inscription" };

// Avec Next.js 16, `searchParams` (les paramètres après le "?" de l'URL) arrive
// sous forme de Promise : on l'attend avec `await`, d'où le `async` devant la fonction.
type RegisterPageProps = {
  searchParams: Promise<{ role?: string }>;
};

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const { role } = await searchParams;
  const isClient = role === "client";

  return (
    <AuthShell
      title="Inscrivez-vous ici"
      subtitle={
        isClient ? "Bénéficiez de toutes les honneurs dont vous avez besoin" : "Devenez l'un des incontournables dans votre domaine"
      }
      imageSrc="/illustrations/inscription.png"
      imageAlt="Personnage chevauchant une fusée rouge"
    >
      <RegisterForm role={isClient ? "client" : "freelancer"} />
    </AuthShell>
  );
}
