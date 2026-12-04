-- ============================================================
-- 061_automation_priority_and_no_match_flow
--
-- 1. automations.priority / automations.stop_on_match
--    Every active automation whose trigger matched an inbound used to
--    run, in no defined order. A message touching two subjects ("send me
--    the tax guide for my income tax return") then got two answers.
--    `priority` (lower runs first, ties by creation order) and
--    `stop_on_match` (a match ends message-level dispatch for that
--    inbound) let an account express "first matching rule wins".
--    Defaults keep today's behaviour: everything at 100, nothing stops.
--
-- 2. flows.trigger_type 'no_match'
--    A flow that starts when nothing else answered an inbound: no flow
--    consumed it, no message-level automation matched, and the AI did
--    not reply. Typical use: send the subject menu so the customer is
--    never left without an answer. The webhook skips it for threads a
--    human owns.
--
-- Idempotent — safe to re-run.
-- ============================================================

ALTER TABLE automations
  ADD COLUMN IF NOT EXISTS priority INTEGER NOT NULL DEFAULT 100;

ALTER TABLE automations
  ADD COLUMN IF NOT EXISTS stop_on_match BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_automations_account_trigger_priority
  ON automations (account_id, trigger_type, priority, created_at)
  WHERE is_active;

ALTER TABLE flows DROP CONSTRAINT IF EXISTS flows_trigger_type_check;
ALTER TABLE flows
  ADD CONSTRAINT flows_trigger_type_check
  CHECK (trigger_type IN ('keyword', 'first_inbound_message', 'manual', 'no_match'));
