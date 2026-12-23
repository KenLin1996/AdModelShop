import { Component, computed, input, output } from '@angular/core';
import { CATEGORY_LABELS, PRODUCT_CATEGORIES, ProductCategory } from '../product.models';

/**
 * 展示型元件：只依 input 畫出按鈕，點選時透過 output 通知父元件，
 * 不自己改網址或狀態。篩選狀態的唯一來源由父元件（網址）決定。
 */
@Component({
  selector: 'app-category-filter',
  templateUrl: './category-filter.html',
  styleUrl: './category-filter.css',
})
export class CategoryFilter {
  /** 目前選取的類別；null 代表「全部」 */
  readonly selected = input.required<ProductCategory | null>();
  readonly counts = input.required<Record<ProductCategory, number>>();

  readonly categoryChange = output<ProductCategory | null>();

  protected readonly categories = PRODUCT_CATEGORIES;
  protected readonly labels = CATEGORY_LABELS;
  protected readonly total = computed(() =>
    Object.values(this.counts()).reduce((sum, count) => sum + count, 0),
  );
}
