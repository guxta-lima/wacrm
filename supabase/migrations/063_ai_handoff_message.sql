-- Short notice the AI auto-reply sends the customer when it hands the
-- conversation to a human. NULL or empty means no notice.
ALTER TABLE public.ai_configs
  ADD COLUMN IF NOT EXISTS handoff_message text;

ALTER TABLE public.ai_configs
  DROP CONSTRAINT IF EXISTS ai_configs_handoff_message_length;
ALTER TABLE public.ai_configs
  ADD CONSTRAINT ai_configs_handoff_message_length
  CHECK (handoff_message IS NULL OR char_length(handoff_message) <= 500);
