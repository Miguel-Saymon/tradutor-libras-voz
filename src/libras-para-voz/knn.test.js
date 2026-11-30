import { describe, expect, it } from 'vitest'
import { classificar, sugerirLimiar } from './knn.js'

const vetor = x => [x, ...Array(62).fill(0)]
const exemplo = (gesto, x) => ({ gesto, vetor: vetor(x) })

describe('KNN', () => {
  it('k=1 usa o exemplo mais próximo e não modifica a base', () => {
    const base = [exemplo('a', 5), exemplo('b', 1)], copia = structuredClone(base)
    expect(classificar(vetor(0), base, 1)).toEqual({ gesto: 'b', confianca: 1, kEfetivo: 1, candidato: 'b', distancia: 1, motivo: null })
    expect(base).toEqual(copia)
  })
  it('k altera o voto e confiança é a fração de votos do vencedor', () => {
    const base = [exemplo('a', .1), exemplo('b', .2), exemplo('b', .3)]
    expect(classificar(vetor(0), base, 1).gesto).toBe('a')
    expect(classificar(vetor(0), base, 3)).toEqual({ gesto: 'b', confianca: 2 / 3, kEfetivo: 3, candidato: 'b', distancia: .1, motivo: null })
  })
  it('limita k à quantidade disponível e retorna null com base vazia', () => {
    expect(classificar(vetor(0), [exemplo('a', 0)], 9).kEfetivo).toBe(1)
    expect(classificar(vetor(0), [], 3)).toBeNull()
  })
  it('desempata pela soma das distâncias, depois pelo ID, sem depender da ordem', () => {
    expect(classificar(vetor(0), [exemplo('a', 2), exemplo('b', 1)], 2).gesto).toBe('b')
    const base = [exemplo('b', 1), exemplo('a', -1)]
    expect(classificar(vetor(0), base, 2).gesto).toBe('a')
    expect(classificar(vetor(0), base.reverse(), 2).gesto).toBe('a')
    expect(classificar(vetor(0), base, 1).gesto).toBe('a')
  })
  it('mede todas as coordenadas do vetor', () => {
    const consulta = vetor(0); consulta[62] = 10
    expect(classificar(consulta, [exemplo('a', 0), { gesto: 'b', vetor: consulta }], 1).gesto).toBe('b')
  })
  it('recusa k, vetores e exemplos inválidos', () => {
    for (const k of [0, -1, 1.5, NaN]) expect(() => classificar(vetor(0), [], k)).toThrow()
    expect(() => classificar([1], [])).toThrow()
    expect(() => classificar(vetor(NaN), [])).toThrow()
    expect(() => classificar(vetor(0), [exemplo('', 1)])).toThrow()
  })
})

describe('rejeição de formas desconhecidas', () => {
  const base = [exemplo('a', 0), exemplo('a', .1), exemplo('a', .2)]
  it('rejeita distância excessiva mesmo com confiança de 100%', () => {
    expect(classificar(vetor(5), base, 3, { distanciaMaxima: 1 })).toMatchObject({
      gesto: 'desconhecido', motivo: 'distancia', candidato: 'a', confianca: 1, distancia: 4.8,
    })
  })
  it('aceita no limite inclusivo e rejeita imediatamente acima', () => {
    expect(classificar(vetor(1), [exemplo('a', 0)], 1, { distanciaMaxima: 1 }).gesto).toBe('a')
    expect(classificar(vetor(1.0001), [exemplo('a', 0)], 1, { distanciaMaxima: 1 }).gesto).toBe('desconhecido')
  })
  it('usa todas as 63 dimensões também na rejeição', () => {
    const v = vetor(0); v[62] = 2
    expect(classificar(v, base, 3, { distanciaMaxima: 1 }).motivo).toBe('distancia')
  })
  it('voto mínimo rejeita maioria insuficiente perto dos exemplos', () => {
    const misturados = [exemplo('a', .1), exemplo('b', .2), exemplo('b', .3)]
    expect(classificar(vetor(0), misturados, 3, { proporcaoMinimaVotos: .67 })).toMatchObject({
      gesto: 'desconhecido', motivo: 'votos', confianca: 2 / 3,
    })
    expect(classificar(vetor(0), misturados, 3, { proporcaoMinimaVotos: 2 / 3 }).gesto).toBe('b')
  })
  it('unanimidade passa e empate não passa quando é exigida maioria', () => {
    expect(classificar(vetor(0), base, 3, { proporcaoMinimaVotos: 1 }).gesto).toBe('a')
    expect(classificar(vetor(0), [exemplo('a', 0), exemplo('b', .1)], 2, { proporcaoMinimaVotos: .6 }).motivo).toBe('votos')
  })
  it('voto usa k efetivo quando faltam exemplos', () => {
    expect(classificar(vetor(0), base, 99, { proporcaoMinimaVotos: 1 }).gesto).toBe('a')
  })
  it('recusa limites inválidos', () => {
    for (const distanciaMaxima of [-1, NaN, -Infinity]) expect(() => classificar(vetor(0), base, 3, { distanciaMaxima })).toThrow()
    for (const proporcaoMinimaVotos of [-.1, 1.1, NaN, Infinity]) expect(() => classificar(vetor(0), base, 3, { proporcaoMinimaVotos })).toThrow()
  })
})

describe('sugestão a partir da base', () => {
  it('remove duplicatas, exclui o próprio vetor e usa a classe mais dispersa', () => {
    const base = [exemplo('a', 0), exemplo('a', 0), exemplo('a', 2), exemplo('b', 10), exemplo('b', 14)]
    const copia = structuredClone(base)
    expect(sugerirLimiar(base)).toEqual({ distanciaMaxima: 6, classes: [
      { gesto: 'a', distintos: 2, amostrados: 2, p95: 2 }, { gesto: 'b', distintos: 2, amostrados: 2, p95: 4 },
    ] })
    expect(base).toEqual(copia)
  })
  it('não inventa sugestão com classe ausente ou só duplicatas', () => {
    expect(sugerirLimiar([]).distanciaMaxima).toBeNull()
    expect(sugerirLimiar([exemplo('a', 0), exemplo('a', 0)]).distanciaMaxima).toBeNull()
    expect(sugerirLimiar([exemplo('a', 0), exemplo('a', 1)], ['a', 'b']).distanciaMaxima).toBeNull()
  })
  it('limita a amostra por classe para não calcular todos os pares', () => {
    const r = sugerirLimiar(Array.from({ length: 300 }, (_, i) => exemplo('a', i)))
    expect(r.classes[0]).toMatchObject({ distintos: 300, amostrados: 200 })
    expect(r.distanciaMaxima).toBeGreaterThan(0)
  })
})
