import { makeProductDetail } from '../testing';
import { buildSpecs } from './product-specs';

describe('product-specs', () => {
  it('buildSpecs_withSaleTime_listsAllRowsInTaiwanTime', () => {
    const specs = buildSpecs(
      makeProductDetail({ code: 'P004', saleStartsAt: '2027-01-01T02:00:00+00:00' }),
    );

    expect(specs).toEqual([
      { label: '商品代號', value: 'P004' },
      { label: '類別', value: '戰車' },
      { label: '比例', value: '1/35' },
      { label: '開賣時間', value: '2027/01/01 10:00（台灣時間）' },
    ]);
  });

  it('buildSpecs_withoutSaleTime_skipsSaleTimeRow', () => {
    const labels = buildSpecs(makeProductDetail({ saleStartsAt: null })).map((s) => s.label);

    expect(labels).not.toContain('開賣時間');
    expect(labels).toHaveLength(3);
  });
});
