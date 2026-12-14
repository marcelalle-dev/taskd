import { act } from "@testing-library/react";
import { clearSession, loadSession, setUser } from "@/lib/session";
import type { User } from "@/lib/types";
import { apiError, fakeApi } from "./fake-api";

// Fixe la personne connectée AVANT d'afficher un composant.
// Le premier appel consomme le chargement unique de la session (GET /me) pour
// qu'il ne vienne pas écraser, plus tard, l'état choisi par le test.
// À appeler avant fakeApi(...) : il remplace fetch le temps de ce chargement.
let loaded = false;
export async function sessionAs(user: User | null) {
  if (!loaded) {
    fakeApi({ "GET /me": apiError(401, "UNAUTHENTICATED") });
    await loadSession();
    loaded = true;
  }
  act(() => {
    // On repart d'une session vide : le rôle actif d'un test précédent ne doit pas rester.
    clearSession();
    if (user) setUser(user);
  });
}
