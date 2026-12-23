import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { BoxIcon } from '../../shared/ui/box-icon';
import { ErrorPanel } from '../../shared/ui/error-panel';
import { OrderApi } from './order-api';
import { ORDER_STATUS_LABELS, Order } from './order.models';

type LoadState = 'loading' | 'loaded' | 'error';

/** 我的訂單：列出目前登入者的訂單，點進去看明細。 */
@Component({
  selector: 'app-order-list-page',
  imports: [DatePipe, DecimalPipe, RouterLink, ErrorPanel, BoxIcon],
  templateUrl: './order-list-page.html',
  styleUrl: './order-list-page.css',
})
export class OrderListPage implements OnInit {
  private readonly api = inject(OrderApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly statusLabels = ORDER_STATUS_LABELS;
  protected readonly state = signal<LoadState>('loading');
  protected readonly orders = signal<Order[]>([]);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.state.set('loading');
    this.api
      .listOrders()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (orders) => {
          this.orders.set(orders);
          this.state.set('loaded');
        },
        error: () => this.state.set('error'),
      });
  }
}
