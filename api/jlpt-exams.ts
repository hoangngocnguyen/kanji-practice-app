import { optionalAuth, requireAuth } from './_lib/auth.js';
import { formatSafeServerError } from './_lib/errorFormatter.js';
import { enforceRateLimit, guardApiOriginAndOptions } from './_lib/security.js';

const VALID_LEVELS = new Set(['N5', 'N4', 'N3', 'N2', 'N1']);
const VALID_KINDS = new Set(['full_mock', 'skill_practice']);
const VALID_STATUSES = new Set(['draft', 'published']);
const VALID_CATEGORIES = new Set(['vocab', 'grammar', 'reading', 'listening']);

export function isAdminUser(role: unknown, email: unknown): boolean {
  if (String(role || '').toLowerCase() === 'admin') return true;
  const rawAdminEmails = (process.env.ADMIN_EMAILS || '').trim();
  if (!rawAdminEmails || !email) return false;
  const userEmail = String(email).trim().toLowerCase();
  const allowSet = new Set(
    rawAdminEmails
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );
  return allowSet.has(userEmail);
}

function sanitizeExamRowToSummary(row: any) {
  const sessions = Array.isArray(row.sessions) ? row.sessions : [];
  const mondaiList = Array.isArray(row.mondai_list) ? row.mondai_list : [];
  const questions = Array.isArray(row.questions) ? row.questions : [];
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle || '',
    level: row.level,
    kind: row.kind || 'full_mock',
    status: row.status || 'draft',
    version: Number(row.version || 1),
    totalMinutes: Number(row.total_minutes || 140),
    passScore: Number(row.pass_score || 95),
    sessionCount: sessions.length,
    questionCount: questions.length,
    listeningMondaiCount: mondaiList.filter((m: any) => m?.scoringCategory === 'listening').length,
    authorName: row.author_name || 'Ban Quản Trị',
    updatedAt: row.updated_at || row.created_at,
  };
}

