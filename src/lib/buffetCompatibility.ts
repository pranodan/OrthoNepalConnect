export interface ImportRow { name: string; institution: string; category: string; legacy_id?: string; token?: string; token_status?: string; day1_eligible?: boolean; day2_eligible?: boolean; dinner_eligible?: boolean; day1_redeemed?: boolean; day2_redeemed?: boolean; dinner_redeemed?: boolean; }
export function legacyBoolean(value: unknown, fallback: boolean): boolean { if (typeof value === 'boolean') return value; const text = String(value ?? '').trim().toLowerCase(); if (['1','true','yes','y'].includes(text)) return true; if (['0','false','no','n'].includes(text)) return false; return fallback; }
export function buffetRow(row: Record<string, unknown>): ImportRow {
 return { name: String(row.full_name || row.name || '').trim(), institution: String(row.institution || '').trim(), category: String(row.category || 'Delegate').trim(), legacy_id: String(row.participant_id || '').trim(), token: String(row.qr_token || '').trim().toLowerCase(), token_status: String(row.token_status || 'ACTIVE'), day1_eligible: legacyBoolean(row.day1_eligible, true), day2_eligible: legacyBoolean(row.day2_eligible, true), dinner_eligible: legacyBoolean(row.dinner_eligible, true), day1_redeemed: legacyBoolean(row.day1_redeemed, false), day2_redeemed: legacyBoolean(row.day2_redeemed, false), dinner_redeemed: legacyBoolean(row.dinner_redeemed, false) };
}
export function importErrors(rows: ImportRow[], buffet: boolean): string[] {
 const errors: string[] = []; const names = new Set<string>(); const ids = new Set<string>(); const tokens = new Set<string>();
 if (!rows.length || rows.length > 500) errors.push('Select 1–500 rows per batch.');
 rows.forEach((row, index) => {
  if (row.name.length < 2 || row.name.length > 160) errors.push(`Row ${index + 1}: full name must have 2–160 characters.`);
  const name = row.name.toLowerCase(); if (!buffet && names.has(name)) errors.push(`Row ${index + 1}: repeated name in this file.`); names.add(name);
  if (buffet) { if (!row.legacy_id || !/^[a-f0-9]{32}$/.test(row.token || '')) errors.push(`Row ${index + 1}: valid BuffetQR participant_id and 32-character qr_token required.`); if (ids.has(row.legacy_id || '') || tokens.has(row.token || '')) errors.push(`Row ${index + 1}: repeated BuffetQR ID or token.`); ids.add(row.legacy_id || ''); tokens.add(row.token || ''); }
 }); return errors;
}
export function scanToken(value: string): string {
 const trimmed = value.trim(); if (/^[a-f0-9]{32}$|^[a-f0-9]{64}$/i.test(trimmed)) return trimmed.toLowerCase();
 if (!/^https?:\/\//.test(trimmed)) return '';
 const url = new URL(trimmed); return new URLSearchParams(url.hash.slice(1)).get('token') || '';
}
