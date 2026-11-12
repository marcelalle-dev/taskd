// ============================================================
// Page "/register" : même construction que la page /login,
// avec un autre titre, une autre image et le formulaire d'inscription.
// ============================================================

import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { RegisterForm } from "@/components/RegisterForm";

export const metadata: Metadata = { title: "Inscription" };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Inscrivez-vous ici"
      subtitle="Devenez l'un des incontournables dans votre domaine"
      imageSrc="/illustrations/inscription.png"
      imageAlt="Personnage chevauchant une fusée rouge"
    >
      <RegisterForm />
    </AuthShell>
  );
}
