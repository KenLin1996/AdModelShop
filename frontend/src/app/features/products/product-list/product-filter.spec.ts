import {
  countByCategory,
  filterByCategory,
  parseCategoryParam,
  toCategoryParam,
} from './product-filter';
import { SAMPLE_PRODUCTS } from '../testing';

describe('product-filter', () => {
  it.each([
    ['tank', 'TANK'],
    ['FIGHTER', 'FIGHTER'],
    ['Battleship', 'BATTLESHIP'],
  ])('parseCategoryParam_knownValue_returnsCategory (%s)', (value, expected) => {
    expect(parseCategoryParam(value)).toBe(expected);
  });

  it.each([[undefined], [null], [''], ['gundam'], ['tank ']])(
    'parseCategoryParam_missingOrUnknown_returnsNullForAll (%s)',
    (value) => {
      expect(parseCategoryParam(value)).toBeNull();
    },
  );

  it('toCategoryParam_roundTripsWithParse', () => {
    expect(toCategoryParam('BATTLESHIP')).toBe('battleship');
    expect(parseCategoryParam(toCategoryParam('BATTLESHIP'))).toBe('BATTLESHIP');
    expect(toCategoryParam(null)).toBeNull();
  });

  it('filterByCategory_category_returnsOnlyThatCategory', () => {
    expect(filterByCategory(SAMPLE_PRODUCTS, 'TANK').map((p) => p.code)).toEqual(['P001', 'P004']);
  });

  it('filterByCategory_null_returnsAllWithoutMutatingInput', () => {
    const result = filterByCategory(SAMPLE_PRODUCTS, null);

    expect(result).toEqual(SAMPLE_PRODUCTS);
    expect(result).not.toBe(SAMPLE_PRODUCTS);
  });

  it('countByCategory_countsEachCategoryIncludingZero', () => {
    expect(countByCategory(SAMPLE_PRODUCTS)).toEqual({ TANK: 2, FIGHTER: 1, BATTLESHIP: 1 });
    expect(countByCategory([])).toEqual({ TANK: 0, FIGHTER: 0, BATTLESHIP: 0 });
  });
});
