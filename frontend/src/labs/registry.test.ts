import { describe, expect, it } from 'vitest'
import { getLab, labs } from './registry'

describe('registro de laboratórios', () => {
  it('registra os cinco do módulo 2, com carregamento que funciona', async () => {
    expect(Object.keys(labs).sort()).toEqual(['distribuicoes-probabilidade', 'gradiente-descendente', 'teorema-bayes', 'transformacao-matrizes', 'vetores'])
    for (const lab of Object.values(labs)) expect((await lab.load()).default).toBeTypeOf('function')
  })
  it('não devolve laboratório inexistente nem propriedade herdada', () => {
    expect(getLab('k-means')).toBeUndefined()
    expect(getLab('toString')).toBeUndefined()
  })
})
