import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';

// 每個頁面都用 loadComponent 延遲載入：使用者進到該頁才下載那一頁的程式碼
export const routes: Routes = [
  {
    path: 'login',
    title: '會員登入｜AD 的模型選物店',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/login/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'products',
    title: '商品列表｜AD 的模型選物店',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/products/product-list/product-list-page').then((m) => m.ProductListPage),
  },
  {
    path: 'products/:code',
    title: '商品詳情｜AD 的模型選物店',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/products/product-detail/product-detail-page').then(
        (m) => m.ProductDetailPage,
      ),
  },
  {
    path: 'checkout/confirm',
    title: '確認訂單｜AD 的模型選物店',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/checkout/checkout-confirm-page').then((m) => m.CheckoutConfirmPage),
  },
  {
    path: 'orders',
    title: '我的訂單｜AD 的模型選物店',
    canActivate: [authGuard],
    loadComponent: () => import('./features/orders/order-list-page').then((m) => m.OrderListPage),
  },
  {
    path: 'orders/:id',
    title: '訂單明細｜AD 的模型選物店',
    canActivate: [authGuard],
    loadComponent: () => import('./features/orders/order-page').then((m) => m.OrderPage),
  },
  { path: '', pathMatch: 'full', redirectTo: 'products' },
  // 不存在的網址導到商品列表；未登入時再由 authGuard 導回登入頁
  { path: '**', redirectTo: 'products' },
];
