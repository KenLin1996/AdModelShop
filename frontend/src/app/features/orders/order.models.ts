/** 檢核與建立訂單共用的請求；只送商品與數量，金額一律由後端計算。 */
export interface OrderRequest {
  productCode: string;
  quantity: number;
}

/** 金額明細：確認頁的檢核結果與訂單成立頁共用。 */
export interface OrderAmounts {
  productCode: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  shippingFee: number;
  total: number;
}

/** POST /api/orders/validate 成功時的回應；不扣庫存。 */
export interface OrderValidation extends OrderAmounts {
  remainingStock: number;
  remainingLimit: number;
}

/** 對應後端 OrderStatus；付款不在範圍內，訂單成立後是「待付款」，付款前可以取消。 */
export type OrderStatus = 'PENDING_PAYMENT' | 'CANCELLED';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: '已成立（待付款）',
  CANCELLED: '已取消',
};

/** POST /api/orders 與 GET /api/orders/{id} 的回應。 */
export interface Order extends OrderAmounts {
  id: string;
  status: OrderStatus;
  /** ISO 8601 */
  createdAt: string;
}
