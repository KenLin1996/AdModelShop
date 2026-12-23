import { DatePipe, Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CheckoutSteps } from '../../shared/ui/checkout-steps';
import { ErrorPanel } from '../../shared/ui/error-panel';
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
  imports: [DatePipe, RouterLink, ErrorPanel, OrderSummary, CheckoutSteps],
  templateUrl: './order-page.html',
  styleUrl: './order-page.css',
})
export class OrderPage implements OnInit {
  private readonly api = inject(OrderApi);
  private readonly destroyRef = inject(DestroyRef);

  /** 路由參數 :id */
  readonly id = input.required<string>();

  /** 由確認頁導向時帶入；存在瀏覽器歷史紀錄中，重新整理後仍然保留 */
  protected readonly placed =
    (inject(Location).getState() as { placed?: boolean } | null)?.placed === true;

  protected readonly statusLabels = ORDER_STATUS_LABELS;
  protected readonly state = signal<LoadState>('loading');
  protected readonly order = signal<Order | null>(null);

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
}
