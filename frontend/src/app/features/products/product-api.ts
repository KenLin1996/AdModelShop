import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { Product } from './product.models';

@Injectable({ providedIn: 'root' })
export class ProductApi {
  private readonly http = inject(HttpClient);
  private products$: Observable<Product[]> | null = null;

  /**
   * 商品清單快取：在列表頁與其他頁之間來回切換，只會呼叫一次 API。
   * shareReplay 在請求失敗時不會保留結果，下次呼叫會重新發出請求，所以「重新載入」能正常運作。
   * 清單上的庫存只是參考，購買前的檢核與建立訂單一律以後端即時資料為準。
   */
  getProducts(): Observable<Product[]> {
    this.products$ ??= this.http
      .get<Product[]>('/api/products')
      .pipe(shareReplay({ bufferSize: 1, refCount: false }));
    return this.products$;
  }

  /** 下單成功後庫存已改變，清除快取讓下次進列表頁重新取得。 */
  invalidateProducts(): void {
    this.products$ = null;
  }
}
