/**
 * 與後端 LoginRequest 相同的密碼規則：6～16 碼、至少一個英文字母與一個數字、只能是英數字。
 * 前端驗證只是即時提示，結果以後端為準。
 */
export const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{6,16}$/;
