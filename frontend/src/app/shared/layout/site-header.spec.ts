import { provideHttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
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
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter([
          { path: 'login', component: EmptyPage },
          { path: 'products', component: EmptyPage },
          { path: 'products/:code', component: EmptyPage },
          { path: 'orders/:id', component: EmptyPage },
        ]),
      ],
    });
  });

  async function renderAt(url: string): Promise<HTMLElement> {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    const fixture = TestBed.createComponent(HeaderHost);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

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

      expect(link?.textContent).toContain('商品列表');
      expect(link?.getAttribute('aria-current')).toBe('page');
    },
  );

  it('does not mark the product list link as current on other pages', async () => {
    storeSession();

    const element = await renderAt('/orders/20261223000001');

    expect(element.querySelector('nav a')?.hasAttribute('aria-current')).toBe(false);
  });
});
