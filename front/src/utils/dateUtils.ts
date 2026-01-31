/**
 * 서버에서 오는 LocalDateTime (ISO-8601 without Z) 문자열을
 * 로컬 시간으로 변환하여 Date 객체를 반환합니다.
 */
export function getLocalDate(timestamp: string): Date {
  if (!timestamp) return new Date();
  
  // 백엔드에서 UTC 시간을 'Z' 표시 없이 보내는 경우 보정 (ISO-8601)
  // 예: '2026-01-31T01:24:39' -> '2026-01-31T01:24:39Z'
  const dateStr = (timestamp.includes('T') && !timestamp.endsWith('Z') && !timestamp.includes('+'))
    ? `${timestamp}Z`
    : timestamp;
    
  return new Date(dateStr);
}

/**
 * 시간 표시 (오전/오후 HH:mm)
 */
export function formatMessageTime(timestamp: string): string {
  if (!timestamp) return "";
  const date = getLocalDate(timestamp);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? "오후" : "오전";
  const displayHours = hours % 12 || 12;
  const displayMinutes = minutes < 10 ? `0${minutes}` : minutes;
  return `${ampm} ${displayHours}:${displayMinutes}`;
}

/**
 * 상대 시간 표시 (방금, n분 전, n시간 전, n일 전 등)
 */
export function formatRelativeTime(timestamp: string): string {
  if (!timestamp) return "";
  const now = new Date();
  const date = getLocalDate(timestamp);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "방금";
  if (diffMins < 60) return `${diffMins}분 전`;
  if (diffHours < 24) return `${diffHours}시간 전`;
  if (diffDays < 7) return `${diffDays}일 전`;

  return date.toLocaleDateString();
}

/**
 * 전체 날짜 표시 (YYYY. MM. DD.)
 */
export function formatFullDate(timestamp: string): string {
  if (!timestamp) return "";
  const date = getLocalDate(timestamp);
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}
