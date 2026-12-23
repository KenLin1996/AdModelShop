import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import {
  Observable,
  Subject,
  Subscription,
  catchError,
  exhaustMap,
  finalize,
  map,
  of,
  take,
  timer,
} from 'rxjs';
import {
  ApiErrorItem,
  readProblemDetails,
  readRetryAfterSeconds,
} from '../../core/api/problem-details';
import { CheckoutSteps } from '../../shared/ui/checkout-steps';
import { ErrorPanel } from '../../shared/ui/error-panel';
import { OrderApi } from '../orders/order-api';
import { Order, OrderRequest, OrderValidation } from '../orders/order.models';
import { OrderSummary } from '../orders/order-summary';
import { ProductApi } from '../products/product-api';
import { parseCheckoutRequest } from './checkout-request';
import { IdempotencyKeyStore } from './idempotency-key-store';

type PageState = 'invalid' | 'validating' | 'valid' | 'rejected' | 'error';

type CreateResult = { ok: true; order: Order } | { ok: false; error: HttpErrorResponse };

/** 沒有 Retry-After 標頭時的保守等待秒數 */
const DEFAULT_RETRY_SECONDS = 5;

@Component({
  selector: 'app-checkout-confirm-page',
  imports: [RouterLink, ErrorPanel, OrderSummary, CheckoutSteps],
  templateUrl: './checkout-confirm-page.html',
  styleUrl: './checkout-confirm-page.css',
})
export class CheckoutConfirmPage implements OnInit {
  private readonly orderApi = inject(OrderApi);
  private readonly productApi = inject(ProductApi);
  private readonly keyStore = inject(IdempotencyKeyStore);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** 網址 ?product=&quantity=：重新整理也能還原這一頁 */
  readonly product = input<string>();
  readonly quantity = input<string>();

  protected readonly state = signal<PageState>('validating');
  protected readonly validation = signal<OrderValidation | null>(null);
  protected readonly rejections = signal<ApiErrorItem[]>([]);

  protected readonly submitting = signal(false);
  protected readonly submitError = signal<string | null>(null);
  protected readonly retryAfterSeconds = signal(0);
  /** 給螢幕閱讀器的訊息只在開始倒數時設定一次，避免每秒都被念一次 */
  protected readonly announcement = signal('');

  private request: OrderRequest | null = null;
  private idempotencyKey = '';
  private countdown?: Subscription;

  /**
   * 防重複送出：exhaustMap 在請求進行中會忽略新的點擊，
   * 按鈕 disabled 是另一道（按鈕有時來不及更新，例如快速連點或按 Enter）。
   */
  private readonly submitClicks = new Subject<void>();

  constructor() {
    this.submitClicks
      .pipe(
        exhaustMap(() => this.createOrder()),
        takeUntilDestroyed(),
      )
      .subscribe((result) => this.handleCreateResult(result));
  }

  ngOnInit(): void {
    this.request = parseCheckoutRequest(this.product(), this.quantity());
    if (!this.request) {
      this.state.set('invalid');
      return;
    }
    // 同一次購買（同商品、同數量）沿用同一個 key，重新整理也一樣
    this.idempotencyKey = this.keyStore.getOrCreate(
      this.request.productCode,
      this.request.quantity,
    );
    this.validate();
  }

  protected validate(): void {
    if (!this.request) {
      return;
    }
    this.state.set('validating');
    this.orderApi
      .validate(this.request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (validation) => {
          this.validation.set(validation);
          this.state.set('valid');
        },
        error: (error: HttpErrorResponse) => this.handleValidateError(error),
      });
  }

  protected confirm(): void {
    // 送出中的重複點擊不在這裡擋，交給 exhaustMap 忽略
    if (this.state() !== 'valid' || this.retryAfterSeconds() > 0) {
      return;
    }
    this.submitClicks.next();
  }

  protected productLink(): string[] {
    return ['/products', this.request?.productCode ?? ''];
  }

  private createOrder(): Observable<CreateResult> {
    const request = this.request;
    if (!request) {
      return of();
    }
    this.submitting.set(true);
    this.submitError.set(null);
    return this.orderApi.create(request, this.idempotencyKey).pipe(
      map((order): CreateResult => ({ ok: true, order })),
      // 錯誤在內層轉成結果，外層的點擊串流才不會因為一次失敗就結束
      catchError((error: HttpErrorResponse) => of<CreateResult>({ ok: false, error })),
      finalize(() => this.submitting.set(false)),
    );
  }

  private handleCreateResult(result: CreateResult): void {
    if (result.ok) {
      this.keyStore.clear();
      // 庫存已改變，回到列表時重新取得
      this.productApi.invalidateProducts();
      // replaceUrl：按上一頁不會回到確認頁再送一次
      // state 讓訂單頁知道是「剛成立」，顯示成功畫面；從「我的訂單」點進去則顯示一般明細
      void this.router.navigate(['/orders', result.order.id], {
        replaceUrl: true,
        state: { placed: true },
      });
      return;
    }

    const { error } = result;
    if (error.status === 422) {
      // 建單時才被擋（例如剛好被搶光）：這次購買結束，下次要用新的 key
      this.keyStore.clear();
      this.rejections.set(toErrorItems(error));
      this.state.set('rejected');
    } else if (error.status === 429) {
      this.startCountdown(readRetryAfterSeconds(error) ?? DEFAULT_RETRY_SECONDS);
    } else if (error.status !== 401) {
      // 連線中斷或伺服器錯誤：可能其實已經建立成功，沿用同一個 key 重送，後端會回傳同一筆訂單
      this.submitError.set('送出失敗，請再按一次「確認購買」。重新送出不會重複建立訂單。');
    }
  }

  private handleValidateError(error: HttpErrorResponse): void {
    if (error.status === 422) {
      this.rejections.set(toErrorItems(error));
      this.state.set('rejected');
    } else if (error.status === 400) {
      this.state.set('invalid');
    } else if (error.status !== 401) {
      this.state.set('error');
    }
  }

  private startCountdown(seconds: number): void {
    this.countdown?.unsubscribe();
    this.retryAfterSeconds.set(seconds);
    this.announcement.set(`目前購買人數眾多，請 ${seconds} 秒後再試`);
    this.countdown = timer(1000, 1000)
      .pipe(take(seconds), takeUntilDestroyed(this.destroyRef))
      .subscribe((tick) => this.retryAfterSeconds.set(seconds - tick - 1));
  }
}

function toErrorItems(error: HttpErrorResponse): ApiErrorItem[] {
  const errors = readProblemDetails(error)?.errors;
  return Array.isArray(errors) && errors.length > 0
    ? errors
    : [{ code: 'UNKNOWN', message: '訂單檢核未通過，請回商品頁重新選擇。' }];
}
