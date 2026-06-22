-- =====================================================================
-- Spiritual / Merit Platform — PostgreSQL Schema (MVP, production-ready)
-- "Grab for Merit & Spiritual Services"
-- Target: PostgreSQL 14+
-- Notes:
--   * Sensitive personal data (birth_date, religious belief, photos) is
--     PDPA-relevant -> store consent + allow deletion.
--   * Money is stored in satang (integer) to avoid float rounding.
--   * Run inside a transaction; safe to re-run (IF NOT EXISTS / DROP TYPE guards).
-- =====================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";   -- gen_random_uuid()

-- ---------- ENUM TYPES -----------------------------------------------
DO $$ BEGIN
  CREATE TYPE intent_type      AS ENUM ('career','travel','money','love','decision','luck','health','general');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE subscription_tier AS ENUM ('free','plus','premium','elite');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE order_status      AS ENUM ('created','paid','buying','en_route','at_temple','offered','completed','failed','refunded','cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE media_type        AS ENUM ('ai_preview','photo','video','receipt','name_slip');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE ritual_type       AS ENUM ('alms','sangha_dana','release_fish','prayer','custom');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- =====================================================================
-- 1) USERS & PROFILES
-- =====================================================================
CREATE TABLE IF NOT EXISTS users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email         TEXT UNIQUE,
    phone         TEXT UNIQUE,
    display_name  TEXT,
    locale        TEXT NOT NULL DEFAULT 'th',   -- th | en | zh
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE users IS 'Account-level identity. Keep PII minimal here.';

-- Sensitive data (PDPA) lives separately so it can be purged independently.
CREATE TABLE IF NOT EXISTS birth_profiles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    birth_date      DATE,
    birth_time      TIME,
    birth_location  TEXT,
    consent         BOOLEAN NOT NULL DEFAULT FALSE,  -- explicit PDPA consent
    consent_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON COLUMN birth_profiles.consent IS 'Must be TRUE before personalization uses this data (PDPA).';
CREATE INDEX IF NOT EXISTS idx_birth_profiles_user ON birth_profiles(user_id);

