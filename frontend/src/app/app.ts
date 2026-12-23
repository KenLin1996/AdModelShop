import { Component, ElementRef, viewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteFooter } from './shared/layout/site-footer';
import { SiteHeader } from './shared/layout/site-header';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SiteHeader, SiteFooter],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly mainContent = viewChild.required<ElementRef<HTMLElement>>('mainContent');

  /**
   * index.html 設了 <base href="/">，「#main」會被解析成「/#main」而換頁，
   * 所以攔下預設行為，直接把焦點移到主要內容。
   */
  protected skipToMain(event: Event): void {
    event.preventDefault();
    this.mainContent().nativeElement.focus();
  }
}
