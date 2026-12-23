import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeService } from '../../core/theme/theme.service';
import { IdempotencyKeyStore } from '../../features/checkout/idempotency-key-store';
import { CrownIcon } from '../ui/crown-icon';
import { ThemeIcon } from '../ui/theme-icon';
import { BrandLogo } from './brand-logo';

@Component({
  selector: 'app-site-header',
  imports: [RouterLink, RouterLinkActive, BrandLogo, CrownIcon, ThemeIcon],
  templateUrl: './site-header.html',
  styleUrl: './site-header.css',
  host: {
    '(document:keydown.escape)': 'closeMenu(true)',
    '(document:click)': 'closeOnOutsideClick($event)',
  },
})
export class SiteHeader {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly checkoutStore = inject(IdempotencyKeyStore);
  protected readonly theme = inject(ThemeService);

  private readonly menuToggle = viewChild<ElementRef<HTMLButtonElement>>('menuToggle');

  protected readonly user = this.auth.currentUser;

  /** 手機版的漢堡選單是否展開；寬螢幕選單一律顯示，這個值不影響 */
  protected readonly menuOpen = signal(false);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** 確認訂單頁屬於結帳流程，不顯示導覽連結 */
  protected readonly inCheckout = computed(() => this.url().startsWith('/checkout/'));

  constructor() {
    // 點了選單裡的連結換頁後自動收起，不必再按一次關閉
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.menuOpen.set(false));
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  /** 按 Esc 關閉時把焦點還給漢堡按鈕，鍵盤使用者才不會迷失位置 */
  protected closeMenu(returnFocus: boolean): void {
    if (!this.menuOpen()) {
      return;
    }
    this.menuOpen.set(false);
    if (returnFocus) {
      this.menuToggle()?.nativeElement.focus();
    }
  }

  /** 點頁首以外的地方就收起選單；點選單裡面（含漢堡按鈕本身）交給各自的處理 */
  protected closeOnOutsideClick(event: MouseEvent): void {
    if (this.menuOpen() && !this.host.nativeElement.contains(event.target as Node)) {
      this.closeMenu(false);
    }
  }

  /**
   * 使用者主動登出：連同結帳暫存一起清掉，共用電腦時下一位使用者不會接手上一筆結帳。
   * token 到期被導回登入（authInterceptor）時則保留：重新登入回到確認頁後，
   * 重送仍用同一個 Idempotency-Key，萬一上一次其實已經成立，後端不會重複建單。
   */
  protected logout(): void {
    this.auth.logout();
    this.checkoutStore.clear();
    void this.router.navigate(['/login']);
  }
}
