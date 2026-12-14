import { API, application, register, sql, startApi, stopApi } from './support/api';

describe('US-23 Take the quiz of a task', () => {
  beforeAll(startApi);
  afterAll(stopApi);

  it('Given a new attempt, When opening it, Then the first question is shown without the correct answer', async () => {
    const { collaborator, attempt } = await application({ quiz: true, answer: false });

    const res = await collaborator.agent.get(`${API}/quiz-attempts/${attempt!.id}/current-question`);

    expect(Object.keys(res.body.question.options[0]).sort()).toEqual(['id', 'label']);
  });

  it('Given an attempt never opened, When answering, Then the quiz has not started', async () => {
    const { collaborator, attempt } = await application({ quiz: true, answer: false });

    const res = await collaborator.agent.post(`${API}/quiz-attempts/${attempt!.id}/answers`).send({ question_id: attempt!.id, option_id: attempt!.id });

    expect(res.body.error.code).toBe('QUIZ_NOT_STARTED');
  });

  it('Given the first question, When answering it correctly, Then the second question is shown', async () => {
    const { collaborator, attempt } = await application({ quiz: true, answer: false });
    const { question } = (await collaborator.agent.get(`${API}/quiz-attempts/${attempt!.id}/current-question`)).body;

    const res = await collaborator.agent.post(`${API}/quiz-attempts/${attempt!.id}/answers`).send({ question_id: question.id, option_id: question.options[0].id });

    expect(res.body).toMatchObject({ completed: false, current_index: 2, questions_count: 2 });
  });

  it('Given the first question, When answering another question, Then the question is not current', async () => {
    const { collaborator, attempt } = await application({ quiz: true, answer: false });
    const { question } = (await collaborator.agent.get(`${API}/quiz-attempts/${attempt!.id}/current-question`)).body;

    const res = await collaborator.agent.post(`${API}/quiz-attempts/${attempt!.id}/answers`).send({ question_id: attempt!.id, option_id: question.options[0].id });

    expect(res.body.error.code).toBe('QUESTION_NOT_CURRENT');
  });

  it('Given the first question, When choosing an option of nothing, Then the option is refused', async () => {
    const { collaborator, attempt } = await application({ quiz: true, answer: false });
    const { question } = (await collaborator.agent.get(`${API}/quiz-attempts/${attempt!.id}/current-question`)).body;

    const res = await collaborator.agent.post(`${API}/quiz-attempts/${attempt!.id}/answers`).send({ question_id: question.id, option_id: attempt!.id });

    expect(res.body.error.details).toEqual([{ field: 'option_id', code: 'NOT_IN_QUESTION' }]);
  });

  it('Given all questions answered correctly, When reading the attempt, Then the score is one hundred', async () => {
    const { collaborator, attempt } = await application({ quiz: true });

    const res = await collaborator.agent.get(`${API}/quiz-attempts/${attempt!.id}/current-question`);

    expect(res.body).toMatchObject({ completed: true, question: null, result: { score: 100 } });
  });

  it('Given a finished quiz, When answering again, Then the quiz is already completed', async () => {
    const { collaborator, attempt } = await application({ quiz: true });

    const res = await collaborator.agent.post(`${API}/quiz-attempts/${attempt!.id}/answers`).send({ question_id: attempt!.id, option_id: attempt!.id });

    expect(res.body.error.code).toBe('QUIZ_ALREADY_COMPLETED');
  });

  it('Given a finished quiz, When the delegator lists applications, Then the application is submitted with its score', async () => {
    const { delegator, task } = await application({ quiz: true });

    const res = await delegator.agent.get(`${API}/tasks/${task.id}/applications`);

    expect(res.body[0]).toMatchObject({ status: 'submitted', quiz_score: 100 });
  });

  it('Given an opened attempt whose time is over, When listing my quizzes, Then it is closed with a zero score', async () => {
    const { collaborator, attempt } = await application({ quiz: true, answer: false });
    await sql(`UPDATE offer.quiz_attempts SET opened_at = now() - interval '1 hour' WHERE id = $1`, [attempt!.id]);

    const res = await collaborator.agent.get(`${API}/me/quiz-attempts`);

    expect(res.body[0]).toMatchObject({ status: 'completed', score: 0 });
  });

  it('Given an attempt not opened yet, When listing my quizzes, Then it is still to take', async () => {
    const { collaborator } = await application({ quiz: true, answer: false });

    const res = await collaborator.agent.get(`${API}/me/quiz-attempts`);

    expect(res.body[0]).toMatchObject({ status: 'to_take', score: null });
  });

  it('Given an attempt not taken before the task deadline, When listing my quizzes, Then it is expired', async () => {
    const { collaborator, task } = await application({ quiz: true, answer: false });
    await sql(`UPDATE offer.tasks SET deadline = now() - interval '1 minute' WHERE id = $1`, [task.id]);

    const res = await collaborator.agent.get(`${API}/me/quiz-attempts`);

    expect(res.body[0].status).toBe('expired');
  });

  it('Given a finished quiz, When listing my quizzes, Then the stored score is shown', async () => {
    const { collaborator } = await application({ quiz: true });

    const res = await collaborator.agent.get(`${API}/me/quiz-attempts`);

    expect(res.body[0]).toMatchObject({ status: 'completed', score: 100 });
  });

  it('Given an attempt of another collaborator, When opening it, Then it is not found', async () => {
    const { attempt } = await application({ quiz: true, answer: false });
    const { agent } = await register('collaborator');

    const res = await agent.get(`${API}/quiz-attempts/${attempt!.id}/current-question`);

    expect(res.status).toBe(404);
  });
});
