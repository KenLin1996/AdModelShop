import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { ProductApi } from './product-api';
import { ProductCard } from './product-card';
import {
  countByCategory,
  filterByCategory,
  parseCategoryParam,
  toCategoryParam,
} from './product-filter';
import { CATEGORY_LABELS, PRODUCT_CATEGORIES, Product, ProductCategory } from './product.models';

type LoadState = 'loading' | 'loaded' | 'error';

@Component({
  selector: 'app-product-list-page',
  imports: [ProductCard],
  templateUrl: './product-list-page.html',
  styleUrl: './product-list-page.css',
})
export class ProductListPage {
  private readonly api = inject(ProductApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** 由網址 ?category= 帶入（withComponentInputBinding）；放在網址上，重新整理與分享連結都會保留篩選 */
  readonly category = input<string>();

  protected readonly categories = PRODUCT_CATEGORIES;
  protected readonly categoryLabels = CATEGORY_LABELS;
  /** 前幾張卡片在首屏，圖片優先載入 */
  protected readonly priorityCount = 2;

  protected readonly state = signal<LoadState>('loading');
  private readonly products = signal<Product[]>([]);

  protected readonly selectedCategory = computed(() => parseCategoryParam(this.category()));
  protected readonly visibleProducts = computed(() =>
    filterByCategory(this.products(), this.selectedCategory()),
  );
  protected readonly counts = computed(() => countByCategory(this.products()));
  protected readonly totalCount = computed(() => this.products().length);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.state.set('loading');
    this.api
      .getProducts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (products) => {
          this.products.set(products);
          this.state.set('loaded');
        },
        // 401 由 Interceptor 導回登入頁；其他錯誤在頁面上顯示並可重新載入
        error: () => this.state.set('error'),
      });
  }

  protected selectCategory(category: ProductCategory | null): void {
    void this.router.navigate([], {
      queryParams: { category: toCategoryParam(category) },
      queryParamsHandling: 'merge',
    });
  }
}
