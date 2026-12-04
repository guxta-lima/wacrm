import { describe, expect, it } from 'vitest'
import { toWhatsAppFormat } from './whatsapp-format'

describe('toWhatsAppFormat', () => {
  it('turns Markdown bold into WhatsApp bold', () => {
    expect(toWhatsAppFormat('vence no **dia 20** e o **DAS-MEI** também')).toBe(
      'vence no *dia 20* e o *DAS-MEI* também',
    )
  })

  it('converts double underscores and strikethrough', () => {
    expect(toWhatsAppFormat('__nota__ e ~~antigo~~')).toBe('_nota_ e ~antigo~')
  })

  it('turns headings into bold lines', () => {
    expect(toWhatsAppFormat('## Documentos\n- PDF')).toBe('*Documentos*\n- PDF')
  })

  it('writes links as text followed by the address', () => {
    expect(toWhatsAppFormat('veja [o portal](https://gov.br/mei)')).toBe(
      'veja o portal (https://gov.br/mei)',
    )
  })

  it('leaves WhatsApp markup and plain text alone', () => {
    const text = '*já negrito* _itálico_ 2 * 3 = 6 #tag'
    expect(toWhatsAppFormat(text)).toBe(text)
  })

  it('does not join bold markers across lines', () => {
    expect(toWhatsAppFormat('**a\nb**')).toBe('**a\nb**')
  })
})
