import { OrderRequest } from '../orders/order.models';

/**
 * 把網址上的 ?product=&quantity= 轉成請求；格式不對回傳 null。
 * 網址可以被任意修改，這裡只擋明顯錯誤的值，其餘交給後端檢核。
 */
export function parseCheckoutRequest(
  product: string | undefined,
  quantity: string | undefined,
): OrderRequest | null {
  const code = product?.trim();
  const amount = Number(quantity);
  if (!code || !Number.isInteger(amount) || amount < 1) {
    return null;
  }
  return { productCode: code, quantity: amount };
}
