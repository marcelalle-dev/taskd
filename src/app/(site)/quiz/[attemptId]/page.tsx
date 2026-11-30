// Page "/quiz/<tentative>" : passage d'un test par le candidat.
import type { Metadata } from "next";
import { QuizRunner } from "@/components/QuizRunner";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Test" };

type Props = { params: Promise<{ attemptId: string }> };

export default async function QuizPage({ params }: Props) {
  const { attemptId } = await params;
  return (
    <RequireAuth role="collaborator">
      <QuizRunner attemptId={attemptId} />
    </RequireAuth>
  );
}
