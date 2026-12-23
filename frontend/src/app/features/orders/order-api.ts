import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Order, OrderRequest, OrderValidation } from './order.models';

@Injectable({ providedIn: 'root' })
export class OrderApi {
  private readonly http = inject(HttpClient);

  /** Step 2：檢核並取得金額摘要，不扣庫存。失敗時回 422 與錯誤清單。 */
  validate(request: OrderRequest): Observable<OrderValidation> {
    return this.http.post<OrderValidation>('/api/orders/validate', request);
  }

  /**
   * Step 3：建立訂單。同一次購買的重試必須帶同一個 Idempotency-Key，
   * 後端才會回傳第一次的結果，而不是再建一筆。
   */
  create(request: OrderRequest, idempotencyKey: string): Observable<Order> {
    return this.http.post<Order>('/api/orders', request, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey }),
    });
  }

  /** 我的訂單：後端依 token 只回傳自己的訂單，新的在前。 */
  listOrders(): Observable<Order[]> {
    return this.http.get<Order[]>('/api/orders');
  }

  /**
   * 取消待付款的訂單，後端會加回庫存。已取消的訂單再取消一次會直接回傳該訂單，
   * 所以重送是安全的，不需要 Idempotency-Key。
   */
  cancelOrder(id: string): Observable<Order> {
    return this.http.post<Order>(`/api/orders/${encodeURIComponent(id)}/cancel`, null);
  }

  /** 只能查自己的訂單；別人的或不存在的一律 404。 */
  getOrder(id: string): Observable<Order> {
    return this.http.get<Order>(`/api/orders/${encodeURIComponent(id)}`);
  }
}
