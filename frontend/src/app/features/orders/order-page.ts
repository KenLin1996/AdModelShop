import { DatePipe, Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { RouterLink } from '@angular/router';
import { CheckoutSteps } from '../../shared/ui/checkout-steps';
import { CancelOrderDialog } from './cancel-order-dialog';
import { ErrorPanel } from '../../shared/ui/error-panel';
import { ProductApi } from '../products/product-api';
import { OrderApi } from './order-api';
import { ORDER_STATUS_LABELS, Order } from './order.models';
import { OrderSummary } from './order-summary';

type LoadState = 'loading' | 'loaded' | 'not-found' | 'error';

/**
 * 訂單頁：資料一律從 API 取得，重新整理或從網址直接進來都能顯示。
 * 剛下單完成時顯示成功畫面與結帳步驟；從「我的訂單」點進來則是一般的訂單明細。
 */
@Component({
  selector: 'app-order-page',
  imports: [DatePipe, RouterLink, ErrorPanel, OrderSummary, CheckoutSteps, CancelOrderDialog],
  templateUrl: './order-page.html',
  styleUrl: './order-page.css',
})
export class OrderPage implements OnInit {
  private readonly api = inject(OrderApi);
  private readonly productApi = inject(ProductApi);
  private readonly destroyRef = inject(DestroyRef);

  /** 路由參數 :id */
  readonly id = input.required<string>();

  /** 由確認頁導向時帶入；存在瀏覽器歷史紀錄中，重新整理後仍然保留 */
  protected readonly placed =
    (inject(Location).getState() as { placed?: boolean } | null)?.placed === true;

  protected readonly statusLabels = ORDER_STATUS_LABELS;
  protected readonly state = signal<LoadState>('loading');
  protected readonly order = signal<Order | null>(null);

  /** 剛下單完成而且還沒取消，才顯示成功畫面與結帳步驟；取消後改成一般的訂單明細 */
  protected readonly showPlaced = computed(
    () => this.placed && this.order()?.status !== 'CANCELLED',
  );

  protected readonly cancelling = signal(false);
  protected readonly cancelError = signal<string | null>(null);
  /** 取消成功的提示，放在 aria-live 區塊內，螢幕閱讀器會念出來 */
  protected readonly cancelled = signal(false);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.state.set('loading');
    this.api
      .getOrder(this.id())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (order) => {
          this.order.set(order);
          this.state.set('loaded');
        },
        // 別人的訂單後端也回 404，不透露訂單是否存在
        error: (error: HttpErrorResponse) =>
          this.state.set(error.status === 404 ? 'not-found' : 'error'),
      });
  }

  /** 由確認彈窗的「確定取消訂單」呼叫 */
  protected cancel(order: Order): void {
    if (this.cancelling()) {
      return;
    }
    this.cancelling.set(true);
    this.cancelError.set(null);
    this.api
      .cancelOrder(order.id)
      .pipe(
        finalize(() => this.cancelling.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.order.set(updated);
          this.cancelled.set(true);
          // 庫存已加回，回到商品列表時重新取得
          this.productApi.invalidateProducts();
        },
        // 後端重複取消也會成功，所以失敗時直接再按一次就好
        error: () => this.cancelError.set('取消失敗，請稍後再試一次。'),
      });
  }
}
