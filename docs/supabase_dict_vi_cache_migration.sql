-- Migration: Tạo bảng cache từ điển Nhật–Việt dùng chung cho kiến trúc Hybrid 3 tầng
-- Chạy trong Supabase SQL Editor (Dashboard -> SQL Editor -> New query -> Run)

CREATE TABLE IF NOT EXISTS public.dict_vi_cache (
  word_key TEXT PRIMARY KEY,
  word TEXT NOT NULL,
  reading TEXT NOT NULL DEFAULT '',
  han_viet TEXT NOT NULL DEFAULT '',
  jlpt TEXT NOT NULL DEFAULT '',
  short_vi TEXT NOT NULL DEFAULT '',
  senses_vi JSONB NOT NULL DEFAULT '[]'::jsonb,
  source TEXT NOT NULL DEFAULT 'ai' CHECK (source IN ('ai', 'viwiktionary', 'manual')),
  hit_count INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dict_vi_cache_updated_at
  ON public.dict_vi_cache (updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_dict_vi_cache_word
  ON public.dict_vi_cache (word);

CREATE INDEX IF NOT EXISTS idx_dict_vi_cache_source
  ON public.dict_vi_cache (source);

-- Trigger tự động cập nhật updated_at khi upsert bản ghi mới
CREATE OR REPLACE FUNCTION public.touch_dict_vi_cache_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_dict_vi_cache_updated_at ON public.dict_vi_cache;
CREATE TRIGGER trg_dict_vi_cache_updated_at
  BEFORE UPDATE ON public.dict_vi_cache
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_dict_vi_cache_updated_at();

-- Bảo mật: bật RLS và không mở quyền ghi/đọc công khai trực tiếp từ trình duyệt.
-- Mọi truy vấn đi qua API server /api/dictionary (sử dụng SUPABASE_SECRET_KEY) có rate limit.
ALTER TABLE public.dict_vi_cache ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.dict_vi_cache IS
  'Shared Japanese-to-Vietnamese dictionary cache populated server-side (AI batch translation, viwiktionary import, manual curation).';
