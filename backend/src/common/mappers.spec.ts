import { levelToApi, levelToDb, pageParams, taskStatusToApi, toPage } from './mappers';

describe('correspondances base <-> contrat', () => {
  it('niveau : confirmed (base) <-> advanced (contrat)', () => {
    expect(levelToApi('confirmed')).toBe('advanced');
    expect(levelToDb('advanced')).toBe('confirmed');
    expect(levelToDb('expert')).toBe('expert');
  });

  it('statuts de tâche regroupés', () => {
    expect(taskStatusToApi('selecting')).toBe('published');
    expect(taskStatusToApi('validated')).toBe('completed');
    expect(taskStatusToApi('closed')).toBe('completed');
    expect(taskStatusToApi('assigned')).toBe('assigned');
  });

  it('pagination bornée', () => {
    expect(pageParams('0', '500')).toEqual({ page: 1, pageSize: 50, offset: 0 });
    expect(pageParams('3', '10')).toEqual({ page: 3, pageSize: 10, offset: 20 });
    expect(toPage([1, 2], 12, 1, 10).has_more).toBe(true);
    expect(toPage([1, 2], 12, 2, 10).has_more).toBe(false);
  });
});
