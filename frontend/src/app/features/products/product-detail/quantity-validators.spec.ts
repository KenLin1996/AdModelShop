import { FormControl } from '@angular/forms';
import { integerValidator, maxPurchasableValidator } from './quantity-validators';

describe('quantity-validators', () => {
  it.each([[1], [99], [null], ['']])(
    'integerValidator_integerOrEmpty_returnsNull (%s)',
    (value) => {
      expect(integerValidator(new FormControl(value))).toBeNull();
    },
  );

  it.each([[1.5], [0.1]])('integerValidator_decimal_returnsError (%s)', (value) => {
    expect(integerValidator(new FormControl(value))).toEqual({ integer: true });
  });

  it('maxPurchasable_withinMax_returnsNull', () => {
    const validator = maxPurchasableValidator(() => 3);

    expect(validator(new FormControl(1))).toBeNull();
    expect(validator(new FormControl(3))).toBeNull();
  });

  it('maxPurchasable_overMax_returnsErrorWithMax', () => {
    const validator = maxPurchasableValidator(() => 3);

    expect(validator(new FormControl(4))).toEqual({ maxPurchasable: { max: 3, actual: 4 } });
  });

  it('maxPurchasable_readsLatestMaxOnEachValidation', () => {
    let max = 0;
    const control = new FormControl(2, { validators: maxPurchasableValidator(() => max) });
    expect(control.hasError('maxPurchasable')).toBe(true);

    // 模擬 API 資料到了以後上限改變：不用重建表單，重新驗證就會讀到新的上限
    max = 3;
    control.updateValueAndValidity();

    expect(control.valid).toBe(true);
  });

  it('maxPurchasable_emptyValue_leftToRequired', () => {
    expect(maxPurchasableValidator(() => 3)(new FormControl(null))).toBeNull();
  });
});
