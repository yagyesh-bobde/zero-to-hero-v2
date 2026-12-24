import { expect, it } from 'vitest';
import { mayRefresh } from '../../src/r2n/refresh';

it('refreshes by itself once, then waits', () => {
  expect(mayRefresh(null, 1_000_000)).toBe(true);
  expect(mayRefresh('999000', 1_000_000)).toBe(false);
  expect(mayRefresh('900000', 1_000_000)).toBe(true);
  expect(mayRefresh('not a number', 1_000_000)).toBe(true);
});
