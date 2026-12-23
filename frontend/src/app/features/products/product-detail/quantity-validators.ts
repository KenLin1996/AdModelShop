import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** 數量必須是整數（type="number" 仍可輸入 1.5）。空值交給 required 處理。 */
export const integerValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const value: unknown = control.value;
  if (value === null || value === '') {
    return null;
  }
  return Number.isInteger(value) ? null : { integer: true };
};

/**
 * 數量不能超過「目前還能買幾個」。
 * 上限用函式傳入而不是固定數字：上限來自 API，資料載入或重新整理後會改變，
 * 驗證時才讀取最新的值，不需要重建表單或替換驗證器。
 * 這只是提示，真正的檢核在後端。
 */
export function maxPurchasableValidator(getMax: () => number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    if (typeof value !== 'number' || Number.isNaN(value)) {
      return null;
    }
    const max = getMax();
    return value > max ? { maxPurchasable: { max, actual: value } } : null;
  };
}
