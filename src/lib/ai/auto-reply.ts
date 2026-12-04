import { supabaseAdmin } from './admin-client'
import { loadAiConfig } from './config'
import { buildConversationContext } from './context'
import { retrieveKnowledge } from './knowledge'
import { generateReply } from './generate'
import { buildSystemPrompt, mustHandOffWithoutKnowledge } from './defaults'
import { buildHandoffSummary } from './handoff'
import { logAiUsage } from './usage'
import { latestUserMessage } from './query'
import { unsupportedFacts } from './grounding'
import {
  engineSendText,
  loadAccountMetaCredentials,
} from '@/lib/flows/meta-send'
import { sendTypingIndicator } from '@/lib/whatsapp/meta-api'
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit'

interface DispatchArgs {
  /** Tenancy key — drives config, contact, and whatsapp_config lookups. */
  accountId: string
  conversationId: string
  contactId: string
  /** The account's WhatsApp config owner, used for the outbound send's
   *  audit columns (mirrors how the flow runner passes it through). */
  configOwnerUserId: string
  /** Meta's wamid of the customer message we're replying to. When set,
   *  a typing indicator (which also marks it read) is shown while the
   *  reply is generated. Optional so older callers keep working. */
  inboundMessageId?: string
}

/**
 * AI auto-reply for a freshly-arrived inbound message.
 *
 * Invoked from the WhatsApp webhook's `after()` block, only when no
 * deterministic flow consumed the message (flows win). Mirrors the flow
 * runner's contract: it owns its try/catch and NEVER throws — a failing
 * or slow LLM call must not affect the webhook's 200 to Meta.
 *
 * Eligibility gates (any → silent no-op):
 *   - AI off / auto-reply disabled for the account
 *   - a human agent is assigned (they own the thread)
 *   - auto-reply was disabled for this conversation (prior handoff)
 *   - there's nothing to reply to
 *
 * When the per-conversation reply cap is reached the thread is handed
 * to a human (never left in silence).
 *
 * The 24h WhatsApp session window is inherently open here — we're
 * reacting to a customer message that just landed — so no separate
 * window check is needed.
 */
export async function dispatchInboundToAiReply(
  args: DispatchArgs,
): Promise<boolean> {
  const {
    accountId,
    conversationId,
    contactId,
    configOwnerUserId,
    inboundMessageId,
  } = args

  try {
    const db = supabaseAdmin()

    const config = await loadAiConfig(db, accountId)
    if (!config || !config.autoReplyEnabled) return false

    // Deterministic, user-configured responders win over the LLM. The
    // caller skips this dispatch for any inbound a Flow consumed or a
    // message-level automation (`new_message_received` / `keyword_match`)
    // actually matched, so the customer is never double-texted. Unlike
    // the old account-wide stand-down, an inbound that no rule matched
    // still gets the AI reply — rules decide, the AI covers the rest.

    const { data: conv, error: convErr } = await db
      .from('conversations')
      .select('assigned_agent_id, ai_autoreply_disabled, ai_reply_count, ai_context_since')
      .eq('id', conversationId)
      .maybeSingle()
    if (convErr || !conv) return false
    if (conv.assigned_agent_id) return false // a human owns this thread
    if (conv.ai_autoreply_disabled) return false // handed off / turned off here

    const messages = await buildConversationContext(
      db,
      conversationId,
      undefined,
      conv.ai_context_since ?? null,
    )
    if (messages.length === 0) return false

    const handOff = () =>
      handOffToHuman(db, {
        accountId,
        conversationId,
        contactId,
        configOwnerUserId,
        handoffAgentId: config.handoffAgentId,
        handoffMessage: config.handoffMessage ?? null,
        messages,
        replyCount: conv.ai_reply_count ?? 0,
      })

    // Reply cap reached: the customer is still writing, so hand the thread
    // to a human instead of going quiet. Cheap check; the authoritative
    // cap is the atomic claim below (this read can race a concurrent
    // inbound, and that inbound's reply was sent).
    if (conv.ai_reply_count >= config.autoReplyMaxPerConversation) {
      await handOff()
      return false
    }

    // Account-wide throttle on the shared BYO key. The per-conversation
    // cap bounds one thread; this bounds a burst across many threads (a
    // marketing blast landing 200 replies at once) so we never run the
    // owner's key past the provider's rate limit. Over the limit → skip
    // the auto-reply; the inbound still sits in the inbox for a human.
    const acctLimit = checkRateLimit(
      `ai-autoreply:${accountId}`,
      RATE_LIMITS.aiAutoReplyAccount,
    )
    if (!acctLimit.success) {
      console.warn(
        `[ai auto-reply] account ${accountId} hit the per-account rate limit — skipping this inbound.`,
      )
      return false
    }

    // Every gate has passed — we're committed to attempting a reply, so
    // show the customer "typing…" (and mark their message read) while the
    // retrieval + LLM round trips run. Meta clears the indicator after
    // 25 s or when our reply lands, whichever is first, so there's
    // nothing to undo on the handoff / no-text path. Strictly
    // best-effort: a failed indicator must never cost us the reply.
    if (inboundMessageId) {
      await showTypingIndicator(db, accountId, inboundMessageId)
    }

    // Ground the reply in the account's knowledge base (best-effort).
    const knowledge = await retrieveKnowledge(
      db,
      accountId,
      config,
      latestUserMessage(messages),
    )

    let text = ''
    let handoff = false
    if (mustHandOffWithoutKnowledge(config.knowledgeOnly, knowledge)) {
      // Knowledge-only mode with nothing approved to answer from: hand
      // off without calling the model.
      handoff = true
    } else {
      const systemPrompt = buildSystemPrompt({
        userPrompt: config.systemPrompt,
        mode: 'auto_reply',
        knowledge,
        knowledgeOnly: config.knowledgeOnly,
      })

      const generated = await generateReply({
        config,
        systemPrompt,
        messages,
      })
      text = generated.text
      handoff = generated.handoff

      // Knowledge-only: a number or month name the excerpts never wrote
      // (a derived example date, an estimated amount) is not sent; the
      // thread goes to a human instead.
      if (config.knowledgeOnly && !handoff && text) {
        const ungrounded = unsupportedFacts(text, knowledge)
        if (ungrounded.length > 0) {
          console.warn(
            `[ai auto-reply] reply held back, not in the knowledge base: ${ungrounded.join(', ')}`,
          )
          handoff = true
        }
      }

      // Record token spend on the account's BYO key. Fire-and-forget so it
      // never adds latency to the customer-facing send: `logAiUsage`
      // swallows its own errors, so the floating promise can't reject.
      // Logged regardless of handoff — the provider call happened either
      // way.
      void logAiUsage(db, {
        accountId,
        conversationId,
        mode: 'auto_reply',
        provider: config.provider,
        model: config.model,
        usage: generated.usage,
      })
    }

    if (handoff || !text) {
      // The model can't (or shouldn't) answer — hand it to a human.
      await handOff()
      return false
    }

    if (
      inboundMessageId &&
      (await hasNewerInbound(db, conversationId, inboundMessageId))
    ) {
      return false
    }

    // Atomically claim a reply slot: the cap check + increment happen in
    // one UPDATE, so concurrent inbounds can never overshoot the cap. If
    // another inbound just took the last slot, `claimed` is false and we
    // skip the send. (We consume a slot slightly before the send lands —
    // fail-safe: under-reply rather than over-reply.)
    const { data: claimed, error: claimErr } = await db.rpc(
      'claim_ai_reply_slot',
      {
        conversation_id: conversationId,
        max_replies: config.autoReplyMaxPerConversation,
      },
    )
    if (claimErr) {
      // A real error here (vs. losing the cap race) is almost always a
      // deploy issue — e.g. `claim_ai_reply_slot` not EXECUTE-able by the
      // service role, or the migration not applied. Log it loudly: a
      // silent return makes "auto-reply never fires" undiagnosable.
      console.error('[ai auto-reply] claim_ai_reply_slot failed:', claimErr)
      return false
    }
    if (claimed !== true) return false

    await engineSendText({
      accountId,
      userId: configOwnerUserId,
      conversationId,
      contactId,
      text,
      aiGenerated: true,
    })
    return true
  } catch (err) {
    console.error('[ai auto-reply] dispatch failed:', err)
    return false
  }
}

