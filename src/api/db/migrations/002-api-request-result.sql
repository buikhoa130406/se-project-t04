-- =====================================================================
-- Migration 002: Idempotency Response Store (PA5-02 / PA3 API-01)
-- Scope key: (user_id, method, path, idempotency_key)
-- Retention: minimum 24 hours (expires_at = created_at + interval '24 hours')
-- Concurrency gate: transaction-scoped pg_try_advisory_xact_lock using
--                   hashtextextended(user_id || ':' || method || ':' || path || ':' || idempotency_key, 0)
-- =====================================================================

CREATE TYPE idempotency_status AS ENUM ('IN_PROGRESS', 'COMPLETED');

CREATE TABLE api_request_result (
  user_id         bigint NOT NULL REFERENCES app_user(id) ON DELETE RESTRICT,
  method          text NOT NULL CHECK (btrim(method) <> ''),
  path            text NOT NULL CHECK (btrim(path) <> ''),
  idempotency_key text NOT NULL CHECK (btrim(idempotency_key) <> ''),
  request_hash    text NOT NULL CHECK (btrim(request_hash) <> ''),
  status          idempotency_status NOT NULL DEFAULT 'IN_PROGRESS',
  http_status     integer,
  response_body   jsonb,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  expires_at      timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  PRIMARY KEY (user_id, method, path, idempotency_key),
  CHECK (expires_at >= created_at + interval '24 hours'),
  CHECK (
    (status = 'IN_PROGRESS' AND http_status IS NULL AND response_body IS NULL)
    OR (status = 'COMPLETED' AND http_status BETWEEN 100 AND 599 AND response_body IS NOT NULL)
  )
);

CREATE INDEX api_request_result_expires_idx ON api_request_result (expires_at);

-- Helper to derive a deterministic 64-bit advisory lock key for an idempotency scope
CREATE OR REPLACE FUNCTION idempotency_lock_key(
  p_user_id bigint,
  p_method text,
  p_path text,
  p_key text
) RETURNS bigint
LANGUAGE sql
IMMUTABLE
STRICT
AS $$
  SELECT hashtextextended(
    p_user_id::text || ':' || upper(btrim(p_method)) || ':' || btrim(p_path) || ':' || btrim(p_key),
    0
  );
$$;
