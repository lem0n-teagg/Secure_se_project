// src/lib/validation/validatePassword.ts

import { _ } from 'svelte-i18n';
import { get } from 'svelte/store';

const t = get(_);

export function validatePassword(pw: string): string | null {
    if (pw.length < 12) { return t("errors.password.tooShort"); }
    if (!/\d/.test(pw)) { return t("errors.password.missingDigit"); }
    if (!/[a-z]/.test(pw)) { return t("errors.password.missingLowercase"); }
    if (!/[A-Z]/.test(pw)) { return t("errors.password.missingUppercase"); }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(pw)) { return t("errors.password.missingSpecial"); }
    return null;
}