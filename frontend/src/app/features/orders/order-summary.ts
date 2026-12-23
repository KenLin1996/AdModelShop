import { DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { OrderAmounts } from './order.models';

/** 展示型元件：確認頁（檢核結果）與訂單成立頁共用的金額明細。金額全部來自後端。 */
@Component({
  selector: 'app-order-summary',
  imports: [DecimalPipe],
  templateUrl: './order-summary.html',
  styleUrl: './order-summary.css',
})
export class OrderSummary {
  readonly amounts = input.required<OrderAmounts>();
}
