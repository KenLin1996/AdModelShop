import { provideHttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { storeSession } from '../../core/auth/testing';
import { SiteHeader } from './site-header';

@Component({ template: '' })
class EmptyPage {}

@Component({
  imports: [SiteHeader],
  template: '<app-site-header />',
})
class HeaderHost {}

describe('SiteHeader', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter([
          { path: 'login', component: EmptyPage },
          { path: 'products', component: EmptyPage },
          { path: 'products/:code', component: EmptyPage },
          { path: 'orders', component: EmptyPage },
          { path: 'orders/:id', component: EmptyPage },
          { path: 'checkout/confirm', component: EmptyPage },
        ]),
      ],
    });
  });

  let fixture: ComponentFixture<HeaderHost>;

  async function renderAt(url: string): Promise<HTMLElement> {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    fixture = TestBed.createComponent(HeaderHost);
    // 點擊「頁首以外的地方」要在 document 上找得到元素，所以掛進頁面
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  afterEach(() => {
    fixture?.nativeElement.remove();
    delete document.documentElement.dataset['theme'];
  });

  const menuToggle = (element: HTMLElement) =>
    element.querySelector<HTMLButtonElement>('.menu-toggle')!;

  it('shows the store name and tagline without the navigation bar when logged out', async () => {
    const element = await renderAt('/login');

    expect(element.querySelector('.brand')?.textContent).toContain('AD 的模型選物店');
    expect(element.querySelector('.brand')?.textContent).toContain('限量模型搶購');
    expect(element.querySelector('nav')).toBeNull();
  });

  it('hides the logo from screen readers because the store name is right next to it', async () => {
    const element = await renderAt('/login');

    expect(element.querySelector('app-brand-logo svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it.each(['/products', '/products/P001'])(
    'marks the product list link as the current page on %s',
    async (url) => {
      storeSession();

      const element = await renderAt(url);
      const link = element.querySelector('nav a');

      expect(link?.textContent).toContain('商品');
      expect(link?.getAttribute('aria-current')).toBe('page');
    },
  );

  it('does not mark the product list link as current on other pages', async () => {
    storeSession();

    const element = await renderAt('/orders/20261223000001');

    expect(element.querySelector('nav a')?.hasAttribute('aria-current')).toBe(false);
  });

  it('hides the navigation links during checkout', async () => {
    storeSession();

    const element = await renderAt('/checkout/confirm');

    expect(element.querySelector('nav')).toBeNull();
    expect(element.querySelector('.logout')).not.toBeNull();
  });

  it('clears the session and the pending checkout on logout', async () => {
    storeSession();
    sessionStorage.setItem(
      'shop.checkout',
      JSON.stringify({ productCode: 'P001', quantity: 1, key: 'k1' }),
    );
    const element = await renderAt('/checkout/confirm');

    element.querySelector<HTMLButtonElement>('.logout')!.click();
    await fixture.whenStable();

    expect(sessionStorage.getItem('shop.session')).toBeNull();
    expect(sessionStorage.getItem('shop.checkout')).toBeNull();
    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('shows a crown with screen reader text before a VIP member name', async () => {
    storeSession();

    const element = await renderAt('/products');
    const name = element.querySelector('.account-name');

    expect(name?.querySelector('app-crown-icon')).not.toBeNull();
    expect(name?.querySelector('.visually-hidden')?.textContent).toBe('VIP 會員');
    expect(name?.textContent).toContain('王小明');
  });

  it('shows only the name for a regular member', async () => {
    storeSession({
      user: { name: '陳小華', maskedEmail: 'm**@example.com', memberTier: 'REGULAR' },
    });

    const element = await renderAt('/products');

    expect(element.querySelector('.vip-mark')).toBeNull();
    expect(element.querySelector('.account-name')?.textContent?.trim()).toBe('陳小華');
  });

  it('toggles the menu and closes it when clicking outside the header', async () => {
    storeSession();
    const element = await renderAt('/products');

    menuToggle(element).click();
    await fixture.whenStable();
    expect(menuToggle(element).getAttribute('aria-expanded')).toBe('true');

    // 點選單裡面不會關閉
    element.querySelector<HTMLElement>('.account-name')!.click();
    await fixture.whenStable();
    expect(menuToggle(element).getAttribute('aria-expanded')).toBe('true');

    document.body.click();
    await fixture.whenStable();
    expect(menuToggle(element).getAttribute('aria-expanded')).toBe('false');
  });

  it('closes the menu with Escape and returns focus to the toggle button', async () => {
    storeSession();
    const element = await renderAt('/products');
    menuToggle(element).click();
    await fixture.whenStable();

    // jsdom 呼叫 focus() 後不一定更新 activeElement，改確認是對漢堡按鈕呼叫 focus()
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();

    expect(menuToggle(element).getAttribute('aria-expanded')).toBe('false');
    expect(focus.mock.contexts).toEqual([menuToggle(element)]);
  });

  it('switches to the other theme and updates the button label', async () => {
    const element = await renderAt('/login');
    const button = element.querySelector<HTMLButtonElement>('.theme-toggle')!;
    const before = document.documentElement.dataset['theme'] ?? 'system';

    button.click();
    await fixture.whenStable();

    const after = document.documentElement.dataset['theme'];
    expect(after).not.toBe(before);
    expect(button.textContent).toContain(after === 'dark' ? '切換為淺色' : '切換為深色');
  });
});
