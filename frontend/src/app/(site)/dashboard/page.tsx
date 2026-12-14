// "/dashboard" seul n'a pas de contenu : on envoie vers "Mes offres".
import { redirect } from "next/navigation";

export default function DashboardPage() {
  redirect("/dashboard/offers");
}
