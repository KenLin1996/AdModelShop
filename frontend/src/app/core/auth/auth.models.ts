/** 對應後端 MemberTier 列舉（JSON 為大寫底線格式）。 */
export type MemberTier = 'VIP' | 'REGULAR';

export const MEMBER_TIER_LABELS: Record<MemberTier, string> = {
  VIP: 'VIP 會員',
  REGULAR: '一般會員',
};

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserSummary {
  name: string;
  maskedEmail: string;
  memberTier: MemberTier;
}

/** POST /api/auth/login 的回應。 */
export interface LoginResponse {
  accessToken: string;
  /** ISO 8601 時間字串 */
  expiresAt: string;
  user: UserSummary;
}

/** 前端保存的登入狀態；到期時間轉成毫秒數，方便直接跟 Date.now() 比較。 */
export interface AuthSession {
  accessToken: string;
  expiresAt: number;
  user: UserSummary;
}
