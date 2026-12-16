import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { DatabaseService } from '../../src/database/database.service';

// ------------------------------------------------------------------
// Outils partagés des tests d'API : une vraie application Nest, une vraie
// base PostgreSQL jetable, et des "agents" HTTP qui gardent leur cookie de
// session comme un navigateur. Les fonctions ci-dessous préparent l'état
// (bloc Given) : chaque test reste indépendant des autres.
// ------------------------------------------------------------------

export const API = '/api/v1';
export type Agent = ReturnType<typeof request.agent>;
type Json = Record<string, any>;

let app: INestApplication | undefined;

export async function startApi() {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = configureApp(moduleRef.createNestApplication({ logger: false }));
  await app.init();
  return app;
}

export async function stopApi() {
  await app?.close();
  app = undefined;
}

export function agent(): Agent {
  if (!app) throw new Error('startApi() doit être appelé dans beforeAll');
  return request.agent(app.getHttpServer());
}

// Accès direct à la base, pour préparer un état que l'API ne sait pas produire
// (compte suspendu, date dépassée…).
export function sql(text: string, params: unknown[] = []) {
  if (!app) throw new Error('startApi() doit être appelé dans beforeAll');
  return app.get(DatabaseService).query(text, params);
}

// Identifiant unique pour les emails et téléphones (la base garde les données d'un test à l'autre).
let counter = 0;
export function unique() {
  counter += 1;
  return `${Date.now()}`.slice(-8) + String(counter).padStart(3, '0');
}

export const PASSWORD = 'motdepasse-solide';

export function registration(role: 'delegator' | 'collaborator', overrides: Json = {}) {
  const id = unique();
  return {
    role,
    last_name: 'Doe',
    first_name: role === 'delegator' ? 'Ada' : 'Ama',
    phone_number: `+2${id}`,
    email: `user${id}@example.com`,
    profession: role === 'delegator' ? 'Cheffe de projet' : 'Graphiste',
    password: PASSWORD,
    accept_cgu: true,
    ...overrides,
  };
}

export async function register(role: 'delegator' | 'collaborator', overrides: Json = {}) {
  const client = agent();
  const body = registration(role, overrides);
  const res = await client.post(`${API}/auth/register`).send(body);
  if (res.status !== 201) throw new Error(`inscription refusée : ${res.status} ${JSON.stringify(res.body)}`);
  // Cookie brut "taskd_session=…", pour rejouer la session depuis un autre client.
  const cookie = String((res.headers['set-cookie'] as unknown as string[])[0]).split(';')[0];
  return { agent: client, user: res.body as Json, email: body.email, phone: body.phone_number, cookie };
}

export async function skillIds(client: Agent) {
  const res = await client.get(`${API}/skills`);
  return (res.body as Json[]).map((s) => s.id as string);
}

export function inDays(days: number) {
  return new Date(Date.now() + days * 864e5).toISOString();
}

export const OFFER = { name: 'Refonte du site', description: 'Site vitrine', budget: { min: 50000, max: 200000 } };

export async function createOffer(client: Agent, overrides: Json = {}) {
  const res = await client.post(`${API}/offers`).send({ ...OFFER, ...overrides });
  if (res.status !== 201) throw new Error(`offre refusée : ${res.status} ${JSON.stringify(res.body)}`);
  return res.body as Json;
}

export function taskBody(overrides: Json = {}) {
  return {
    name: `Maquette ${unique()}`,
    description: 'Réaliser la maquette de la page d’accueil du site en respectant la charte.',
    deadline: inDays(3),
    ...overrides,
  };
}

export async function createTask(client: Agent, offerId: string, overrides: Json = {}) {
  const res = await client.post(`${API}/offers/${offerId}/tasks`).send(taskBody(overrides));
  if (res.status !== 201) throw new Error(`tâche refusée : ${res.status} ${JSON.stringify(res.body)}`);
  return res.body as Json;
}

export const QUIZ = {
  title: 'Test rapide',
  questions: [
    {
      statement: 'Quelle couleur pour un bouton principal ?',
      duration_seconds: 30,
      options: [
        { label: 'Couleur de marque', is_correct: true },
        { label: 'Gris', is_correct: false },
      ],
    },
    {
      statement: 'Quel format pour un logo vectoriel ?',
      duration_seconds: 30,
      options: [
        { label: 'SVG', is_correct: true },
        { label: 'JPG', is_correct: false },
      ],
    },
  ],
};

// Délégueur + offre + tâche complète (compétences, budget). Publiée sauf { publish: false }.
export async function readyTask(options: { quiz?: boolean; publish?: boolean; places?: number } = {}) {
  const delegator = await register('delegator');
  const offer = await createOffer(delegator.agent);
  const task = await createTask(delegator.agent, offer.id);
  const skills = await skillIds(delegator.agent);
  await delegator.agent.patch(`${API}/tasks/${task.id}`).send({
    skill_ids: [skills[0], skills[1]],
    required_level: 'advanced',
    budget: { min: 60000, max: 90000 },
    places_count: options.places ?? 1,
  });
  if (options.quiz) await delegator.agent.put(`${API}/tasks/${task.id}/quiz`).send(QUIZ);
  if (options.publish !== false) await delegator.agent.post(`${API}/tasks/${task.id}/publish`);
  return { delegator, offer, task, skills };
}

export const CV = {
  function: 'Designer',
  biography: 'Je dessine des interfaces.',
  experiences: [{ name: 'Agence X', start_date: '2023-01', end_date: null, activity: 'UI' }],
};

// Collaborateur avec un titre et un CV : il peut candidater.
export async function readyCollaborator(skillId?: string) {
  const collaborator = await register('collaborator');
  await collaborator.agent.post(`${API}/me/job-profiles`).send({ title: 'Designer UI' });
  const skills = skillId ? [{ skill_id: skillId, function: 'expert' }] : [];
  await collaborator.agent.put(`${API}/me/cv`).send({ ...CV, skills });
  return collaborator;
}

// Candidature sur une tâche publiée ; avec quiz, le test est passé (réponses données).
export async function application(options: { quiz?: boolean; places?: number; answer?: boolean } = {}) {
  const ready = await readyTask({ quiz: options.quiz, places: options.places });
  const collaborator = await readyCollaborator(ready.skills[0]);
  const applied = await collaborator.agent
    .post(`${API}/tasks/${ready.task.id}/applications`)
    .send({ motivation_message: 'Motivée !' });
  const attempt = applied.body.quiz_attempt as Json | null;
  if (attempt && options.answer !== false) {
    let state = (await collaborator.agent.get(`${API}/quiz-attempts/${attempt.id}/current-question`)).body;
    while (!state.completed) {
      const question = state.question;
      state = (
        await collaborator.agent
          .post(`${API}/quiz-attempts/${attempt.id}/answers`)
          .send({ question_id: question.id, option_id: question.options[0].id })
      ).body;
    }
  }
  return { ...ready, collaborator, application: applied.body.application as Json, attempt };
}

// Candidature acceptée par le délégueur (statut "selected"), en attente de la réponse du candidat.
export async function selectedApplication(options: { places?: number } = {}) {
  const ready = await application(options);
  await ready.delegator.agent
    .post(`${API}/applications/${ready.application.id}/accept`)
    .send({ agreed_amount: 80000 });
  return ready;
}
