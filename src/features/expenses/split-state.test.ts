import { describe, expect, it } from '@jest/globals';

import { SplitError } from './split';
import { initialSplitState, parsePercent, toSplitInput, type SplitState } from './split-state';
import type { Expense } from './types';

const members = ['a', 'b', 'c'];

describe('parsePercent', () => {
  it('reads percentages as basis points', () => {
    expect(parsePercent('33,33')).toBe(3333);
    expect(parsePercent('50')).toBe(5000);
    expect(parsePercent('')).toBe(0);
    expect(parsePercent('abc')).toBeNull();
  });
});

describe('toSplitInput', () => {
  const base: SplitState = { mode: 'equal', included: ['a', 'c'], percents: {}, amounts: {} };

  it('keeps only the people included in an equal split, in member order', () => {
    expect(toSplitInput(base, members, 'EUR')).toEqual({
      mode: 'equal',
      participants: ['a', 'c'],
    });
  });

  it('parses percentages and amounts, empty meaning 0', () => {
    expect(
      toSplitInput({ ...base, mode: 'percent', percents: { a: '70', b: '30' } }, members, 'EUR'),
    ).toEqual({
      mode: 'percent',
      parts: [
        { userId: 'a', basisPoints: 7000 },
        { userId: 'b', basisPoints: 3000 },
        { userId: 'c', basisPoints: 0 },
      ],
    });
    expect(
      toSplitInput({ ...base, mode: 'amount', amounts: { a: '1.500' } }, members, 'JPY'),
    ).toEqual({
      mode: 'amount',
      parts: [
        { userId: 'a', amount: 1500 },
        { userId: 'b', amount: 0 },
        { userId: 'c', amount: 0 },
      ],
    });
  });

  it('rejects text that is not a number', () => {
    expect(() =>
      toSplitInput({ ...base, mode: 'amount', amounts: { a: '12x' } }, members, 'EUR'),
    ).toThrow(SplitError);
  });
});

describe('initialSplitState', () => {
  it('rebuilds the editor from a saved expense', () => {
    const expense = {
      splitMode: 'percent',
      currency: 'EUR',
      shares: [
        { userId: 'a', shareMinor: 700, weight: 7000 },
        { userId: 'b', shareMinor: 300, weight: 3000 },
      ],
    } as Expense;
    const state = initialSplitState(members, 'es', expense);
    expect(state.mode).toBe('percent');
    expect(state.percents).toEqual({ a: '70', b: '30' });
    expect(state.included).toEqual(['a', 'b']);
  });

  it('starts with everyone in equal parts', () => {
    expect(initialSplitState(members, 'es').included).toEqual(members);
  });
});
