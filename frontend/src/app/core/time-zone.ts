import { DATE_PIPE_DEFAULT_OPTIONS } from '@angular/common';
import { Provider } from '@angular/core';

/**
 * 開賣時間是店家公告的營運時間（跟社群貼文、客服、後端錯誤訊息說法一致），
 * 所以畫面一律用台灣時間顯示，不跟著瀏覽器的時區變；開賣時間旁另外標示「台灣時間」，
 * 外國使用者才知道要自己換算。
 */
export const TAIWAN_TIME_ZONE = '+0800';

/** 全站 date pipe 的預設時區；範本只寫格式，不必每個地方重複時區。 */
export function provideTaiwanTimeZone(): Provider {
  return { provide: DATE_PIPE_DEFAULT_OPTIONS, useValue: { timezone: TAIWAN_TIME_ZONE } };
}
