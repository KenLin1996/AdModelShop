import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
  });

  it('renders the header, main content area and non-commercial footer notice', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('header')?.textContent).toContain('AD 的模型選物店');
    expect(element.querySelector('main')).not.toBeNull();
    expect(element.querySelector('footer')?.textContent).toContain('並非真實商店');
  });

  it('moves focus to the main content when the skip link is used, without changing the URL', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const skipLink = element.querySelector<HTMLAnchorElement>('a.skip-link')!;
    const main = element.querySelector<HTMLElement>('main')!;

    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    skipLink.dispatchEvent(event);

    expect(skipLink.textContent).toContain('跳到主要內容');
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(main);
  });
});
