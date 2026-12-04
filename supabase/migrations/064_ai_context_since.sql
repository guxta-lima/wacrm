-- Start of the current atendimento for the AI auto-reply. The model only
-- reads messages from this moment on, so a new atendimento does not carry
-- the previous one (e.g. an old "I want to talk to a person") into the
-- next answer. NULL means the whole conversation, as before.
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS ai_context_since timestamptz;
