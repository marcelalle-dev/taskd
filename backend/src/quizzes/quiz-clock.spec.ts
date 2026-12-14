import { runClock, scoreOf } from './quiz-clock';

const t0 = new Date('2026-01-01T10:00:00Z');
const at = (seconds: number) => new Date(t0.getTime() + seconds * 1000);
const questions = [
  { id: 'q1', duration_seconds: 60 },
  { id: 'q2', duration_seconds: 30 },
  { id: 'q3', duration_seconds: 60 },
];

describe('runClock', () => {
  it('commence sur la première question, avec sa propre durée', () => {
    const state = runClock(questions, new Map(), t0, at(10));
    expect(state).toEqual({ done: false, index: 0, startedAt: t0, expiresAt: at(60) });
  });

  it('la question suivante démarre à la réponse précédente', () => {
    const state = runClock(questions, new Map([['q1', at(20)]]), t0, at(25));
    expect(state).toEqual({ done: false, index: 1, startedAt: at(20), expiresAt: at(50) });
  });

  it('une question dont le temps est écoulé est perdue', () => {
    // q1 répondue à 20 s, q2 expire à 50 s : à 70 s on est sur q3, démarrée à 50 s.
    const state = runClock(questions, new Map([['q1', at(20)]]), t0, at(70));
    expect(state).toEqual({ done: false, index: 2, startedAt: at(50), expiresAt: at(110) });
  });

  it('se termine quand toutes les questions sont répondues ou perdues', () => {
    expect(runClock(questions, new Map(), t0, at(1000))).toEqual({ done: true, finishedAt: at(150) });
  });
});

describe('scoreOf', () => {
  it('note sur 100 arrondie à 2 décimales', () => {
    expect(scoreOf(2, 3)).toBe(66.67);
    expect(scoreOf(0, 0)).toBe(0);
  });
});
