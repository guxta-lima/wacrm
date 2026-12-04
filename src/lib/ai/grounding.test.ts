import { describe, expect, it } from 'vitest'
import { unsupportedFacts } from './grounding'

const DAS =
  'O DAS de cada mês vence no **dia 20 do mês seguinte** ao do faturamento.'

describe('unsupportedFacts', () => {
  it('accepts a reply that only repeats the excerpt', () => {
    expect(unsupportedFacts('O DAS vence no *dia 20 do mês seguinte*.', [DAS])).toEqual([])
  })

  it('flags a derived example with a month the excerpt never names', () => {
    expect(
      unsupportedFacts(
        'Vence no dia 20 do mês seguinte. Por exemplo, o de janeiro vence em 20 de fevereiro.',
        [DAS],
      ),
    ).toEqual(['janeiro', 'fevereiro'])
  })

  it('flags an amount that is not in the excerpt', () => {
    expect(unsupportedFacts('O DAS fica em torno de R$ 350,00.', [DAS])).toEqual(['35000'])
  })

  it('matches amounts regardless of the separator style', () => {
    const mei = 'O limite do MEI é de R$ 81 mil por ano. Simples: R$ 4,8 milhões.'
    expect(unsupportedFacts('Limite de R$ 81 mil; no Simples, R$ 4.8 milhões.', [mei])).toEqual([])
  })

  it('accepts dates written in the excerpt', () => {
    const k = 'A DASN-SIMEI é entregue até **31 de maio**.'
    expect(unsupportedFacts('Você entrega até 31 de maio.', [k])).toEqual([])
  })

  it('ignores text with no numbers or months', () => {
    expect(unsupportedFacts('Quem emite a nota é o vendedor.', [DAS])).toEqual([])
  })
})
