import { formatDate } from '@angular/common';
import { TAIWAN_TIME_ZONE } from '../../../core/time-zone';
import { CATEGORY_LABELS, ProductDetail } from '../product.models';

/** 規格表的一行；value 回傳 null 代表這項商品沒有這個資訊，該行不顯示。 */
export interface SpecRow {
  label: string;
  value: (product: ProductDetail) => string | null;
}

/**
 * 商品規格表的欄位清單。
 * 之後商品多了零件數、完成尺寸等欄位時，只要在這裡加一行，頁面版面不用改。
 */
export const SPEC_ROWS: readonly SpecRow[] = [
  { label: '商品代號', value: (p) => p.code },
  { label: '類別', value: (p) => CATEGORY_LABELS[p.category] },
  { label: '比例', value: (p) => p.scale },
  {
    label: '開賣時間',
    // formatDate 是函式，不會讀 date pipe 的全站預設時區，要自己帶
    value: (p) =>
      p.saleStartsAt
        ? `${formatDate(p.saleStartsAt, 'yyyy/MM/dd HH:mm', 'en-US', TAIWAN_TIME_ZONE)}（台灣時間）`
        : null,
  },
];

/** 依商品資料產生要顯示的規格列，略過沒有值的欄位。 */
export function buildSpecs(product: ProductDetail): { label: string; value: string }[] {
  return SPEC_ROWS.flatMap((row) => {
    const value = row.value(product);
    return value === null ? [] : [{ label: row.label, value }];
  });
}
