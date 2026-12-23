import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

// 暫時的頁面：商品詳情與數量輸入在下一個功能實作
@Component({
  selector: 'app-product-detail-page',
  imports: [RouterLink],
  template: `
    <h1>商品 {{ code() }}</h1>
    <p>購買流程建置中。</p>
    <a routerLink="/products">回商品列表</a>
  `,
})
export class ProductDetailPage {
  readonly code = input.required<string>();
}