function sanitizeExamRowToPackage(row: any) {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle || '',
    level: row.level,
    kind: row.kind || 'full_mock',
    status: row.status || 'draft',
    version: Number(row.version || 1),
    sessions: Array.isArray(row.sessions) ? row.sessions : [],
    mondaiList: Array.isArray(row.mondai_list) ? row.mondai_list : [],
    questions: Array.isArray(row.questions) ? row.questions : [],
    passScore: Number(row.pass_score || 95),
    totalMinutes: Number(row.total_minutes || 140),
    authorName: row.author_name || 'Ban Quản Trị',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function validateAndSanitizeExamInput(raw: any) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Dữ liệu đề thi không hợp lệ.');
  }

  const id = String(raw.id || '').trim().slice(0, 100);
  const title = String(raw.title || '').trim().slice(0, 220);
  const subtitle = String(raw.subtitle || '').trim().slice(0, 400);
  const level = String(raw.level || 'N3').toUpperCase();
  const kind = VALID_KINDS.has(raw.kind) ? raw.kind : 'full_mock';
  const status = VALID_STATUSES.has(raw.status) ? raw.status : 'draft';

  if (!id || !/^[a-zA-Z0-9_-]{4,100}$/.test(id)) {
    throw new Error('Mã đề thi không hợp lệ (chỉ gồm chữ, số, dấu gạch ngang/dưới).');
  }
  if (!title) {
    throw new Error('Tiêu đề đề thi là bắt buộc.');
  }
  if (!VALID_LEVELS.has(level)) {
    throw new Error('Cấp độ JLPT phải từ N5 đến N1.');
  }

  const sessions = Array.isArray(raw.sessions) ? raw.sessions.slice(0, 5) : [];
  const mondaiList = Array.isArray(raw.mondaiList) ? raw.mondaiList.slice(0, 40) : [];
  const rawQuestions = Array.isArray(raw.questions) ? raw.questions.slice(0, 300) : [];

  if (sessions.length === 0 || mondaiList.length === 0) {
    throw new Error('Đề thi phải có cấu trúc Ca thi và Mondai hợp lệ.');
  }

  const questions = rawQuestions.map((q: any, idx: number) => {
    const options = Array.isArray(q?.options)
      ? q.options.map((opt: any) => String(opt ?? '').trim().slice(0, 500)).slice(0, 4)
      : [];
    if (options.length < 2 || options.length > 4) {
      throw new Error(`Câu hỏi #${idx + 1} phải có từ 2 đến 4 lựa chọn.`);
    }
    const correctIndex = Number(q?.correctIndex ?? 0);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
      throw new Error(`Câu hỏi #${idx + 1} có đáp án đúng vượt ngoài số lựa chọn.`);
    }
    const scoringCategory = VALID_CATEGORIES.has(q?.scoringCategory)
      ? q.scoringCategory
      : 'vocab';

    let speakerArrow = null;
    if (q?.speakerArrow && typeof q.speakerArrow === 'object') {
      const x = Math.max(0, Math.min(100, Number(q.speakerArrow.x || 50)));
      const y = Math.max(0, Math.min(100, Number(q.speakerArrow.y || 50)));
      const dir = ['up', 'down', 'left', 'right'].includes(q.speakerArrow.direction)
        ? q.speakerArrow.direction
        : 'down';
      speakerArrow = {
        x,
        y,
        direction: dir,
        label: q.speakerArrow.label ? String(q.speakerArrow.label).slice(0, 40) : undefined,
      };
    }

    return {
      id: String(q?.id || `q-${idx + 1}`).slice(0, 100),
      sessionIndex: Math.max(1, Math.min(3, Number(q?.sessionIndex || 1))),
      mondaiId: String(q?.mondaiId || '').slice(0, 60),
      mondaiCode: String(q?.mondaiCode || '問題1').slice(0, 30),
      orderInExam: idx + 1,
      scoringCategory,
      prompt: String(q?.prompt || '').trim().slice(0, 2000),
      promptSub: q?.promptSub ? String(q.promptSub).trim().slice(0, 500) : undefined,
      passageGroupId: q?.passageGroupId ? String(q.passageGroupId).trim().slice(0, 80) : undefined,
      passageTitle: q?.passageTitle ? String(q.passageTitle).trim().slice(0, 300) : undefined,
      passageText: q?.passageText ? String(q.passageText).trim().slice(0, 12000) : undefined,
      imageUrl: q?.imageUrl ? String(q.imageUrl).trim().slice(0, 200000) : undefined,
      speakerArrow,
      audioUrl: q?.audioUrl ? String(q.audioUrl).trim().slice(0, 2000) : undefined,
      audioStartSec: typeof q?.audioStartSec === 'number' ? Math.max(0, q.audioStartSec) : undefined,
      audioEndSec: typeof q?.audioEndSec === 'number' ? Math.max(0, q.audioEndSec) : undefined,
      preReadSeconds: typeof q?.preReadSeconds === 'number' ? Math.max(0, Math.min(60, q.preReadSeconds)) : undefined,
      options,
      correctIndex,
      weight: Number(q?.weight) > 0 ? Math.min(10, Number(q.weight)) : 1,
      script: q?.script ? String(q.script).trim().slice(0, 6000) : undefined,
      trapNote: q?.trapNote ? String(q.trapNote).trim().slice(0, 1500) : undefined,
      explanation: q?.explanation ? String(q.explanation).trim().slice(0, 3000) : undefined,
    };
  });

  return {
    id,
    title,
    subtitle,
    level,
    kind,
    status,
    pass_score: Math.max(1, Math.min(180, Number(raw.passScore || 95))),
    total_minutes: Math.max(5, Math.min(240, Number(raw.totalMinutes || 140))),
    sessions,
    mondai_list: mondaiList,
    questions,
  };
}

