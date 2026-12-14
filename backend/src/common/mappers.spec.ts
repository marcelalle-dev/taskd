import { dateToMonth, iso, levelToApi, levelToDb, money, monthToDate, pageParams, taskStatusToApi, toPage } from './mappers';

describe('TECH-05 Database to contract mappings', () => {
  it('Given the confirmed level of the database, When mapping it, Then the contract says advanced', () => {
    const level = 'confirmed';

    const result = levelToApi(level);

    expect(result).toBe('advanced');
  });

  it('Given no level, When mapping it, Then it stays undefined', () => {
    const level = null;

    const result = levelToApi(level);

    expect(result).toBeUndefined();
  });

  it('Given the advanced level of the contract, When storing it, Then the database says confirmed', () => {
    const level = 'advanced' as const;

    const result = levelToDb(level);

    expect(result).toBe('confirmed');
  });

  it('Given the expert level, When storing it, Then it is kept as is', () => {
    const level = 'expert' as const;

    const result = levelToDb(level);

    expect(result).toBe('expert');
  });

  it('Given internal task statuses, When mapping them, Then they are grouped for the contract', () => {
    const statuses = ['selecting', 'validated', 'closed', 'assigned'];

    const result = statuses.map(taskStatusToApi);

    expect(result).toEqual(['published', 'completed', 'completed', 'assigned']);
  });

  it('Given bigint amounts as strings and no currency, When mapping money, Then numbers in XOF are returned', () => {
    const min = '1000';

    const result = money(min, '2000', null);

    expect(result).toEqual({ currency: 'XOF', min: 1000, max: 2000 });
  });

  it('Given out of range paging values, When reading them, Then they are bounded', () => {
    const page = '0';

    const result = pageParams(page, '500');

    expect(result).toEqual({ page: 1, pageSize: 50, offset: 0 });
  });

  it('Given unreadable paging values, When reading them, Then the defaults apply', () => {
    const page = 'abc';

    const result = pageParams(page, 'xyz');

    expect(result).toEqual({ page: 1, pageSize: 10, offset: 0 });
  });

  it('Given more items after the current page, When building the page, Then has_more is true', () => {
    const items = [1, 2];

    const result = toPage(items, 12, 1, 10);

    expect(result.has_more).toBe(true);
  });

  it('Given a text date, When formatting it, Then it is returned unchanged', () => {
    const value = '2026-01-01T10:00:00Z';

    const result = iso(value);

    expect(result).toBe(value);
  });

  it('Given a contract month, When storing it, Then the first day of the month is used', () => {
    const month = '2024-03';

    const result = monthToDate(month);

    expect(result).toBe('2024-03-01');
  });

  it('Given a database date read as local midnight, When mapping it, Then the same month is returned', () => {
    const value = new Date(2023, 0, 1);

    const result = dateToMonth(value);

    expect(result).toBe('2023-01');
  });

  it('Given a text date, When mapping it to a month, Then the year and month are kept', () => {
    const value = '2022-06-01';

    const result = dateToMonth(value);

    expect(result).toBe('2022-06');
  });
});
