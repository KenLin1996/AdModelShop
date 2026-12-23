/** 對應後端 ProductCategory 列舉（JSON 為大寫底線格式）。 */
export type ProductCategory = 'TANK' | 'FIGHTER' | 'BATTLESHIP';

/** 對應後端 ProductStatus；狀態由後端依開賣時間與庫存即時計算。 */
export type ProductStatus = 'NOT_ON_SALE_YET' | 'ON_SALE' | 'SOLD_OUT';

/** GET /api/products 的一筆商品。 */
export interface Product {
  code: string;
  name: string;
  category: ProductCategory;
  scale: string;
  price: number;
  stock: number;
  purchaseLimit: number;
  vipOnly: boolean;
  status: ProductStatus;
  /** ISO 8601；沒有開賣時間限制時為 null */
  saleStartsAt: string | null;
  imageUrl: string;
}

/** GET /api/products/{code}：多了依目前登入者計算的已購數量與剩餘可買數量。 */
export interface ProductDetail extends Product {
  purchasedQuantity: number;
  /** 限購數量 − 已購數量（未考慮庫存） */
  remainingLimit: number;
  /** 全店共用的運費規則；實際運費以檢核結果為準 */
  shipping: ShippingRule;
}

export interface ShippingRule {
  fee: number;
  freeThreshold: number;
}

export const PRODUCT_CATEGORIES: readonly ProductCategory[] = ['TANK', 'FIGHTER', 'BATTLESHIP'];

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  TANK: '戰車',
  FIGHTER: '戰鬥機',
  BATTLESHIP: '戰艦',
};

export const STATUS_LABELS: Record<ProductStatus, string> = {
  NOT_ON_SALE_YET: '尚未開賣',
  ON_SALE: '販售中',
  SOLD_OUT: '已售完',
};
