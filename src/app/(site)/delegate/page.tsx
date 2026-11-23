// ============================================================
// Page "/delegate" : créer une offre (maquette "MacBook Pro - 8").
// La page elle-même reste un composant serveur (titre de l'onglet) ;
// le formulaire interactif est dans OfferForm ("use client").
// ============================================================

import type { Metadata } from "next";
import { OfferForm } from "@/components/delegate/OfferForm";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Déléguer une tâche" };

export default function DelegatePage() {
  return (
    // Seuls les comptes "client" peuvent créer une offre.
    <RequireAuth role="client">
      <OfferForm />
    </RequireAuth>
  );
}
