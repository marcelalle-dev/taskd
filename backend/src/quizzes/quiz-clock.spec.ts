import { runClock, scoreOf } from './quiz-clock';

const t0 = new Date('2026-01-01T10:00:00Z');
const at = (seconds: number) => new Date(t0.getTime() + seconds * 1000);
const questions = [
  { id: 'q1', duration_seconds: 60 },
  { id: 'q2', duration_seconds: 30 },
  { id: 'q3', duration_seconds: 60 },
];

describe('US-23 Quiz clock', () => {
  it('Given a quiz just opened, When reading the clock, Then the first question runs for its own duration', () => {
    const answers = new Map<string, Date>();

    const state = runClock(questions, answers, t0, at(10));

    expect(state).toEqual({ done: false, index: 0, startedAt: t0, expiresAt: at(60) });
  });

  it('Given the first question answered, When reading the clock, Then the second question starts at that answer', () => {
    const answers = new Map([['q1', at(20)]]);

    const state = runClock(questions, answers, t0, at(25));

    expect(state).toEqual({ done: false, index: 1, startedAt: at(20), expiresAt: at(50) });
  });

  it('Given a question whose time ran out, When reading the clock, Then it is lost and the next one starts at its expiry', () => {
    const answers = new Map([['q1', at(20)]]);

    const state = runClock(questions, answers, t0, at(70));

    expect(state).toEqual({ done: false, index: 2, startedAt: at(50), expiresAt: at(110) });
  });

  it('Given every question answered or lost, When reading the clock, Then the quiz is finished', () => {
    const answers = new Map<string, Date>();

    const state = runClock(questions, answers, t0, at(1000));

    expect(state).toEqual({ done: true, finishedAt: at(150) });
  });
});

describe('US-23 Quiz score', () => {
  it('Given two good answers out of three, When scoring, Then the score is rounded to two decimals', () => {
    const correct = 2;

    const score = scoreOf(correct, 3);

    expect(score).toBe(66.67);
  });

  it('Given a quiz without questions, When scoring, Then the score is zero', () => {
    const correct = 0;

    const score = scoreOf(correct, 0);

    expect(score).toBe(0);
  });
});
