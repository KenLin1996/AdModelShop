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