-- =====================================================================
-- 2) TEMPLES & VENDORS (recommendation + fulfillment catalog)
-- =====================================================================
CREATE TABLE IF NOT EXISTS temples (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug          TEXT UNIQUE NOT NULL,
    name          TEXT NOT NULL,
    country       TEXT NOT NULL DEFAULT 'TH',
    city          TEXT,
    lat           DOUBLE PRECISION,
    lng           DOUBLE PRECISION,
    rating        NUMERIC(2,1),                 -- 0.0 - 5.0
    review_count  INTEGER NOT NULL DEFAULT 0,
    rituals       JSONB NOT NULL DEFAULT '[]',  -- e.g. ["kau_cim","seam_si"]
    best_intents  JSONB NOT NULL DEFAULT '[]',  -- e.g. ["career","travel"]
    strength      SMALLINT NOT NULL DEFAULT 3,  -- editorial weight 1-5
    reasons       JSONB NOT NULL DEFAULT '[]',
    is_partner    BOOLEAN NOT NULL DEFAULT FALSE,
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_temples_intents ON temples USING GIN (best_intents);
CREATE INDEX IF NOT EXISTS idx_temples_active  ON temples(is_active);

CREATE TABLE IF NOT EXISTS vendors (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        TEXT NOT NULL,
    location    TEXT,
    lat         DOUBLE PRECISION,
    lng         DOUBLE PRECISION,
    rating      NUMERIC(2,1),
    temple_id   UUID REFERENCES temples(id) ON DELETE SET NULL,  -- nearest temple
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,  -- we have bought here successfully
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_vendors_temple ON vendors(temple_id);

-- Standard offering catalog ("food monks can actually eat" differentiator).
CREATE TABLE IF NOT EXISTS offering_items (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name         TEXT NOT NULL,
    description  TEXT,
    base_price   INTEGER NOT NULL,             -- satang
    monk_safe    BOOLEAN NOT NULL DEFAULT TRUE,-- e.g. no coconut milk
    image_url    TEXT,
    is_active    BOOLEAN NOT NULL DEFAULT TRUE
);

-- =====================================================================
-- 3) FORTUNE / KAU CIM PREDICTIONS (engagement layer)
-- =====================================================================
CREATE TABLE IF NOT EXISTS predictions (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID REFERENCES users(id) ON DELETE SET NULL,
    intent         intent_type,
    dream_text     TEXT,
    kauchim_no     INTEGER,
    lucky_numbers  JSONB,
    temple_id      UUID REFERENCES temples(id) ON DELETE SET NULL,
    method         TEXT NOT NULL DEFAULT 'random + tradition + personalization',
    confidence     TEXT,                        -- low | medium | high relevance
    result         JSONB,                       -- full AI JSON payload
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_predictions_user ON predictions(user_id);
CREATE INDEX IF NOT EXISTS idx_predictions_created ON predictions(created_at);

-- =====================================================================
-- 4) MERIT ORDER SYSTEM (core revenue)
-- =====================================================================
CREATE TABLE IF NOT EXISTS orders (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    temple_id     UUID REFERENCES temples(id) ON DELETE SET NULL,
    vendor_id     UUID REFERENCES vendors(id) ON DELETE SET NULL,
    ritual        ritual_type NOT NULL DEFAULT 'sangha_dana',
    items_amount  INTEGER NOT NULL DEFAULT 0,   -- satang, cost of goods
    delivery_fee  INTEGER NOT NULL DEFAULT 0,   -- satang
    service_fee   INTEGER NOT NULL DEFAULT 0,   -- satang, our 30-40% margin
    total_amount  INTEGER NOT NULL DEFAULT 0,   -- satang, itemized total
    name_on_slip  TEXT,                          -- for personalized ritual
    status        order_status NOT NULL DEFAULT 'created',
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE orders IS 'Fees are ITEMIZED (goods + delivery + service) -> framed as personal-shopper/logistics service, NOT donation.';
CREATE INDEX IF NOT EXISTS idx_orders_user   ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

CREATE TABLE IF NOT EXISTS order_items (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id    UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    offering_id UUID REFERENCES offering_items(id) ON DELETE SET NULL,
    item_name   TEXT NOT NULL,
    quantity    INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    price       INTEGER NOT NULL DEFAULT 0     -- satang, per unit
);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- =====================================================================
-- 5) TRUST SYSTEM (timeline + proof media) -- CRITICAL
-- =====================================================================
CREATE TABLE IF NOT EXISTS order_status_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id    UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    status      order_status NOT NULL,
    note        TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE order_status_logs IS 'Drives the Grab-style tracking timeline shown to the customer.';
CREATE INDEX IF NOT EXISTS idx_status_logs_order ON order_status_logs(order_id, created_at);

CREATE TABLE IF NOT EXISTS media (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id    UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    type        media_type NOT NULL,
    url         TEXT NOT NULL,
    captured_at TIMESTAMPTZ,                    -- proof timestamp
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_media_order ON media(order_id);

-- =====================================================================
-- 6) SUBSCRIPTION (repeat revenue)
-- =====================================================================
CREATE TABLE IF NOT EXISTS subscriptions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tier        subscription_tier NOT NULL DEFAULT 'free',
    cadence     TEXT,                            -- e.g. 'monthly','buddhist_holy_day','birthday'
    start_date  DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date    DATE,
    status      TEXT NOT NULL DEFAULT 'active',  -- active | paused | cancelled
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);

-- =====================================================================
-- 7) updated_at auto-touch trigger
-- =====================================================================
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END; $$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated  ON users;
CREATE TRIGGER trg_users_updated  BEFORE UPDATE ON users  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
DROP TRIGGER IF EXISTS trg_orders_updated ON orders;
CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION set_updated_at();


