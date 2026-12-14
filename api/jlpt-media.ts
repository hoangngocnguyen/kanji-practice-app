import { requireAuth } from './_lib/auth.js';
import { formatSafeServerError } from './_lib/errorFormatter.js';
import { enforceRateLimit, guardApiOriginAndOptions } from './_lib/security.js';
import { isAdminUser } from './jlpt-exams.js';

const BUCKET_ID = 'jlpt-media';
const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/wave': 'wav',
  'audio/ogg': 'ogg',
  'audio/webm': 'webm',
};

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

export default async function handler(req: any, res: any) {
  if (guardApiOriginAndOptions(req, res, { methods: 'POST, OPTIONS' }) === 'handled') {
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Chỉ chấp nhận phương thức POST.' });
  }

  if (
    !enforceRateLimit(req, res, {
      bucket: 'jlpt-media:upload',
      max: 30,
      windowMs: 60 * 1000,
    })
  ) {
    return;
  }

  const auth = await requireAuth(req, res);
  if (!auth) return;

  try {
    const { data: profile } = await auth.supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', auth.user.id)
      .maybeSingle();

    if (!isAdminUser(profile?.role, auth.user.email)) {
      return res.status(403).json({
        error: 'Chỉ Quản trị viên (Admin) mới được phép tải tệp âm thanh/hình ảnh đề thi.',
      });
    }

    const rawMime = String(req.body?.mimeType || '').trim().toLowerCase();
    const rawBase64 = String(req.body?.dataBase64 || '').trim();
    const folderRaw = String(req.body?.folder || 'general')
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '')
      .slice(0, 40);

    const ext = ALLOWED_MIME_EXT[rawMime];
    if (!ext) {
      return res.status(400).json({
        error:
          'Định dạng tệp không được hỗ trợ. Chỉ chấp nhận ảnh (JPG, PNG, WEBP) hoặc âm thanh (MP3, WAV, OGG, WEBM).',
      });
    }

    const cleanBase64 = rawBase64.replace(/^data:[^;]+;base64,/, '');
    if (!cleanBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
      return res.status(400).json({ error: 'Dữ liệu base64 không hợp lệ.' });
    }

    const buffer = Buffer.from(cleanBase64, 'base64');
    const isImage = rawMime.startsWith('image/');
    const maxAllowed = isImage ? MAX_IMAGE_BYTES : MAX_AUDIO_BYTES;

    if (buffer.length === 0 || buffer.length > maxAllowed) {
      return res.status(400).json({
        error: isImage
          ? 'Ảnh quá lớn (tối đa 4MB).'
          : 'Tệp âm thanh quá lớn (tối đa 10MB).',
      });
    }

    const normalizedMime = rawMime === 'audio/mp3' ? 'audio/mpeg' : rawMime;
    const objectPath = `${folderRaw || 'general'}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`;

    let uploadRes = await auth.supabaseAdmin.storage
      .from(BUCKET_ID)
      .upload(objectPath, buffer, {
        contentType: normalizedMime,
        upsert: false,
      });

    // Auto-create public bucket if missing
    if (
      uploadRes.error &&
      String(uploadRes.error.message || '').toLowerCase().includes('not found')
    ) {
      await auth.supabaseAdmin.storage.createBucket(BUCKET_ID, { public: true }).catch(() => {});
      uploadRes = await auth.supabaseAdmin.storage
        .from(BUCKET_ID)
        .upload(objectPath, buffer, {
          contentType: normalizedMime,
          upsert: false,
        });
    }

    if (uploadRes.error) {
      throw uploadRes.error;
    }

    const { data: pub } = auth.supabaseAdmin.storage.from(BUCKET_ID).getPublicUrl(objectPath);

    return res.status(200).json({
      url: pub.publicUrl,
      path: objectPath,
      mimeType: normalizedMime,
      bytes: buffer.length,
    });
  } catch (err: any) {
    console.error('Lỗi /api/jlpt-media:', err);
    return res.status(500).json({
      error: formatSafeServerError(err, 'Không thể tải tệp lên kho lưu trữ lúc này.'),
    });
  }
}
