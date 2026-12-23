import { AuthSession } from './auth.models';

/** 測試用：直接寫入 sessionStorage，模擬「之前已經登入過」。 */
export function storeSession(overrides: Partial<AuthSession> = {}): AuthSession {
  const session: AuthSession = {
    accessToken: 'test-token',
    expiresAt: Date.now() + 15 * 60 * 1000,
    user: { name: '王小明', maskedEmail: 'v**@example.com', memberTier: 'VIP' },
    ...overrides,
  };
  sessionStorage.setItem('shop.session', JSON.stringify(session));
  return session;
}
