export interface CompressedScanImage {
  base64: string;
  mimeType: 'image/jpeg';
  width: number;
  height: number;
  previewDataUrl: string;
}

const MAX_EDGE_PX = 1600;
const MAX_BASE64_CHARS = 2_400_000;

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Không đọc được dữ liệu hình ảnh.'));
    };
    reader.onerror = () => reject(new Error('Không đọc được tệp hình ảnh.'));
    reader.readAsDataURL(blob);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Tệp hình ảnh không hợp lệ hoặc bị hỏng.'));
    img.src = src;
  });
}

/**
 * Nén và chuẩn hóa kích thước ảnh trang sách trên trình duyệt trước khi gửi AI quét từ vựng
 */
export async function compressImageForAiScan(
  fileOrBlob: File | Blob
): Promise<CompressedScanImage> {
  const dataUrl = await readBlobAsDataUrl(fileOrBlob);
  const img = await loadHtmlImage(dataUrl);

  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;
  if (!srcWidth || !srcHeight) {
    throw new Error('Không xác định được kích thước hình ảnh.');
  }

  const longestEdge = Math.max(srcWidth, srcHeight);
  const scale = longestEdge > MAX_EDGE_PX ? MAX_EDGE_PX / longestEdge : 1;
  const targetWidth = Math.max(1, Math.round(srcWidth * scale));
  const targetHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Trình duyệt không hỗ trợ xử lý ảnh Canvas.');
  }

  // Nền trắng tránh nền trong suốt PNG bị đen khi chuyển JPEG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  let compressedUrl = canvas.toDataURL('image/jpeg', 0.85);
  let base64 = compressedUrl.split(',')[1] || '';

  if (base64.length > MAX_BASE64_CHARS) {
    compressedUrl = canvas.toDataURL('image/jpeg', 0.7);
    base64 = compressedUrl.split(',')[1] || '';
  }

  if (!base64 || base64.length > MAX_BASE64_CHARS) {
    throw new Error('Ảnh vẫn quá lớn sau khi nén. Vui lòng chụp vùng hẹp hơn.');
  }

  return {
    base64,
    mimeType: 'image/jpeg',
    width: targetWidth,
    height: targetHeight,
    previewDataUrl: compressedUrl,
  };
}
