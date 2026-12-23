import { Component, input } from '@angular/core';
import { CrownIcon } from '../../shared/ui/crown-icon';
import { Product, STATUS_LABELS } from './product.models';

/**
 * 疊在商品圖片左上角的標籤，商品卡與商品詳情頁共用。
 * 只標示會影響「能不能買」的例外狀態：VIP 會員限定、尚未開賣、已售完；販售中是正常狀態，不另外標示。
 * 外層（圖片框）要設 position: relative。
 */
@Component({
  selector: 'app-product-badges',
  imports: [CrownIcon],
  template: `
    @let item = product();
    @if (item.vipOnly) {
      <span class="badge vip"><app-crown-icon />VIP 會員限定</span>
    }
    @if (item.status !== 'ON_SALE') {
      <span class="badge status status-{{ item.status }}">{{ statusLabels[item.status] }}</span>
    }
  `,
  styles: `
    :host {
      position: absolute;
      top: var(--space-2);
      left: var(--space-2);
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-1);
    }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1);
      padding: 0 var(--space-2);
      border-radius: 999px;
      font-size: var(--font-size-sm);
      font-weight: 600;
    }

    .vip {
      background: var(--color-highlight-bg);
      color: var(--color-highlight-text);
    }

    /* 狀態標籤用外框＋文字色，跟實心的 VIP 標籤區隔；尚未開賣是橘色（等待），已售完是紅色（買不到） */
    .status {
      border: 1px solid currentColor;
      background: var(--color-surface);
    }

    .status-NOT_ON_SALE_YET {
      color: var(--color-warning);
    }

    .status-SOLD_OUT {
      color: var(--color-danger);
    }
  `,
})
export class ProductBadges {
  readonly product = input.required<Pick<Product, 'vipOnly' | 'status'>>();

  protected readonly statusLabels = STATUS_LABELS;
}
