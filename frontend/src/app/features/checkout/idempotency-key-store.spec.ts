import { TestBed } from '@angular/core/testing';
import { IdempotencyKeyStore } from './idempotency-key-store';

describe('IdempotencyKeyStore', () => {
  let store: IdempotencyKeyStore;

  beforeEach(() => {
    store = TestBed.inject(IdempotencyKeyStore);
  });

  afterEach(() => sessionStorage.clear());

  it('getOrCreate_sameProductAndQuantity_returnsSameKey', () => {
    const first = store.getOrCreate('P001', 2);

    // 模擬重新整理：新的服務實例，只靠 sessionStorage 還原
    const afterReload = new IdempotencyKeyStore().getOrCreate('P001', 2);

    expect(afterReload).toBe(first);
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('getOrCreate_differentQuantity_returnsNewKey', () => {
    const first = store.getOrCreate('P001', 2);

    expect(store.getOrCreate('P001', 3)).not.toBe(first);
  });

  it('getOrCreate_differentProduct_returnsNewKey', () => {
    const first = store.getOrCreate('P001', 2);

    expect(store.getOrCreate('P002', 2)).not.toBe(first);
  });

  it('clear_nextPurchaseGetsNewKey', () => {
    const first = store.getOrCreate('P001', 2);

    store.clear();

    expect(store.getOrCreate('P001', 2)).not.toBe(first);
  });

  it('corruptedStorage_createsNewKey', () => {
    sessionStorage.setItem('shop.checkout', '{not json');

    expect(store.getOrCreate('P001', 2)).toMatch(/^[0-9a-f-]{36}$/);
  });
});
