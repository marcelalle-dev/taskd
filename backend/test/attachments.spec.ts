import { agent as anonymous, API, readyTask, register, startApi, stopApi } from './support/api';

const PDF = Buffer.from('%PDF-1.4 test');

describe('US-13 Task attachments', () => {
  beforeAll(startApi);
  afterAll(stopApi);
  afterEach(() => {
    delete process.env.PUBLIC_API_BASE_URL;
  });

  it('Given a task, When attaching a PDF, Then the file is stored with its MIME type', async () => {
    const { delegator, task } = await readyTask({ publish: false });

    const res = await delegator.agent.post(`${API}/tasks/${task.id}/attachments`).attach('file', PDF, 'brief.pdf');

    expect(res.body).toMatchObject({ name: 'brief.pdf', type: 'application/pdf', size: PDF.length });
  });

  it('Given a JPEG photo, When attaching it, Then it is accepted as an image', async () => {
    const { delegator, task } = await readyTask({ publish: false });

    const res = await delegator.agent.post(`${API}/tasks/${task.id}/attachments`).attach('file', Buffer.from('jpg'), 'photo.JPEG');

    expect(res.body.type).toBe('image/jpeg');
  });

  it('Given an executable, When attaching it, Then the file type is refused', async () => {
    const { delegator, task } = await readyTask({ publish: false });

    const res = await delegator.agent.post(`${API}/tasks/${task.id}/attachments`).attach('file', Buffer.from('x'), 'virus.exe');

    expect(res.body.error.code).toBe('FILE_TYPE_NOT_ALLOWED');
  });

  it('Given no file, When sending the upload form, Then the file is required', async () => {
    const { delegator, task } = await readyTask({ publish: false });

    const res = await delegator.agent.post(`${API}/tasks/${task.id}/attachments`).field('note', 'rien');

    expect(res.body.error.details).toEqual([{ field: 'file', code: 'REQUIRED' }]);
  });

  it('Given ten attachments, When attaching an eleventh, Then the limit is reported', async () => {
    const { delegator, task } = await readyTask({ publish: false });
    for (let i = 0; i < 10; i += 1) await delegator.agent.post(`${API}/tasks/${task.id}/attachments`).attach('file', PDF, `brief-${i}.pdf`);

    const res = await delegator.agent.post(`${API}/tasks/${task.id}/attachments`).attach('file', PDF, 'brief-10.pdf');

    expect(res.body.error.code).toBe('TOO_MANY_FILES');
  });

  it('Given an attachment, When deleting it, Then it disappears from the task', async () => {
    const { delegator, task } = await readyTask({ publish: false });
    const file = await delegator.agent.post(`${API}/tasks/${task.id}/attachments`).attach('file', PDF, 'brief.pdf');

    await delegator.agent.delete(`${API}/tasks/${task.id}/attachments/${file.body.id}`);

    expect((await delegator.agent.get(`${API}/tasks/${task.id}`)).body.attachments).toEqual([]);
  });

  it('Given an unknown attachment, When deleting it, Then it is not found', async () => {
    const { delegator, task } = await readyTask({ publish: false });

    const res = await delegator.agent.delete(`${API}/tasks/${task.id}/attachments/00000000-0000-4000-8000-000000000000`);

    expect(res.status).toBe(404);
  });

  it('Given an attachment of a draft task, When another user asks for a download link, Then it is not found', async () => {
    const { delegator, task } = await readyTask({ publish: false });
    const file = await delegator.agent.post(`${API}/tasks/${task.id}/attachments`).attach('file', PDF, 'brief.pdf');
    const { agent } = await register('collaborator');

    const res = await agent.get(`${API}/attachments/${file.body.id}/download-url`);

    expect(res.status).toBe(404);
  });

  it('Given a public API address, When asking for a download link, Then the link uses it', async () => {
    const { delegator, task } = await readyTask();
    const file = await delegator.agent.post(`${API}/tasks/${task.id}/attachments`).attach('file', PDF, 'brief.pdf');
    process.env.PUBLIC_API_BASE_URL = 'https://api.example.test/api/v1/';

    const res = await delegator.agent.get(`${API}/attachments/${file.body.id}/download-url`);

    expect(res.body.url).toMatch(/^https:\/\/api\.example\.test\/api\/v1\/attachments\//);
  });

  it('Given a signed link of a published task, When opening it without a session, Then the file content is served', async () => {
    const { delegator, task } = await readyTask();
    const file = await delegator.agent.post(`${API}/tasks/${task.id}/attachments`).attach('file', PDF, 'brief.pdf');
    const { agent } = await register('collaborator');
    const link = (await agent.get(`${API}/attachments/${file.body.id}/download-url`)).body.url as string;

    const res = await anonymous().get(link);

    expect(res.headers['content-type']).toBe('application/pdf');
  });

  it('Given a link signed for another attachment, When opening it, Then it is not found', async () => {
    const { delegator, task } = await readyTask();
    const first = await delegator.agent.post(`${API}/tasks/${task.id}/attachments`).attach('file', PDF, 'a.pdf');
    const second = await delegator.agent.post(`${API}/tasks/${task.id}/attachments`).attach('file', PDF, 'b.pdf');
    const link = (await delegator.agent.get(`${API}/attachments/${first.body.id}/download-url`)).body.url as string;

    const res = await anonymous().get(link.replace(first.body.id, second.body.id));

    expect(res.status).toBe(404);
  });

  it('Given a link to a deleted attachment, When opening it, Then it is not found', async () => {
    const { delegator, task } = await readyTask();
    const file = await delegator.agent.post(`${API}/tasks/${task.id}/attachments`).attach('file', PDF, 'brief.pdf');
    const link = (await delegator.agent.get(`${API}/attachments/${file.body.id}/download-url`)).body.url as string;
    await delegator.agent.delete(`${API}/tasks/${task.id}/attachments/${file.body.id}`);

    const res = await anonymous().get(link);

    expect(res.status).toBe(404);
  });

  it('Given no token, When opening the content route, Then it is not found', async () => {
    const client = anonymous();

    const res = await client.get(`${API}/attachments/00000000-0000-4000-8000-000000000000/content`);

    expect(res.status).toBe(404);
  });
});
