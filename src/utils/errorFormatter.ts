function extractMessage(err: unknown): string {
  if (!err) return '';
  if (typeof err === 'string') return err.trim();
  if (typeof err === 'object') {
    const obj = err as Record<string, any>;
    if (typeof obj.message === 'string') return obj.message.trim();
    if (typeof obj.error === 'string') return obj.error.trim();
    if (obj.error && typeof obj.error?.message === 'string') {
      return obj.error.message.trim();
    }
  }
  return '';
}

function hasVietnameseChars(text: string): boolean {
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
    text
  );
}

/**
 * Chuẩn hóa mọi lỗi phía giao diện thành thông báo tiếng Việt gọn, dễ hiểu.
 * Chặn hoàn toàn việc hiển thị chuỗi JSON thô, mã lỗi HTTP hay thông báo kỹ thuật tiếng Anh.
 */
export function formatUserError(
  err: unknown,
  fallbackMessage = 'Đã xảy ra sự cố. Vui lòng thử lại sau.'
): string {
  const raw = extractMessage(err);
  if (!raw) return fallbackMessage;

  const lower = raw.toLowerCase();

  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network error') ||
    lower.includes('load failed') ||
    lower.includes('aborterror') ||
    lower.includes('timed out') ||
    lower.includes('timeout')
  ) {
    return 'Kết nối mạng không ổn định hoặc máy chủ phản hồi chậm. Vui lòng thử lại.';
  }

  if (
    lower.includes('high demand') ||
    lower.includes('unavailable') ||
    lower.includes('overloaded') ||
    lower.includes('"code":503')
  ) {
    return 'Hệ thống đang quá tải tạm thời. Vui lòng thử lại sau ít phút.';
  }

  if (
    lower.includes('resource_exhausted') ||
    lower.includes('too many requests') ||
    lower.includes('rate limit') ||
    lower.includes('"code":429')
  ) {
    return 'Bạn thao tác hơi nhanh. Vui lòng đợi một lát rồi thử lại.';
  }

  if (
    lower.includes('jwt') ||
    lower.includes('invalid_token') ||
    lower.includes('unauthorized') ||
    lower.includes('not authenticated')
  ) {
    return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  }

  const trimmed = raw.trim();
  const looksLikeJson =
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'));
  const looksLikeTechnical =
    trimmed.includes('{"error"') ||
    /\bat\s+\S+\s*\(/.test(trimmed) ||
    /^(typeerror|referenceerror|syntaxerror|error):/i.test(trimmed) ||
    /http\s*\d{3}/i.test(trimmed);

  if (looksLikeJson || looksLikeTechnical) {
    return fallbackMessage;
  }

  if (hasVietnameseChars(trimmed) && trimmed.length <= 240) {
    return trimmed;
  }

  return fallbackMessage;
}

/**
 * Đọc lỗi an toàn từ Response của fetch mà không bao giờ ném chuỗi JSON hay mã thô ra UI.
 */
export async function readSafeApiError(
  res: Response,
  fallbackMessage: string
): Promise<string> {
  try {
    const data = await res.json();
    const serverMsg = data?.error || data?.message;
    return formatUserError(serverMsg, fallbackMessage);
  } catch {
    return fallbackMessage;
  }
}
