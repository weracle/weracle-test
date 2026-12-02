-- ============================================================================
-- WERACLE BRANDING MARKET - SUPABASE REALTIME ORDER & PRODUCT SCHEMA
-- ============================================================================
-- Supabase 대시보드 -> SQL Editor -> New Query 에 전체 복사 후 Run 하세요.
-- (이미 실행했더라도 안전하게 재실행 가능한 Idempotent SQL 입니다.)
-- ============================================================================

-- 1. 관리자 권한 판별 공용 함수 (profiles 테이블 기준)
CREATE OR REPLACE FUNCTION public.is_weracle_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_grade text;
  v_access text;
  v_role text;
  v_team text;
  v_email text;
  v_combined text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  SELECT
    coalesce(user_grade, ''),
    coalesce(access_grades, ''),
    coalesce(role, ''),
    coalesce(team, ''),
    coalesce(email, '')
  INTO v_grade, v_access, v_role, v_team, v_email
  FROM public.profiles
  WHERE id = auth.uid();

  IF v_email IN ('boheomdapda@gmail.com') THEN
    RETURN true;
  END IF;

  v_combined := lower(v_grade || ',' || v_access || ',' || v_role);
  IF v_combined ~ '(^|,)\s*(manager|admin|m|관리자|총괄관리자|운영자)\s*(,|$)' THEN
    RETURN true;
  END IF;

  IF v_team IN ('관리자', '본사') THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- 2. updated_at 자동 갱신 트리거 함수
CREATE OR REPLACE FUNCTION public.set_market_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 3. 마켓 주문/배송 테이블 (public.market_orders)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.market_orders (
  id text PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  buyer_name text NOT NULL,
  buyer_phone text NOT NULL,
  buyer_email text DEFAULT '',
  buyer_company text DEFAULT '',
  shipping_address text NOT NULL,
  shipping_memo text DEFAULT '',
  engrave_text text DEFAULT '',
  pay_method text DEFAULT 'vbank',
  payment_status text NOT NULL DEFAULT 'unpaid',
  pg_payment_key text DEFAULT '',
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_amount integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT '주문접수',
  carrier text DEFAULT '우체국택배',
  tracking_number text DEFAULT '',
  admin_memo text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_market_orders_user_id ON public.market_orders(user_id);
CREATE INDEX IF NOT EXISTS idx_market_orders_status ON public.market_orders(status);
CREATE INDEX IF NOT EXISTS idx_market_orders_created_at ON public.market_orders(created_at DESC);

DROP TRIGGER IF EXISTS trg_market_orders_updated_at ON public.market_orders;
CREATE TRIGGER trg_market_orders_updated_at
  BEFORE UPDATE ON public.market_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_market_updated_at();

ALTER TABLE public.market_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "market_orders_select_own_or_admin" ON public.market_orders;
CREATE POLICY "market_orders_select_own_or_admin"
  ON public.market_orders FOR SELECT
  USING (auth.uid() = user_id OR public.is_weracle_admin());

DROP POLICY IF EXISTS "market_orders_insert_authenticated" ON public.market_orders;
CREATE POLICY "market_orders_insert_authenticated"
  ON public.market_orders FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

DROP POLICY IF EXISTS "market_orders_update_admin" ON public.market_orders;
CREATE POLICY "market_orders_update_admin"
  ON public.market_orders FOR UPDATE
  USING (public.is_weracle_admin() OR (auth.uid() = user_id AND status = '주문접수'))
  WITH CHECK (public.is_weracle_admin() OR (auth.uid() = user_id AND status = '주문취소'));

DROP POLICY IF EXISTS "market_orders_delete_admin" ON public.market_orders;
CREATE POLICY "market_orders_delete_admin"
  ON public.market_orders FOR DELETE
  USING (public.is_weracle_admin());

-- ============================================================================
-- 4. 마켓 상품 및 공통 정책 이미지 테이블 (public.market_products)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.market_products (
  id text PRIMARY KEY,
  category text NOT NULL DEFAULT 'binder',
  title text NOT NULL DEFAULT '',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_market_products_category ON public.market_products(category);
CREATE INDEX IF NOT EXISTS idx_market_products_sort ON public.market_products(sort_order, created_at DESC);

DROP TRIGGER IF EXISTS trg_market_products_updated_at ON public.market_products;
CREATE TRIGGER trg_market_products_updated_at
  BEFORE UPDATE ON public.market_products
  FOR EACH ROW
  EXECUTE FUNCTION public.set_market_updated_at();

ALTER TABLE public.market_products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "market_products_public_read" ON public.market_products;
CREATE POLICY "market_products_public_read"
  ON public.market_products FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "market_products_admin_write" ON public.market_products;
CREATE POLICY "market_products_admin_write"
  ON public.market_products FOR ALL
  USING (public.is_weracle_admin())
  WITH CHECK (public.is_weracle_admin());
