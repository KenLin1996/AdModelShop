import { PRODUCT_CATEGORIES, Product, ProductCategory } from '../product.models';

/**
 * 網址上的類別參數（?category=tank）轉成類別；沒有或不認得的值一律當成「全部」（null），
 * 使用者亂改網址也不會出錯。
 */
export function parseCategoryParam(value: string | null | undefined): ProductCategory | null {
  const upper = value?.toUpperCase();
  return PRODUCT_CATEGORIES.find((category) => category === upper) ?? null;
}

export function toCategoryParam(category: ProductCategory | null): string | null {
  return category?.toLowerCase() ?? null;
}

export function filterByCategory(
  products: readonly Product[],
  category: ProductCategory | null,
): Product[] {
  return category === null
    ? [...products]
    : products.filter((product) => product.category === category);
}

export function countByCategory(products: readonly Product[]): Record<ProductCategory, number> {
  const counts: Record<ProductCategory, number> = { TANK: 0, FIGHTER: 0, BATTLESHIP: 0 };
  for (const product of products) {
    counts[product.category]++;
  }
  return counts;
}
