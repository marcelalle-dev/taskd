// ------------------------------------------------------------------
// Chrono d'un test, recalculé à chaque appel à partir de la base.
//
// Chaque question a sa propre durée. Elle commence quand la précédente
// se termine : à la réponse, ou à l'expiration de son temps (la question
// est alors perdue). Rien n'est stocké pour une question perdue : on la
// "rejoue" ici, ce qui garde le résultat identique quel que soit le
// moment où le candidat revient sur la page.
// ------------------------------------------------------------------

export type ClockQuestion = { id: string; duration_seconds: number };

export type ClockState =
  | { done: false; index: number; startedAt: Date; expiresAt: Date }
  | { done: true; finishedAt: Date };

export function runClock(
  questions: ClockQuestion[],
  answeredAt: Map<string, Date>,
  openedAt: Date,
  now: Date,
): ClockState {
  let cursor = openedAt;
  for (const [index, question] of questions.entries()) {
    const answer = answeredAt.get(question.id);
    if (answer) {
      cursor = answer;
      continue;
    }
    const expiresAt = new Date(cursor.getTime() + question.duration_seconds * 1000);
    if (now.getTime() <= expiresAt.getTime()) return { done: false, index, startedAt: cursor, expiresAt };
    cursor = expiresAt; // temps écoulé : question perdue
  }
  return { done: true, finishedAt: cursor };
}

// Note sur 100, arrondie à 2 décimales (colonne numeric(5,2)).
export function scoreOf(correct: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((correct / total) * 10000) / 100;
}
