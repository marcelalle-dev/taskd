// ------------------------------------------------------------------
// Blocage temporaire après des échecs de connexion (RG-07).
//
// Dans la base, une tentative "échouée" est une ligne de
// identity.login_attempts sans session ouverte. AuthService lit les
// échecs survenus depuis la dernière connexion réussie, au plus 24 h
// en arrière, du plus ancien au plus récent, et appelle cette fonction
// avant même de vérifier le mot de passe.
//
// Retour : null si la connexion est permise, sinon le nombre de
// secondes à attendre. L'API répond alors 429 ACCOUNT_LOCKED avec
// l'en-tête Retry-After, et le frontend affiche "Réessayez dans N minutes".
// ------------------------------------------------------------------

export function lockoutSeconds(failedAttempts: Date[], now: Date): number | null {
  // TODO(human)
  void failedAttempts;
  void now;
  return null;
}
