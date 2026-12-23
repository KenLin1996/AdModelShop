import { DatePipe, DecimalPipe, NgOptimizedImage } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CATEGORY_LABELS, Product, STATUS_LABELS } from '../product.models';

@Component({
  selector: 'app-product-card',
  imports: [NgOptimizedImage, RouterLink, DecimalPipe, DatePipe],
  templateUrl: './product-card.html',
  styleUrl: './product-card.css',
})
export class ProductCard {
  readonly product = input.required<Product>();
  /** 首屏的卡片優先載入圖片（影響 LCP），其他卡片延遲載入。 */
  readonly priority = input(false);

  protected readonly categoryLabel = computed(() => CATEGORY_LABELS[this.product().category]);
  protected readonly statusLabel = computed(() => STATUS_LABELS[this.product().status]);
}
