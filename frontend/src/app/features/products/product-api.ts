import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { Product, ProductDetail } from './product.models';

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

  /**
   * 單一商品不快取：已購數量與剩餘庫存隨時會變，每次進詳情頁都取最新資料。
   * 商品代號經過 encodeURIComponent，網址被改成奇怪的值也不會組出別的 API 路徑。
   */
  getProduct(code: string): Observable<ProductDetail> {
    return this.http.get<ProductDetail>(`/api/products/${encodeURIComponent(code)}`);
  }

  /** 下單成功後庫存已改變，清除快取讓下次進列表頁重新取得。 */
  invalidateProducts(): void {
    this.products$ = null;
  }
}
