import { Component } from '@angular/core';

@Component({
  selector: 'app-site-footer',
  template: `
    <footer class="site-footer">
      <p class="container">本網站為作品集展示用途，並非真實商店，所有商品與訂單皆為模擬資料。</p>
    </footer>
  `,
  styles: `
    .site-footer {
      margin-top: var(--space-8);
      padding-block: var(--space-4);
      border-top: 1px solid var(--color-border);
      color: var(--color-text-muted);
      font-size: var(--font-size-sm);
      text-align: center;
    }

    p {
      margin-block: 0;
    }
  `,
})
export class SiteFooter {}
