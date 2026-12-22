import { describe, expect, it } from 'vitest';
import { parseCategoryFilter } from '../../src/index.js';

describe('parseCategoryFilter', () => {
  it.each([undefined, '', ' , ', ':read, group:, a:b:, a:b:c:d'])(
    'omits an empty or malformed filter: %s',
    (value) => {
      expect(parseCategoryFilter(value)).toBeUndefined();
    }
  );

  it('keeps whole categories and distinct exclusions for the same category', () => {
    expect(parseCategoryFilter(' A, a, A : B, a:b, a:C, x:y, bad:: ')).toEqual({
      includeAll: false,
      categories: new Set(['a']),
      categoriesWithSubcategories: new Map([
        ['a', new Set(['b', 'c'])],
        ['x', new Set(['y'])],
      ]),
    });
  });
});
