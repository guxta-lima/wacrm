-- Knowledge-only auto-reply: when on, the AI auto-reply answers only from
-- the account's knowledge base. With no matching excerpt it hands the
-- conversation to a human without calling the model, and the prompt forbids
-- general knowledge and anything about the customer's own amounts,
-- payments, documents or company situation. Off by default: existing
-- accounts keep today's behaviour.
ALTER TABLE public.ai_configs
  ADD COLUMN IF NOT EXISTS knowledge_only boolean NOT NULL DEFAULT false;
