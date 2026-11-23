// ============================================================
// Page "/delegate/<id de l'offre>" : l'assistant de création de tâche.
// Les crochets dans le nom du dossier "[offerId]" sont une règle de
// Next.js : cette partie de l'URL est variable et nous est transmise
// dans `params` (une Promise avec Next.js 16, d'où le `await`).
// ============================================================

import type { Metadata } from "next";
import { TaskWizard } from "@/components/delegate/TaskWizard";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Nouvelle tâche" };

type Props = { params: Promise<{ offerId: string }> };

export default async function NewTaskPage({ params }: Props) {
  const { offerId } = await params;
  return (
    <RequireAuth role="client">
      {/* key : si l'id change, React repart d'un assistant tout neuf */}
      <TaskWizard key={offerId} offerId={offerId} />
    </RequireAuth>
  );
}
