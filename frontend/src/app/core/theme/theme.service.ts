import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'shop.theme';

/**
 * 外觀主題：使用者沒切換過時跟隨系統設定；按過切換按鈕後記住選擇。
 * 選擇存在 localStorage（不是 sessionStorage），關掉瀏覽器再回來仍然記得；這不是敏感資料。
 * 實際換色由 CSS 處理：<html data-theme> 決定 color-scheme，各顏色變數用 light-dark() 取值。
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly root = this.document.documentElement;

  /** 使用者自己選的主題；null 代表沒選過，跟隨系統 */
  private readonly chosen = signal<Theme | null>(readStoredTheme());
  private readonly systemTheme = signal<Theme>('light');

  /** 目前畫面實際使用的主題 */
  readonly current = computed<Theme>(() => this.chosen() ?? this.systemTheme());

  constructor() {
    // 沒選過主題時，系統在使用中切換深淺色，畫面也要跟著換
    const media = this.document.defaultView?.matchMedia('(prefers-color-scheme: dark)');
    if (media) {
      const update = () => this.systemTheme.set(media.matches ? 'dark' : 'light');
      update();
      media.addEventListener('change', update);
    }

    effect(() => {
      const chosen = this.chosen();
      if (chosen) {
        this.root.dataset['theme'] = chosen;
        localStorage.setItem(STORAGE_KEY, chosen);
      } else {
        delete this.root.dataset['theme'];
      }
    });
  }

  /** 切換成目前主題的另一個 */
  toggle(): void {
    this.chosen.set(this.current() === 'dark' ? 'light' : 'dark');
  }
}

function readStoredTheme(): Theme | null {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === 'light' || stored === 'dark' ? stored : null;
}
