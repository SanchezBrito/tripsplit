import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { fetchRate, parseRateResponse } from './frankfurter';

describe('parseRateResponse', () => {
  it('picks the requested rate', () => {
    expect(
      parseRateResponse(
        { amount: 1, base: 'EUR', date: '2027-03-12', rates: { JPY: 161.5 } },
        'JPY',
      ),
    ).toEqual({ value: 161.5, date: '2027-03-12' });
  });

  it('returns null for odd or incomplete answers', () => {
    expect(parseRateResponse({ date: '2027-03-12', rates: {} }, 'JPY')).toBeNull();
    expect(parseRateResponse({ rates: { JPY: -1 }, date: 'x' }, 'JPY')).toBeNull();
    expect(parseRateResponse('<html>', 'JPY')).toBeNull();
  });
});

describe('fetchRate', () => {
  const fetchMock = jest.fn<typeof fetch>();
  beforeEach(() => {
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });
  afterEach(() => {
    fetchMock.mockReset();
  });

  const reply = (body: unknown) =>
    fetchMock.mockResolvedValue({ ok: true, json: async () => body } as Response);

  it('does not call the network for the same currency', async () => {
    await expect(fetchRate('EUR', 'EUR', '2027-03-12', '2027-03-20')).resolves.toEqual({
      value: 1,
      date: '2027-03-12',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('asks for the rate of a past day', async () => {
    reply({ date: '2027-03-12', rates: { JPY: 161.5 } });
    await fetchRate('EUR', 'JPY', '2027-03-12', '2027-03-20');
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/v1/2027-03-12?base=EUR&symbols=JPY');
  });

  it('uses the latest rate for today and future days', async () => {
    reply({ date: '2027-03-19', rates: { JPY: 160 } });
    await fetchRate('EUR', 'JPY', '2027-04-01', '2027-03-20');
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/v1/latest?');
  });
});
