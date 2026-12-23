import { DatePipe, DecimalPipe, NgOptimizedImage } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ErrorPanel } from '../../../shared/ui/error-panel';
import { ProductApi } from '../product-api';
import { CATEGORY_LABELS, ProductDetail, STATUS_LABELS } from '../product.models';
import { maxPurchasable, purchaseBlockReason } from './purchase-availability';
import { integerValidator, maxPurchasableValidator } from './quantity-validators';

type LoadState = 'loading' | 'loaded' | 'not-found' | 'error';

@Component({
  selector: 'app-product-detail-page',
  imports: [ReactiveFormsModule, RouterLink, NgOptimizedImage, DecimalPipe, DatePipe, ErrorPanel],
  templateUrl: './product-detail-page.html',
  styleUrl: './product-detail-page.css',
})
export class ProductDetailPage implements OnInit {
  private readonly api = inject(ProductApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** 路由參數 :code（withComponentInputBinding） */
  readonly code = input.required<string>();

  protected readonly categoryLabels = CATEGORY_LABELS;
  protected readonly statusLabels = STATUS_LABELS;

  protected readonly state = signal<LoadState>('loading');
  protected readonly product = signal<ProductDetail | null>(null);

  protected readonly maxQuantity = computed(() => {
    const product = this.product();
    return product ? maxPurchasable(product) : 0;
  });
  protected readonly blockReason = computed(() => {
    const product = this.product();
    return product
      ? purchaseBlockReason(product, this.auth.currentUser()?.memberTier ?? null)
      : null;
  });

  protected readonly quantity = new FormControl(1, {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.min(1),
      integerValidator,
      maxPurchasableValidator(() => this.maxQuantity()),
    ],
  });
  /** 表單要綁 FormGroup，ngSubmit 才會觸發並攔下瀏覽器原生的送出（否則會重新載入頁面） */
  protected readonly form = new FormGroup({ quantity: this.quantity });

  // 路由參數在建構子執行時還沒綁定，要等到 ngOnInit 才讀得到
  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.state.set('loading');
    this.api
      .getProduct(this.code())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (product) => {
          this.product.set(product);
          this.state.set('loaded');
          this.syncFormWithProduct();
        },
        error: (error: HttpErrorResponse) =>
          this.state.set(error.status === 404 ? 'not-found' : 'error'),
      });
  }

  protected submit(): void {
    this.quantity.markAsTouched();
    if (this.quantity.invalid || this.quantity.disabled) {
      return;
    }
    // 只帶商品與數量；金額、庫存一律由確認頁呼叫後端檢核取得，不從前端傳過去
    void this.router.navigate(['/checkout/confirm'], {
      queryParams: { product: this.code(), quantity: this.quantity.value },
    });
  }

  /** 上限來自 API：資料到了以後重新驗證一次，不能買時停用輸入框。 */
  private syncFormWithProduct(): void {
    if (this.blockReason()) {
      this.quantity.disable();
    } else {
      this.quantity.enable();
      this.quantity.updateValueAndValidity();
    }
  }
}