-- =====================================================================
-- 8) VOICE FEATURE — usage gating (3 free, then subscribe) + audio stories
-- =====================================================================
CREATE TABLE IF NOT EXISTS voice_usage (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    feature      TEXT NOT NULL,               -- dream | kau_cim | fortune_chat | merit_command | read_aloud | story
    used_count   INTEGER NOT NULL DEFAULT 0,  -- speech-to-text uses consumed
    free_quota   INTEGER NOT NULL DEFAULT 3,  -- free uses for a NEW user
    reset_date   DATE,                        -- optional monthly reset
    last_used_at TIMESTAMPTZ,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, feature)
);
COMMENT ON TABLE voice_usage IS 'Voice-to-text is free 3x for new users; beyond quota requires an active subscription (see subscriptions).';
CREATE INDEX IF NOT EXISTS idx_voice_usage_user ON voice_usage(user_id);

-- Audio "story mode" library (Phra Uma myth, Kobori-style love tales, karma stories)
CREATE TABLE IF NOT EXISTS story_content (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug         TEXT UNIQUE NOT NULL,
    title        TEXT NOT NULL,
    category     TEXT NOT NULL,               -- myth | love | karma | guidance
    body_text    TEXT,                        -- script (for TTS or subtitles)
    audio_url    TEXT,                        -- pre-rendered narration (S3/CDN)
    duration_sec INTEGER,
    is_premium   BOOLEAN NOT NULL DEFAULT FALSE, -- Elite/subscription gated
    locale       TEXT NOT NULL DEFAULT 'th',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_story_category ON story_content(category);



-- =====================================================================
-- 9) RITUAL AGENT NETWORK — runners, dispatch (SLA + GPS + proof), slots
-- NOTE: rating is OUR OWN internal score from jobs done with us.
-- LINE MAN does not expose rider ratings to third parties.
-- =====================================================================
DO $$ BEGIN
  CREATE TYPE runner_tier AS ENUM ('bronze','silver','gold','elite');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE job_status  AS ENUM ('assigned','accepted','buying','en_route','at_temple','offering','proof_uploaded','completed','failed','reassigned');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS merit_runners (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    display_name     TEXT NOT NULL,
    phone            TEXT UNIQUE,
    zone             TEXT,                         -- operating area, e.g. 'phra_nakhon'
    tier             runner_tier NOT NULL DEFAULT 'bronze',
    rating           NUMERIC(2,1) NOT NULL DEFAULT 5.0 CHECK (rating BETWEEN 0 AND 5),
    on_time_rate     NUMERIC(4,3) NOT NULL DEFAULT 1.0,  -- 0..1
    photo_quality    NUMERIC(4,3) NOT NULL DEFAULT 1.0,  -- 0..1
    completion_rate  NUMERIC(4,3) NOT NULL DEFAULT 1.0,  -- 0..1
    score            NUMERIC(5,2) NOT NULL DEFAULT 0,    -- composite 0..100
    jobs_done        INTEGER NOT NULL DEFAULT 0,
    is_active        BOOLEAN NOT NULL DEFAULT TRUE,
    is_banned        BOOLEAN NOT NULL DEFAULT FALSE,     -- fake proof / no-show
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON COLUMN merit_runners.rating IS 'Internal rating; only runners >= 4.5 are eligible for jobs.';
CREATE INDEX IF NOT EXISTS idx_runners_zone ON merit_runners(zone, is_active, is_banned);

-- Auspicious time window for an order (e.g. target 9:09, window 9:00-9:30)
CREATE TABLE IF NOT EXISTS auspicious_slots (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id      UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    target_at     TIMESTAMPTZ NOT NULL,            -- precise auspicious moment
    window_start  TIMESTAMPTZ,                     -- sellable as a WINDOW, not exact minute
    window_end    TIMESTAMPTZ,
    assign_by     TIMESTAMPTZ,                     -- = target - 60..90 min (buffer)
    reason        TEXT,                            -- why this time is auspicious
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_slots_order ON auspicious_slots(order_id);

-- One execution record per order (assignment + SLA + GPS + proof + commission)
CREATE TABLE IF NOT EXISTS runner_jobs (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id         UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    runner_id        UUID REFERENCES merit_runners(id) ON DELETE SET NULL,
    status           job_status NOT NULL DEFAULT 'assigned',
    is_backup        BOOLEAN NOT NULL DEFAULT FALSE,
    -- SLA timeline
    assigned_at      TIMESTAMPTZ,
    accepted_at      TIMESTAMPTZ,
    bought_at        TIMESTAMPTZ,
    arrived_at       TIMESTAMPTZ,
    offered_at       TIMESTAMPTZ,
    completed_at     TIMESTAMPTZ,
    -- GPS verification (must be near the temple)
    temple_lat       DOUBLE PRECISION,
    temple_lng       DOUBLE PRECISION,
    checkin_lat      DOUBLE PRECISION,
    checkin_lng      DOUBLE PRECISION,
    gps_match        BOOLEAN,                       -- within allowed radius
    -- proof enforcement: NO PROOF = NO PAY
    proof_item       BOOLEAN NOT NULL DEFAULT FALSE,-- photo of items bought
    proof_temple     BOOLEAN NOT NULL DEFAULT FALSE,-- photo at temple (location)
    proof_offering   BOOLEAN NOT NULL DEFAULT FALSE,-- photo of offering
    proof_name_slip  BOOLEAN NOT NULL DEFAULT FALSE,-- photo of handwritten name slip
    proof_ok         BOOLEAN NOT NULL DEFAULT FALSE,-- all required present
    -- commission breakdown (satang)
    base_commission  INTEGER NOT NULL DEFAULT 0,
    ontime_bonus     INTEGER NOT NULL DEFAULT 0,
    photo_bonus      INTEGER NOT NULL DEFAULT 0,
    priority_bonus   INTEGER NOT NULL DEFAULT 0,    -- e.g. hit the 9:09 slot
    total_commission INTEGER NOT NULL DEFAULT 0,
    paid             BOOLEAN NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE runner_jobs IS 'Anti-fail core: SLA timestamps + GPS match + mandatory proof gate before paying commission.';
CREATE INDEX IF NOT EXISTS idx_runner_jobs_order  ON runner_jobs(order_id);
CREATE INDEX IF NOT EXISTS idx_runner_jobs_runner ON runner_jobs(runner_id);
CREATE INDEX IF NOT EXISTS idx_runner_jobs_status ON runner_jobs(status);



-- =====================================================================
-- 10) LUCKY-NUMBER INSPIRATION (entertainment) + BRANDED SHOP
-- IMPORTANT: this is cultural "inspiration" content only.
-- The platform does NOT sell lottery tickets and does NOT accept bets.
-- Numbers are NOT predictions and carry no guarantee. 18+. Play responsibly.
-- =====================================================================
DO $$ BEGIN
  CREATE TYPE number_source_type AS ENUM ('history_stat','news','license_plate','celebrity','date_event','other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Real-world number "inspirations" curated for a period (user chooses freely)
CREATE TABLE IF NOT EXISTS number_sources (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_type  number_source_type NOT NULL,
    label        TEXT NOT NULL,                  -- e.g. 'ทะเบียนรถนายก', 'วันเกิดดารา X'
    numbers      JSONB NOT NULL DEFAULT '[]',    -- e.g. [9,19,919]
    event_date   DATE,
    period       TEXT,                           -- draw period this belongs to, e.g. '2026-07-01'
    source_url   TEXT,                           -- citation (news link etc.)
    note         TEXT,
    is_active    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_number_sources_period ON number_sources(period, source_type);
COMMENT ON TABLE number_sources IS 'Cultural number inspiration only. Always show "not a prediction / no guarantee / 18+".';

-- Historical official draw results -> used ONLY for descriptive frequency stats
CREATE TABLE IF NOT EXISTS lotto_draws (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    draw_date    DATE UNIQUE NOT NULL,
    first_prize  TEXT,                            -- 6 digits (string keeps leading zeros)
    last2        TEXT,                            -- 2 digits
    front3       JSONB,                           -- array of 3-digit strings
    last3        JSONB,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_lotto_draws_date ON lotto_draws(draw_date);

-- ---- Branded physical shop (e.g. "น้ำแดงไหว้เจ้าที่" own brand) -----------
CREATE TABLE IF NOT EXISTS products (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku          TEXT UNIQUE NOT NULL,
    name         TEXT NOT NULL,
    description  TEXT,
    category     TEXT,                            -- 'offering_drink','incense','set', ...
    price        INTEGER NOT NULL,                -- satang
    image_url    TEXT,
    stock        INTEGER NOT NULL DEFAULT 0,
    is_active    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS product_orders (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID REFERENCES users(id) ON DELETE SET NULL,
    total_amount     INTEGER NOT NULL DEFAULT 0,  -- satang
    shipping_fee     INTEGER NOT NULL DEFAULT 0,
    status           order_status NOT NULL DEFAULT 'created',
    shipping_name    TEXT,
    shipping_phone   TEXT,
    shipping_address TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_product_orders_user ON product_orders(user_id);

CREATE TABLE IF NOT EXISTS product_order_items (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_order_id UUID NOT NULL REFERENCES product_orders(id) ON DELETE CASCADE,
    product_id       UUID REFERENCES products(id) ON DELETE SET NULL,
    qty              INTEGER NOT NULL DEFAULT 1 CHECK (qty > 0),
    price            INTEGER NOT NULL DEFAULT 0   -- satang per unit at purchase time
);
CREATE INDEX IF NOT EXISTS idx_product_order_items_order ON product_order_items(product_order_id);

-- =====================================================================
-- leads — pre-signup interest captured by the landing lead form (Phase 2)
-- =====================================================================
CREATE TABLE IF NOT EXISTS leads (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        TEXT NOT NULL,
    contact     TEXT NOT NULL,                  -- LINE id or phone
    ritual      ritual_type,                    -- reuse existing enum
    note        TEXT,
    source      TEXT NOT NULL DEFAULT 'web',
    consent     BOOLEAN NOT NULL DEFAULT false, -- PDPA consent captured at submit
    status      TEXT NOT NULL DEFAULT 'new',     -- new | contacted | converted | closed
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_status  ON leads(status);

-- =====================================================================
-- idempotency_keys — make irreversible POSTs (orders/payments) safe to retry
-- Same key + same payload => replay stored response; different payload => conflict.
-- =====================================================================
CREATE TABLE IF NOT EXISTS idempotency_keys (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    idem_key      TEXT NOT NULL,
    endpoint      TEXT NOT NULL,
    request_hash  TEXT NOT NULL,
    status_code   INTEGER,
    response_json JSONB,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at    TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '24 hours'),
    UNIQUE (idem_key, endpoint)
);
CREATE INDEX IF NOT EXISTS idx_idem_expires ON idempotency_keys(expires_at);


COMMIT;

-- =====================================================================
-- SEED EXAMPLE (optional) — a few famous Kau Cim temples
-- =====================================================================
-- INSERT INTO temples (slug,name,country,city,rating,rituals,best_intents,strength,reasons) VALUES
-- ('wong_tai_sin_hk','Wong Tai Sin Temple','HK','Hong Kong',4.8,
--   '["kau_cim","fortune","guidance"]','["career","travel","decision"]',5,
--   '["Famous for Kau Cim fortune sticks","Strong for new beginnings & overseas work"]'),
-- ('wat_mangkon_bkk','Wat Mangkon Kamalawat','TH','Bangkok',4.7,
--   '["seam_si","luck","blessing"]','["money","career","general"]',4,
--   '["Largest Chinese temple in Bangkok","Popular for luck & business fortune"]'),
-- ('chao_pho_suea_bkk','Chao Pho Suea Shrine','TH','Bangkok',4.6,
--   '["kau_cim","decision"]','["decision","career","money"]',5,
--   '["Strong belief for decision-making","Used for business & risk choices"]');
