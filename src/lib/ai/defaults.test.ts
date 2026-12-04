import { describe, expect, it } from 'vitest'
import { buildSystemPrompt, HANDOFF_SENTINEL, mustHandOffWithoutKnowledge } from './defaults'

describe('knowledge-only mode', () => {
  it('gate: hands off only when the mode is on and nothing was retrieved', () => {
    expect(mustHandOffWithoutKnowledge(true, [])).toBe(true)
    expect(mustHandOffWithoutKnowledge(true, ['x'])).toBe(false)
    expect(mustHandOffWithoutKnowledge(false, [])).toBe(false)
  })

  it('adds the strict rules to the auto-reply prompt only', () => {
    const strict = buildSystemPrompt({ userPrompt: null, mode: 'auto_reply', knowledge: ['k'], knowledgeOnly: true })
    expect(strict).toContain('Knowledge-only mode')
    expect(strict).toContain('never from general knowledge')
    expect(strict).toContain(HANDOFF_SENTINEL)
    expect(strict).toContain('Never write a date, amount, deadline')
    const draft = buildSystemPrompt({ userPrompt: null, mode: 'draft', knowledge: ['k'], knowledgeOnly: true })
    expect(draft).not.toContain('Knowledge-only mode')
    const off = buildSystemPrompt({ userPrompt: null, mode: 'auto_reply', knowledge: ['k'] })
    expect(off).not.toContain('Knowledge-only mode')
  })
})
