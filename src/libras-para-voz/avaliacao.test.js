import { describe, expect, it } from 'vitest'
import { criarAvaliacao, resumirAvaliacao, resultadosDoContexto } from './avaliacao.js'

const contexto = { aparelho: 'notebook', parametros: { quadrosSeguidos: 3, validadeQuadroMs: 1500, k: 3 }, base: { assinatura: 'demo', exemplos: 60 } }
const caso = { tipo: 'gesto', alvo: 'a', esperado: ['a'] }
const aceito = gesto => ({ gesto, confianca: 1 })
function observar(a, gesto = 'a') { for (let i = 0; i < 15; i++) a.observar(aceito(gesto), i * 160) }
function tentativa(a, c, sequencia, ctx = contexto) {
  a.iniciar(c, ctx, 0); observar(a)
  for (const [i, gesto] of sequencia.entries()) a.aceitar(aceito(gesto), 1000 + i * 200)
  return a.registrar(2500)
}

describe('avaliação de tentativas independentes', () => {
  it('não reutiliza a última previsão aceita entre tentativas', () => {
    const a = criarAvaliacao()
    expect(tentativa(a, caso, ['a']).acerto).toBe(true)
    expect(tentativa(a, caso, []).acerto).toBe(false)
    expect(a.resultados()).toHaveLength(2)
  })
  it('não considera ausência de câmera ou tempo sem mão um acerto de desconhecido', () => {
    const a = criarAvaliacao()
    a.iniciar({ tipo: 'desconhecido', alvo: 'v', esperado: [] }, contexto, 0)
    expect(() => a.registrar(5000)).toThrow()
    for (let i = 0; i < 10; i++) a.observar(aceito('desconhecido'), i * 33)
    a.observar(null, 500)
    expect(() => a.registrar(10000)).toThrow()
  })
  it('rejeições com mão visível contam como acerto das formas desconhecidas', () => {
    const a = criarAvaliacao()
    a.iniciar({ tipo: 'desconhecido', alvo: 'v', esperado: [] }, contexto, 0)
    observar(a, 'desconhecido')
    a.aceitar(aceito('desconhecido'), 1500)
    expect(a.registrar(2500)).toMatchObject({ acerto: true, quadrosRejeitados: 15, aceitos: [] })
  })
  it('uma palavra errada no meio não é escondida pelo acerto final', () => {
    const a = criarAvaliacao()
    expect(tentativa(a, caso, ['b', 'a']).acerto).toBe(false)
    expect(tentativa(a, caso, ['a', 'a']).acerto).toBe(false)
    const resumo = resumirAvaliacao(a.resultados(), ['a', 'b'])
    expect(resumo.totais.a).toEqual({ tentativas: 2, acertos: 0 })
    expect(resumo.matriz.a.b).toBe(1)
    expect(resumo.matriz.a.a).toBe(1)
  })
  it('transição só acerta a sequência exata e não polui a matriz de gestos', () => {
    const a = criarAvaliacao(), t = { tipo: 'transicao', alvo: 'a>b', esperado: ['a', 'b'] }
    expect(tentativa(a, t, ['a', 'b']).acerto).toBe(true)
    for (const seq of [['a', 'c', 'b'], ['b'], ['b', 'a'], ['a', 'a', 'b']]) expect(tentativa(a, t, seq).acerto).toBe(false)
    const resumo = resumirAvaliacao(a.resultados(), ['a', 'b', 'c'])
    expect(resumo.totais['a>b']).toEqual({ tentativas: 5, acertos: 1 })
    expect(Object.values(resumo.matriz).flatMap(Object.values).every(v => v === 0)).toBe(true)
  })
  it('separa aparelho, parâmetros e base, sem misturar percentuais', () => {
    const a = criarAvaliacao()
    tentativa(a, caso, ['a'])
    tentativa(a, caso, ['b'], { ...contexto, aparelho: 'celular' })
    tentativa(a, caso, ['b'], { ...contexto, parametros: { ...contexto.parametros, k: 5 } })
    tentativa(a, caso, ['b'], { ...contexto, base: { assinatura: 'outra', exemplos: 60 } })
    expect(resultadosDoContexto(a.resultados(), contexto)).toHaveLength(1)
    expect(a.resultados()).toHaveLength(4)
  })
  it('cancela tentativa parcial e copia dados; o relatório não guarda vetores', () => {
    const a = criarAvaliacao(), c = structuredClone(contexto)
    a.iniciar(caso, c, 0); a.cancelar()
    expect(() => a.registrar(3000)).toThrow()
    a.iniciar(caso, c, 0); c.parametros.k = 99
    observar(a)
    a.aceitar({ ...aceito('a'), vetor: Array(63).fill(0), imagem: 'não guardar' }, 1000)
    a.registrar(2500)
    const r = a.resultados()
    expect(r[0].parametros.k).toBe(3)
    expect(r[0].aceitos[0]).toEqual({ gesto: 'a', confianca: 1, aposMs: 1000 })
    r[0].aceitos.push(aceito('b'))
    expect(a.resultados()[0].aceitos).toHaveLength(1)
  })
  it('contabiliza 8 acertos em 10 e a coluna de não aceitação', () => {
    const a = criarAvaliacao()
    for (let i = 0; i < 10; i++) tentativa(a, caso, i < 8 ? ['a'] : [])
    const r = resumirAvaliacao(a.resultados(), ['a', 'b'])
    expect(r.totais.a).toEqual({ acertos: 8, tentativas: 10 })
    expect(r.matriz.a.desconhecido).toBe(2)
  })
})
