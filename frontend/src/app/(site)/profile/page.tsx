// Page "/profile" : profil métier et CV du collaborateur.
import type { Metadata } from "next";
import { ProfileEditor } from "@/components/ProfileEditor";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata: Metadata = { title: "Mon profil" };

export default function ProfilePage() {
  return (
    <RequireAuth role="collaborator">
      <ProfileEditor />
    </RequireAuth>
  );
}
