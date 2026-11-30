// Page "/dashboard/tasks/<tâche>/applicants" : les candidats d'une tâche.
import type { Metadata } from "next";
import { ApplicantsList } from "@/components/dashboard/ApplicantsList";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Candidats" };

type Props = { params: Promise<{ taskId: string }> };

export default async function TaskApplicantsPage({ params }: Props) {
  const { taskId } = await params;
  return (
    <RequireAuth role="delegator">
      <ApplicantsList taskId={taskId} />
    </RequireAuth>
  );
}
