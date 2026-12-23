import { MemberTier } from '../../../core/auth/auth.models';
import { ProductDetail } from '../product.models';

/** 前端判斷「現在不能買」的原因；只用來提早提示，最後仍以後端檢核為準。 */
export type PurchaseBlockReason = 'NOT_ON_SALE_YET' | 'SOLD_OUT' | 'MEMBER_ONLY' | 'LIMIT_REACHED';

/** 還能買幾個：剩餘限購數量與庫存取較小值。 */
export function maxPurchasable(product: ProductDetail): number {
  return Math.max(0, Math.min(product.remainingLimit, product.stock));
}

/**
 * 只回傳最優先的一個原因，畫面上不用一次列出好幾條。
 * 「永遠買不到」的原因排在「暫時買不到」前面：一般會員看到 VIP 限定的預購商品時，
 * 要先知道自己不能買，而不是記下開賣時間、到時候回來才發現被擋。
 */
export function purchaseBlockReason(
  product: ProductDetail,
  memberTier: MemberTier | null,
): PurchaseBlockReason | null {
  if (product.vipOnly && memberTier !== 'VIP') {
    return 'MEMBER_ONLY';
  }
  if (product.status === 'SOLD_OUT' || product.stock <= 0) {
    return 'SOLD_OUT';
  }
  if (product.status === 'NOT_ON_SALE_YET') {
    return 'NOT_ON_SALE_YET';
  }
  if (product.remainingLimit <= 0) {
    return 'LIMIT_REACHED';
  }
  return null;
}