/**
 * Stop auto-replying on this thread and hand it to a human. We (a) pause
 * the bot here (sticky until re-enabled), (b) route the conversation to
 * the configured handoff agent — null leaves it in the shared queue —
 * and (c) leave a short internal note so whoever picks it up has
 * context. Assigning fires the `on_conversation_assigned` trigger, which
 * notifies the agent. When the account set a handoff notice, the
 * customer gets it so the thread doesn't just go quiet.
 */
async function handOffToHuman(
  db: ReturnType<typeof supabaseAdmin>,
  args: {
    accountId: string
    conversationId: string
    contactId: string
    configOwnerUserId: string
    handoffAgentId: string | null
    handoffMessage: string | null
    messages: Awaited<ReturnType<typeof buildConversationContext>>
    replyCount: number
  },
): Promise<void> {
  const { conversationId, handoffAgentId, messages, replyCount } = args
  const summary = buildHandoffSummary({ messages, replyCount })
  await db
    .from('conversations')
    .update({ ai_autoreply_disabled: true, ai_handoff_summary: summary })
    .eq('id', conversationId)
  // Only set the assignee when a target is configured AND the thread
  // isn't already owned — never stomp an existing human assignment.
  if (handoffAgentId) {
    await db
      .from('conversations')
      .update({ assigned_agent_id: handoffAgentId })
      .eq('id', conversationId)
      .is('assigned_agent_id', null)
  }
  if (args.handoffMessage) {
    // Best-effort: the thread is already routed, so a failed notice must
    // not undo the handoff.
    try {
      await engineSendText({
        accountId: args.accountId,
        userId: args.configOwnerUserId,
        conversationId,
        contactId: args.contactId,
        text: args.handoffMessage,
        aiGenerated: true,
      })
    } catch (err) {
      console.warn('[ai auto-reply] handoff notice failed (continuing):', err)
    }
  }
}

async function hasNewerInbound(
  db: ReturnType<typeof supabaseAdmin>,
  conversationId: string,
  inboundMessageId: string,
): Promise<boolean> {
  const { data, error } = await db
    .from('messages')
    .select('message_id')
    .eq('conversation_id', conversationId)
    .eq('sender_type', 'customer')
    .order('created_at', { ascending: false })
    .limit(1)
  if (error || !data || data.length === 0) return false
  return data[0].message_id !== inboundMessageId
}

/**
 * Best-effort "typing…" for the inbound we're about to answer. Swallows
 * every failure (no WhatsApp config, bad token, Meta 4xx) with a warning
 * — the indicator is cosmetic, the reply is not.
 */
async function showTypingIndicator(
  db: ReturnType<typeof supabaseAdmin>,
  accountId: string,
  inboundMessageId: string,
): Promise<void> {
  try {
    const { phoneNumberId, accessToken } = await loadAccountMetaCredentials(
      db,
      accountId,
    )
    await sendTypingIndicator({
      phoneNumberId,
      accessToken,
      messageId: inboundMessageId,
    })
  } catch (err) {
    console.warn('[ai auto-reply] typing indicator failed (continuing):', err)
  }
}
