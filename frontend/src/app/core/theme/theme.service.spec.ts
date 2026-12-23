import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  const view = document.defaultView!;
  const originalMatchMedia = view.matchMedia;
  let systemDark: boolean;
  let notifySystemChange: () => void;

  /** 模擬系統的深淺色設定；change 事件由測試手動觸發 */
  function fakeMatchMedia(): MediaQueryList {
    const list = {
      get matches() {
        return systemDark;
      },
      addEventListener: (_type: string, listener: () => void) => (notifySystemChange = listener),
    };
    return list as unknown as MediaQueryList;
  }

  beforeEach(() => {
    systemDark = false;
    localStorage.clear();
    Object.defineProperty(view, 'matchMedia', { value: fakeMatchMedia, configurable: true });
  });

  afterEach(() => {
    Object.defineProperty(view, 'matchMedia', { value: originalMatchMedia, configurable: true });
    delete document.documentElement.dataset['theme'];
    localStorage.clear();
  });

  function create(): ThemeService {
    const service = TestBed.inject(ThemeService);
    TestBed.tick();
    return service;
  }

  it('notChosen_followsSystemAndLeavesHtmlAttributeUnset', () => {
    systemDark = true;

    const service = create();

    expect(service.current()).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBeUndefined();
  });

  it('notChosen_systemChangesWhileOpen_updatesCurrent', () => {
    const service = create();

    systemDark = true;
    notifySystemChange();

    expect(service.current()).toBe('dark');
  });

  it('toggle_switchesToOtherThemeAndRemembersIt', () => {
    const service = create();

    service.toggle();
    TestBed.tick();

    expect(service.current()).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem('shop.theme')).toBe('dark');
  });

  it('storedChoice_overridesSystem', () => {
    localStorage.setItem('shop.theme', 'light');
    systemDark = true;

    const service = create();

    expect(service.current()).toBe('light');
    expect(document.documentElement.dataset['theme']).toBe('light');
  });

  it('invalidStoredValue_isIgnored', () => {
    localStorage.setItem('shop.theme', 'purple');

    expect(create().current()).toBe('light');
  });
});
