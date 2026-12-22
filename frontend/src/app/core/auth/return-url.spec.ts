import { safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it.each([
    ['/products/P003', '/products/P003'],
    ['/orders/20261222000001?from=checkout', '/orders/20261222000001?from=checkout'],
  ])('internalPath_returnsAsIs (%s)', (input, expected) => {
    expect(safeReturnUrl(input)).toBe(expected);
  });

  it.each([
    [null],
    [undefined],
    [''],
    ['https://evil.example.com'],
    ['//evil.example.com'],
    ['/\\evil.example.com'],
    ['javascript:alert(1)'],
    ['/login?returnUrl=/products'],
  ])('unsafeOrMissing_returnsProducts (%s)', (input) => {
    expect(safeReturnUrl(input)).toBe('/products');
  });
});
