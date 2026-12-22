const DEFAULT_URL = '/products';

/**
 * 登入後要回到的網址，只接受站內路徑。
 * 否則攻擊者可以寄出 /login?returnUrl=https://假網站 的連結，使用者登入後被導到釣魚頁（開放式重新導向）。
 */
export function safeReturnUrl(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return DEFAULT_URL;
  }
  // 避免登入後又回到登入頁
  return value.startsWith('/login') ? DEFAULT_URL : value;
}
