-- JLPT Mock Exam System & Attempt History Migration (Idempotent)
-- Chạy script này trong Supabase SQL Editor để tạo bảng đề thi, lịch sử thi và Storage bucket.

-- 1. Bảng lưu trữ bộ đề thi JLPT (N5–N1, 2 hoặc 3 ca thi, 4 hoặc 5 Mondai Nghe)
CREATE TABLE IF NOT EXISTS public.jlpt_exams (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  level TEXT NOT NULL CHECK (level IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  kind TEXT NOT NULL DEFAULT 'full_mock' CHECK (kind IN ('full_mock', 'skill_practice')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  version INTEGER NOT NULL DEFAULT 1,
  pass_score INTEGER NOT NULL DEFAULT 95,
  total_minutes INTEGER NOT NULL DEFAULT 140,
  sessions JSONB NOT NULL DEFAULT '[]'::jsonb,
  mondai_list JSONB NOT NULL DEFAULT '[]'::jsonb,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL DEFAULT 'Ban Quản Trị',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_jlpt_exams_level_status
  ON public.jlpt_exams (level, status, updated_at DESC);

-- 2. Bảng lưu lịch sử làm bài và bảng điểm quy đổi chuẩn từng phần của người dùng
CREATE TABLE IF NOT EXISTS public.jlpt_exam_attempts (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  exam_id TEXT NOT NULL,
  exam_title TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('N5', 'N4', 'N3', 'N2', 'N1')),
  run_mode TEXT NOT NULL DEFAULT 'real_exam' CHECK (run_mode IN ('real_exam', 'practice')),
  practice_scope_label TEXT,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  flagged_question_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  scratchpad_notes JSONB NOT NULL DEFAULT '{}'::jsonb,
  scoring JSONB NOT NULL,
  duration_spent_sec INTEGER NOT NULL DEFAULT 0,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_jlpt_attempts_user_submitted
  ON public.jlpt_exam_attempts (user_id, submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_jlpt_attempts_exam_id
  ON public.jlpt_exam_attempts (exam_id, submitted_at DESC);

-- 3. Bật RLS
ALTER TABLE public.jlpt_exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jlpt_exam_attempts ENABLE ROW LEVEL SECURITY;

-- Ai cũng xem được đề đã xuất bản (kể cả khách chưa đăng nhập)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'jlpt_exams' AND policyname = 'jlpt_exams_public_read_published'
  ) THEN
    CREATE POLICY jlpt_exams_public_read_published
      ON public.jlpt_exams
      FOR SELECT
      USING (status = 'published');
  END IF;
END $$;

-- Người dùng chỉ xem/lưu lịch sử thi của chính mình
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'jlpt_exam_attempts' AND policyname = 'jlpt_attempts_owner_select'
  ) THEN
    CREATE POLICY jlpt_attempts_owner_select
      ON public.jlpt_exam_attempts
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'jlpt_exam_attempts' AND policyname = 'jlpt_attempts_owner_insert'
  ) THEN
    CREATE POLICY jlpt_attempts_owner_insert
      ON public.jlpt_exam_attempts
      FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- 4. Kho lưu trữ Media công khai cho ảnh tranh minh họa & audio MP3/WAV
INSERT INTO storage.buckets (id, name, public)
VALUES ('jlpt-media', 'jlpt-media', true)
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'jlpt_media_public_read'
  ) THEN
    CREATE POLICY jlpt_media_public_read
      ON storage.objects
      FOR SELECT
      USING (bucket_id = 'jlpt-media');
  END IF;
END $$;

-- 5. Cấp quyền truy cập bảng (Grants) cho API & làm mới schema cache PostgREST
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL PRIVILEGES ON TABLE public.jlpt_exams TO postgres, service_role;
GRANT SELECT ON TABLE public.jlpt_exams TO anon, authenticated;

GRANT ALL PRIVILEGES ON TABLE public.jlpt_exam_attempts TO postgres, service_role;
GRANT SELECT, INSERT ON TABLE public.jlpt_exam_attempts TO authenticated;

NOTIFY pgrst, 'reload schema';
