function extractRawErrorMessage(err: unknown): string {
  if (!err) return '';
  if (typeof err === 'string') return err.trim();
  if (typeof err === 'object') {
    const anyErr = err as Record<string, any>;
    if (typeof anyErr.message === 'string') return anyErr.message.trim();
    if (typeof anyErr.error === 'string') return anyErr.error.trim();
    if (anyErr.error && typeof anyErr.error?.message === 'string') {
      return anyErr.error.message.trim();
    }
  }
  return '';
}

function hasVietnameseDiacritics(text: string): boolean {
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
    text
  );
}

/**
 * Chuẩn hóa thông báo lỗi phía máy chủ thành thông báo tiếng Việt thân thiện,
 * tuyệt đối không trả về JSON thô, mã lỗi kỹ thuật hay stack trace cho trình duyệt.
 */
export function formatSafeServerError(
  err: unknown,
  fallbackMessage = 'Hệ thống đang bận, vui lòng thử lại sau.'
): string {
  const raw = extractRawErrorMessage(err);
  if (!raw) return fallbackMessage;

  const lower = raw.toLowerCase();

  if (
    lower.includes('high demand') ||
    lower.includes('unavailable') ||
    lower.includes('overloaded') ||
    lower.includes('"code":503') ||
    lower.includes('503')
  ) {
    return 'Hệ thống đang quá tải tạm thời. Vui lòng thử lại sau ít phút.';
  }

  if (
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('quota') ||
    lower.includes('"code":429')
  ) {
    return 'Bạn thao tác hơi nhanh hoặc hệ thống đang giới hạn lượt truy cập. Vui lòng thử lại sau.';
  }

  if (
    lower.includes('invalid_token') ||
    lower.includes('jwt') ||
    lower.includes('unauthorized') ||
    lower.includes('not authenticated')
  ) {
    return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  }

  if (
    lower.includes('api_key') ||
    lower.includes('permission_denied') ||
    lower.includes('supabase_not_configured')
  ) {
    return 'Dịch vụ máy chủ hiện chưa sẵn sàng. Vui lòng thử lại sau.';
  }

  if (
    lower.includes('timeout') ||
    lower.includes('etimedout') ||
    lower.includes('econnrefused') ||
    lower.includes('enotfound') ||
    lower.includes('fetch failed') ||
    lower.includes('network')
  ) {
    return 'Không thể kết nối tới máy chủ xử lý. Vui lòng thử lại sau.';
  }

  if (
    lower.includes('42p01') ||
    lower.includes('pgrst') ||
    lower.includes('does not exist') ||
    lower.includes('permission denied') ||
    lower.includes('violates') ||
    lower.includes('duplicate key')
  ) {
    return 'Dữ liệu hệ thống đang được cập nhật. Vui lòng thử lại sau.';
  }

  // Never leak raw JSON strings, stack traces, or unlocalized English SDK errors
  const trimmed = raw.trim();
  const looksLikeJson =
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'));
  const looksLikeTechnical =
    /\bat\s+\S+\s*\(/.test(trimmed) ||
    /^(typeerror|referenceerror|syntaxerror|error):/i.test(trimmed) ||
    trimmed.includes('{"error"') ||
    trimmed.includes('httpOptions');

  if (looksLikeJson || looksLikeTechnical) {
    return fallbackMessage;
  }

  // Allow cleanly authored Vietnamese domain messages through
  if (hasVietnameseDiacritics(trimmed) && trimmed.length <= 220) {
    return trimmed;
  }

  return fallbackMessage;
}
