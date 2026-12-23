import { Injectable } from '@angular/core';

const STORAGE_KEY = 'shop.checkout';

interface StoredCheckout {
  productCode: string;
  quantity: number;
  key: string;
}

/**
 * 保存「這一次購買」的 Idempotency-Key。
 *
 * 只放在元件裡的話，使用者在送出後重新整理頁面，會拿到新的 key，
 * 後端就把重送當成另一筆訂單。存在 sessionStorage 可以撐過重新整理；
 * 關掉分頁就清除，也不會跟其他分頁共用。
 *
 * 一次只保存一筆：商品或數量不同就是另一次購買，換新的 key
 * （沿用舊 key 但內容不同，後端會回 IDEMPOTENCY_KEY_REUSED）。
 */
@Injectable({ providedIn: 'root' })
export class IdempotencyKeyStore {
  getOrCreate(productCode: string, quantity: number): string {
    const stored = this.read();
    if (stored?.productCode === productCode && stored.quantity === quantity) {
      return stored.key;
    }
    const key = crypto.randomUUID();
    const checkout: StoredCheckout = { productCode, quantity, key };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(checkout));
    return key;
  }

  /** 訂單建立成功後呼叫：下一次購買要用新的 key。 */
  clear(): void {
    sessionStorage.removeItem(STORAGE_KEY);
  }

  private read(): StoredCheckout | null {
    try {
      const value: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null');
      return isStoredCheckout(value) ? value : null;
    } catch {
      return null;
    }
  }
}

function isStoredCheckout(value: unknown): value is StoredCheckout {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const item = value as Record<string, unknown>;
  return (
    typeof item['productCode'] === 'string' &&
    typeof item['quantity'] === 'number' &&
    typeof item['key'] === 'string'
  );
}