export default async function handler(req: any, res: any) {
  if (guardApiOriginAndOptions(req, res) === 'handled') {
    return;
  }

  try {
    const action = String(req.query?.action || req.body?.action || '').trim();

    if (req.method === 'GET') {
      if (
        !enforceRateLimit(req, res, {
          bucket: 'jlpt-exams:get',
          max: 80,
          windowMs: 60 * 1000,
        })
      ) {
        return;
      }

      if (action === 'attempts') {
        const auth = await requireAuth(req, res);
        if (!auth) return;

        const examIdFilter = String(req.query?.examId || '').trim();
        let query = auth.supabaseAdmin
          .from('jlpt_exam_attempts')
          .select('*')
          .eq('user_id', auth.user.id)
          .order('submitted_at', { ascending: false })
          .limit(50);

        if (examIdFilter) {
          query = query.eq('exam_id', examIdFilter);
        }

        const { data, error } = await query;
        if (error) {
          console.error('[jlpt-exams] attempts query error:', error.code, error.message);
          return res.status(200).json({ attempts: [] });
        }

        const mapped = (data || []).map((row: any) => ({
          id: row.id,
          examId: row.exam_id,
          examTitle: row.exam_title,
          level: row.level,
          runMode: row.run_mode,
          practiceScopeLabel: row.practice_scope_label || undefined,
          answers: row.answers || {},
          flaggedQuestionIds: row.flagged_question_ids || [],
          scratchpadNotes: row.scratchpad_notes || {},
          scoring: row.scoring,
          durationSpentSec: Number(row.duration_spent_sec || 0),
          submittedAt: row.submitted_at,
          syncedToCloud: true,
        }));

        return res.status(200).json({ attempts: mapped });
      }

      const authCtx = await optionalAuth(req, res);
      if (!authCtx) return;
      const { user, supabaseAdmin } = authCtx;

      let isAdminViewer = false;
      if (user) {
        const { data: viewerProfile } = await supabaseAdmin
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .maybeSingle();
        isAdminViewer = isAdminUser(viewerProfile?.role, user.email);
      }

      if (action === 'check_admin') {
        return res.status(200).json({ isAdmin: isAdminViewer });
      }

      if (action === 'detail') {
        const examId = String(req.query?.id || '').trim();
        if (!examId) {
          return res.status(400).json({ error: 'Thiếu mã đề thi.' });
        }

        let query = supabaseAdmin
          .from('jlpt_exams')
          .select('*')
          .eq('id', examId)
          .limit(1);

        if (!isAdminViewer) {
          query = query.eq('status', 'published');
        }

        const { data, error } = await query.maybeSingle();
        if (error || !data) {
          return res.status(404).json({ error: 'Không tìm thấy đề thi được yêu cầu.' });
        }

        return res.status(200).json({ exam: sanitizeExamRowToPackage(data) });
      }

      // Default: list exams
      let query = supabaseAdmin
        .from('jlpt_exams')
        .select('id, title, subtitle, level, kind, status, version, pass_score, total_minutes, sessions, mondai_list, questions, author_name, created_at, updated_at')
        .order('updated_at', { ascending: false })
        .limit(60);

      if (!isAdminViewer) {
        query = query.eq('status', 'published');
      }

      const { data, error } = await query;
      if (error) {
        console.error('[jlpt-exams] list query error:', error.code, error.message);
        return res.status(200).json({
          exams: [],
          isAdmin: isAdminViewer,
        });
      }

      return res.status(200).json({
        exams: (data || []).map(sanitizeExamRowToSummary),
        isAdmin: isAdminViewer,
      });
    }

    // Write endpoints
    if (
      !enforceRateLimit(req, res, {
        bucket: 'jlpt-exams:write',
        max: 30,
        windowMs: 60 * 1000,
      })
    ) {
      return;
    }

    // Authenticated user saving their own exam attempt
    if (req.method === 'POST' && action === 'save_attempt') {
      const auth = await requireAuth(req, res);
      if (!auth) return;

      const attempt = req.body?.attempt;
      if (!attempt || !attempt.id || !attempt.examId || !attempt.scoring) {
        return res.status(400).json({ error: 'Dữ liệu bài làm không đầy đủ.' });
      }

      const row = {
        id: String(attempt.id).slice(0, 100),
        user_id: auth.user.id,
        exam_id: String(attempt.examId).slice(0, 100),
        exam_title: String(attempt.examTitle || '').slice(0, 220),
        level: VALID_LEVELS.has(attempt.level) ? attempt.level : 'N3',
        run_mode: attempt.runMode === 'practice' ? 'practice' : 'real_exam',
        practice_scope_label: attempt.practiceScopeLabel
          ? String(attempt.practiceScopeLabel).slice(0, 160)
          : null,
        answers: attempt.answers || {},
        flagged_question_ids: Array.isArray(attempt.flaggedQuestionIds)
          ? attempt.flaggedQuestionIds
          : [],
        scratchpad_notes: attempt.scratchpadNotes || {},
        scoring: attempt.scoring,
        duration_spent_sec: Math.max(0, Number(attempt.durationSpentSec || 0)),
        submitted_at: attempt.submittedAt || new Date().toISOString(),
      };

      const { error: upsertErr } = await auth.supabaseAdmin
        .from('jlpt_exam_attempts')
        .upsert(row, { onConflict: 'id' });

      if (upsertErr) {
        throw upsertErr;
      }

      return res.status(200).json({ success: true });
    }

    // Admin-only mutations (POST, PUT, DELETE exams)
    const auth = await requireAuth(req, res);
    if (!auth) return;

    const { data: profile } = await auth.supabaseAdmin
      .from('profiles')
      .select('role, display_name')
      .eq('id', auth.user.id)
      .maybeSingle();

    if (!isAdminUser(profile?.role, auth.user.email)) {
      return res.status(403).json({
        error: 'Chỉ Quản trị viên (Admin) mới có quyền tạo, sửa hoặc xóa đề thi JLPT.',
      });
    }

    if (req.method === 'POST') {
      const sanitized = validateAndSanitizeExamInput(req.body?.exam);
      const authorName = String(
        profile?.display_name || auth.user.email?.split('@')[0] || 'Ban Quản Trị'
      )
        .trim()
        .slice(0, 60);

      const { data: created, error: insertError } = await auth.supabaseAdmin
        .from('jlpt_exams')
        .insert({
          ...sanitized,
          version: 1,
          author_id: auth.user.id,
          author_name: authorName,
        })
        .select('*')
        .single();

      if (insertError) throw insertError;
      return res.status(201).json({ exam: sanitizeExamRowToPackage(created) });
    }

    if (req.method === 'PUT') {
      const sanitized = validateAndSanitizeExamInput(req.body?.exam);
      const { data: existing } = await auth.supabaseAdmin
        .from('jlpt_exams')
        .select('version')
        .eq('id', sanitized.id)
        .maybeSingle();

      const nextVersion = existing ? Number(existing.version || 1) + 1 : 1;

      const { data: updated, error: updateError } = await auth.supabaseAdmin
        .from('jlpt_exams')
        .upsert(
          {
            ...sanitized,
            version: nextVersion,
            author_id: auth.user.id,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();

      if (updateError) throw updateError;
      return res.status(200).json({ exam: sanitizeExamRowToPackage(updated) });
    }

    if (req.method === 'DELETE') {
      const examId = String(req.query?.id || req.body?.id || '').trim();
      if (!examId) {
        return res.status(400).json({ error: 'Thiếu mã đề thi cần xóa.' });
      }

      const { error: deleteError } = await auth.supabaseAdmin
        .from('jlpt_exams')
        .delete()
        .eq('id', examId);

      if (deleteError) throw deleteError;
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: 'Phương thức không được hỗ trợ.' });
  } catch (err: any) {
    console.error('Lỗi /api/jlpt-exams:', err);
    return res.status(500).json({
      error: formatSafeServerError(err, 'Không thể xử lý dữ liệu đề thi JLPT lúc này.'),
    });
  }
}
