import { makeProductDetail } from '../testing';
import { maxPurchasable, purchaseBlockReason } from './purchase-availability';

describe('purchase-availability', () => {
  it('maxPurchasable_takesSmallerOfRemainingLimitAndStock', () => {
    expect(maxPurchasable(makeProductDetail({ remainingLimit: 3, stock: 300 }))).toBe(3);
    expect(maxPurchasable(makeProductDetail({ remainingLimit: 3, stock: 2 }))).toBe(2);
    expect(maxPurchasable(makeProductDetail({ remainingLimit: 0, stock: 0 }))).toBe(0);
  });

  it('purchaseBlockReason_onSaleWithinLimit_returnsNull', () => {
    expect(purchaseBlockReason(makeProductDetail(), 'REGULAR')).toBeNull();
  });

  it.each([
    [{ status: 'NOT_ON_SALE_YET' as const }, 'VIP', 'NOT_ON_SALE_YET'],
    [{ status: 'SOLD_OUT' as const, stock: 0 }, 'VIP', 'SOLD_OUT'],
    [{ vipOnly: true }, 'REGULAR', 'MEMBER_ONLY'],
    [{ remainingLimit: 0, purchasedQuantity: 3 }, 'VIP', 'LIMIT_REACHED'],
  ] as const)('purchaseBlockReason_blocked_returnsReason (%j)', (overrides, tier, expected) => {
    expect(purchaseBlockReason(makeProductDetail(overrides), tier)).toBe(expected);
  });

  it('purchaseBlockReason_vipOnlyForVip_returnsNull', () => {
    expect(purchaseBlockReason(makeProductDetail({ vipOnly: true }), 'VIP')).toBeNull();
  });

  it('purchaseBlockReason_multipleReasons_returnsFirstByBackendOrder', () => {
    const product = makeProductDetail({
      status: 'NOT_ON_SALE_YET',
      vipOnly: true,
      remainingLimit: 0,
    });

    expect(purchaseBlockReason(product, 'REGULAR')).toBe('NOT_ON_SALE_YET');
  });
});
