import { parseCheckoutRequest } from './checkout-request';

describe('parseCheckoutRequest', () => {
  it('validParams_returnsRequest', () => {
    expect(parseCheckoutRequest('P001', '2')).toEqual({ productCode: 'P001', quantity: 2 });
  });

  it.each([
    [undefined, '1'],
    ['', '1'],
    ['P001', undefined],
    ['P001', '0'],
    ['P001', '-1'],
    ['P001', '1.5'],
    ['P001', 'abc'],
  ])('invalidParams_returnsNull (%s, %s)', (product, quantity) => {
    expect(parseCheckoutRequest(product, quantity)).toBeNull();
  });
});
