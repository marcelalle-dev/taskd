// ============================================================
// Page "/delegate/<id de l'offre>" : l'assistant de création de tâche.
//   /delegate/<offre>?task=<id> : reprend une tâche restée en brouillon.
// ============================================================

import type { Metadata } from "next";
import { TaskWizard } from "@/components/delegate/TaskWizard";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Nouvelle tâche" };

type Props = {
  params: Promise<{ offerId: string }>;
  searchParams: Promise<{ task?: string; n?: string }>;
};

export default async function NewTaskPage({ params, searchParams }: Props) {
  const { offerId } = await params;
  const { task, n } = await searchParams;
  return (
    <RequireAuth role="delegator">
      {/* key : si l'offre, la tâche ou ?n= change, React repart d'un assistant tout neuf */}
      <TaskWizard key={`${offerId}-${task ?? "new"}-${n ?? ""}`} offerId={offerId} draftTaskId={task} />
    </RequireAuth>
  );
}
