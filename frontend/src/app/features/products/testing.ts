import { Product, ProductDetail } from './product.models';

/** 測試用商品資料；只覆寫該測試在意的欄位。 */
export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    code: 'P001',
    name: '1/35 二戰德軍 虎式戰車',
    category: 'TANK',
    scale: '1/35',
    price: 1200,
    stock: 300,
    purchaseLimit: 3,
    vipOnly: false,
    status: 'ON_SALE',
    saleStartsAt: null,
    imageUrl: '/images/p001.webp',
    ...overrides,
  };
}

export const SAMPLE_PRODUCTS: Product[] = [
  makeProduct(),
  makeProduct({ code: 'P002', name: '零式艦上戰鬥機', category: 'FIGHTER' }),
  makeProduct({ code: 'P003', name: '大和號戰艦', category: 'BATTLESHIP', vipOnly: true }),
  makeProduct({ code: 'P004', name: '雪曼戰車', category: 'TANK', status: 'NOT_ON_SALE_YET' }),
];

export function makeProductDetail(overrides: Partial<ProductDetail> = {}): ProductDetail {
  return {
    ...makeProduct(),
    purchasedQuantity: 0,
    remainingLimit: 3,
    shipping: { fee: 100, freeThreshold: 2000 },
    ...overrides,
  };
}
