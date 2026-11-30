// Page "/dashboard/tests" : "Mes tests" du collaborateur.
import type { Metadata } from "next";
import { MyTests } from "@/components/dashboard/MyTests";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Mes tests" };

export default function TestsPage() {
  return (
    <RequireAuth role="collaborator">
      <MyTests />
    </RequireAuth>
  );
}
