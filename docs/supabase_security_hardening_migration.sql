-- ============================================================================
-- Migration: Bảo mật CSDL, Phân quyền tối thiểu & Chống leo thang đặc quyền
-- Chạy script này trong Supabase Dashboard -> SQL Editor -> Run
-- An toàn để chạy lại nhiều lần (Idempotent).
-- ============================================================================

-- 1. Thu hồi quyền ghi/sửa/xóa dư thừa của anon & authenticated trên bảng posts
--    (Khách chỉ được phép đọc bài viết đã published thông qua RLS; Admin thao tác qua API server-side)
REVOKE ALL PRIVILEGES ON TABLE public.posts FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.posts FROM authenticated;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM anon;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON TABLE public.posts TO postgres, service_role;
GRANT SELECT ON TABLE public.posts TO anon, authenticated;

-- 2. Cập nhật RLS cho bảng posts: chỉ dựa vào cột role = 'admin' trong profiles (bỏ email cứng)
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published posts" ON public.posts;
CREATE POLICY "Public read published posts"
  ON public.posts
  FOR SELECT
  USING (published = true OR auth.uid() = author_id);

DROP POLICY IF EXISTS "Admin insert posts" ON public.posts;
CREATE POLICY "Admin insert posts"
  ON public.posts
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admin update posts" ON public.posts;
CREATE POLICY "Admin update posts"
  ON public.posts
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admin delete posts" ON public.posts;
CREATE POLICY "Admin delete posts"
  ON public.posts
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- 3. Chống user tự nâng cấp role='admin' qua PostgREST trực tiếp bằng JWT cá nhân
CREATE OR REPLACE FUNCTION public.protect_profiles_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
BEGIN
  -- Chỉ cho phép postgres (SQL Editor) hoặc service_role (Backend API) thay đổi role / sync metadata nhạy cảm
  IF current_user IN ('postgres', 'supabase_admin') OR jwt_role = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.role := 'user';
    NEW.sync_version := 0;
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.role := OLD.role;
    NEW.email := OLD.email;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profiles_sensitive_columns ON public.profiles;
CREATE TRIGGER trg_protect_profiles_sensitive_columns
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profiles_sensitive_columns();

-- 4. Cố định search_path cho các trigger function hiện có để phòng chống search_path hijacking
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'handle_updated_at'
  ) THEN
    ALTER FUNCTION public.handle_updated_at() SET search_path = public;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'touch_friend_streaks_updated_at'
  ) THEN
    ALTER FUNCTION public.touch_friend_streaks_updated_at() SET search_path = public;
  END IF;
END $$;
