/** 2026-08-01 -> 2026.08.01. 숫자 폭이 고르게 서도록 쓰는 쪽에서 tabular-nums 를 건다 */
export function formatDate(iso: string): string {
  return iso.replaceAll("-", ".");
}
