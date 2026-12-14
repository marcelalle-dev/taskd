import { API, application, QUIZ, readyTask, startApi, stopApi } from './support/api';

const question = (statement: string, options = [{ label: 'Oui', is_correct: true }, { label: 'Non', is_correct: false }]) => ({ statement, options });

describe('US-14 Write the quiz of a task', () => {
  beforeAll(startApi);
  afterAll(stopApi);

  it('Given a task, When saving a quiz, Then questions are kept in order without option ids', async () => {
    const { delegator, task } = await readyTask({ publish: false });

    const res = await delegator.agent.put(`${API}/tasks/${task.id}/quiz`).send(QUIZ);

    expect(res.body.questions.map((q: { statement: string }) => q.statement)).toEqual(QUIZ.questions.map((q) => q.statement));
  });

  it('Given a question without duration, When saving the quiz, Then it lasts sixty seconds', async () => {
    const { delegator, task } = await readyTask({ publish: false });

    const res = await delegator.agent.put(`${API}/tasks/${task.id}/quiz`).send({ title: 'Test', questions: [question('Une question assez longue ?')] });

    expect(res.body.questions[0].duration_seconds).toBe(60);
  });

  it('Given an existing quiz, When saving it again, Then it is replaced', async () => {
    const { delegator, task } = await readyTask({ publish: false, quiz: true });

    const res = await delegator.agent.put(`${API}/tasks/${task.id}/quiz`).send({ title: 'Nouveau titre', questions: [question('Une seule question ici ?')] });

    expect(res.body).toMatchObject({ title: 'Nouveau titre', locked: false, questions: [{ statement: 'Une seule question ici ?' }] });
  });

  it('Given a task without quiz, When reading its quiz, Then it is not found', async () => {
    const { delegator, task } = await readyTask({ publish: false });

    const res = await delegator.agent.get(`${API}/tasks/${task.id}/quiz`);

    expect(res.status).toBe(404);
  });

  it('Given questions lasting thirty seconds in total, When saving the quiz, Then the total duration is refused', async () => {
    const { delegator, task } = await readyTask({ publish: false });

    const res = await delegator.agent.put(`${API}/tasks/${task.id}/quiz`).send({ title: 'Test', questions: [{ ...question('Une question assez longue ?'), duration_seconds: 30 }] });

    expect(res.body.error.details).toEqual([{ field: 'questions', code: 'TOTAL_DURATION_OUT_OF_RANGE' }]);
  });

  it('Given two correct options, When saving the quiz, Then exactly one correct option is required', async () => {
    const { delegator, task } = await readyTask({ publish: false });

    const res = await delegator.agent.put(`${API}/tasks/${task.id}/quiz`).send({ title: 'Test', questions: [question('Une question assez longue ?', [{ label: 'A', is_correct: true }, { label: 'B', is_correct: true }])] });

    expect(res.body.error.details).toEqual([{ field: 'questions.0.options', code: 'ONE_CORRECT_REQUIRED' }]);
  });

  it('Given two options with the same label, When saving the quiz, Then the duplicate is refused', async () => {
    const { delegator, task } = await readyTask({ publish: false });

    const res = await delegator.agent.put(`${API}/tasks/${task.id}/quiz`).send({ title: 'Test', questions: [question('Une question assez longue ?', [{ label: 'Oui', is_correct: true }, { label: ' oui ', is_correct: false }])] });

    expect(res.body.error.details).toEqual([{ field: 'questions.0.options', code: 'DUPLICATE_LABEL' }]);
  });

  it('Given a candidate who started the quiz, When saving the quiz, Then the quiz is locked', async () => {
    const { delegator, task } = await application({ quiz: true, answer: false });

    const res = await delegator.agent.put(`${API}/tasks/${task.id}/quiz`).send(QUIZ);

    expect(res.body.error.code).toBe('QUIZ_LOCKED');
  });

  it('Given a candidate who started the quiz, When reading the quiz, Then it is marked locked', async () => {
    const { delegator, task } = await application({ quiz: true, answer: false });

    const res = await delegator.agent.get(`${API}/tasks/${task.id}/quiz`);

    expect(res.body.locked).toBe(true);
  });
});
