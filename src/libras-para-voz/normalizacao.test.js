import { describe, expect, it } from 'vitest'
import baseArquivo from '../../public/gestos.json'
import { classificar } from './knn.js'
import { escolherMao, espelharVetor, normalizarMao, vetorDaMao } from './normalizacao.js'

const mao = () => Array.from({ length: 21 }, (_, i) => ({ x: i / 100, y: i / 50, z: -i / 200 }))
const comparar = (a, b) => a.forEach((valor, i) => expect(valor).toBeCloseTo(b[i], 10))

describe('normalização dos pontos', () => {
  it('gera 63 valores com pulso zero e distância 0–9 unitária, sem alterar entrada', () => {
    const pontos = mao(), copia = structuredClone(pontos)
    const vetor = normalizarMao(pontos)
    expect(vetor).toHaveLength(63)
    expect(vetor.slice(0, 3)).toEqual([0, 0, 0])
    expect(Math.hypot(...vetor.slice(27, 30))).toBeCloseTo(1)
    expect(pontos).toEqual(copia)
    expect(vetor.slice(3, 6)).toEqual([pontos[1].x, pontos[1].y, pontos[1].z].map(x => x / Math.hypot(.09, .18, -.045)))
  })
  it('é invariante à translação', () => {
    comparar(normalizarMao(mao().map(p => ({ x: p.x + 5, y: p.y - 3, z: p.z + 2 }))), normalizarMao(mao()))
  })
  it('é invariante à escala positiva', () => {
    comparar(normalizarMao(mao().map(p => ({ x: p.x * 7, y: p.y * 7, z: p.z * 7 }))), normalizarMao(mao()))
  })
  it('preserva rotação e profundidade', () => {
    expect(normalizarMao(mao().map(p => ({ x: -p.y, y: p.x, z: p.z })))).not.toEqual(normalizarMao(mao()))
    expect(normalizarMao(mao())[5]).toBeLessThan(0)
  })
  it('recusa uma mão degenerada e pontos inválidos', () => {
    expect(normalizarMao(Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 })))).toBeNull()
    const invalida = mao(); invalida[5].x = Infinity
    expect(normalizarMao(invalida)).toBeNull()
    expect(normalizarMao(mao().slice(1))).toBeNull()
    expect(normalizarMao(null)).toBeNull()
  })
  it('seleciona a direita pelo rótulo, independentemente da ordem das duas mãos', () => {
    const direita = mao(), esquerda = mao().map(p => ({ ...p, x: -p.x }))
    const resultado = { worldLandmarks: [esquerda, direita], handedness: [[{ categoryName: 'Left' }], [{ categoryName: 'Right' }]] }
    expect(vetorDaMao(resultado)).toEqual(normalizarMao(direita))
    resultado.worldLandmarks.reverse(); resultado.handedness.reverse()
    expect(vetorDaMao(resultado)).toEqual(normalizarMao(direita))
    expect(vetorDaMao(resultado, 'Left')).toEqual(normalizarMao(esquerda))
  })
  it('sem a mão configurada, usa a outra espelhada', () => {
    const direita = mao(), esquerda = mao().map(p => ({ ...p, x: -p.x }))
    comparar(vetorDaMao({ worldLandmarks: [esquerda], handedness: [[{ categoryName: 'Left' }]] }), normalizarMao(direita))
    comparar(vetorDaMao({ worldLandmarks: [direita], handedness: [[{ categoryName: 'Right' }]] }, 'Left'), normalizarMao(esquerda))
  })
  it('escolhe a mão e diz quando ela precisa ser espelhada', () => {
    const duas = { handedness: [[{ categoryName: 'Left' }], [{ categoryName: 'Right' }]] }
    expect(escolherMao(duas)).toEqual({ indice: 1, espelhada: false })
    expect(escolherMao(duas, 'Left')).toEqual({ indice: 0, espelhada: false })
    expect(escolherMao({ handedness: [[{ categoryName: 'Left' }]] })).toEqual({ indice: 0, espelhada: true })
    expect(escolherMao({ handedness: [] })).toBeNull()
    expect(escolherMao({ handedness: [[{ categoryName: 'Left' }]] }, 'Outra')).toBeNull()
  })
  it('espelha só o x, sem alterar a entrada, e espelhar duas vezes volta ao original', () => {
    const vetor = normalizarMao(mao()), copia = [...vetor]
    const espelhado = espelharVetor(vetor)
    expect(vetor).toEqual(copia)
    espelhado.forEach((valor, i) => expect(valor).toBe(i % 3 === 0 ? 0 - vetor[i] : vetor[i]))
    expect(Object.is(espelhado[0], -0)).toBe(false)
    expect(espelharVetor(espelhado)).toEqual(vetor)
  })
  it('não inventa coordenadas world', () => {
    expect(vetorDaMao({ handedness: [[{ categoryName: 'Right' }]] })).toBeNull()
    expect(vetorDaMao({ handedness: [[{ categoryName: 'Left' }]] })).toBeNull()
    expect(vetorDaMao({ worldLandmarks: [mao()], handedness: [[{ categoryName: 'Desconhecida' }]] })).toBeNull()
    expect(vetorDaMao(null)).toBeNull()
  })
  it('a mão esquerda é reconhecida com os exemplos reais da direita', () => {
    // Cada exemplo real vira uma mão esquerda (espelho) e é classificado sem ele mesmo na base.
    for (const gesto of new Set(baseArquivo.exemplos.map(e => e.gesto))) {
      const indice = baseArquivo.exemplos.findIndex(e => e.gesto === gesto)
      const { vetor } = baseArquivo.exemplos[indice]
      const esquerda = Array.from({ length: 21 }, (_, p) => ({ x: -vetor[p * 3], y: vetor[p * 3 + 1], z: vetor[p * 3 + 2] }))
      const doResultado = vetorDaMao({ worldLandmarks: [esquerda], handedness: [[{ categoryName: 'Left' }]] }, baseArquivo.mao)
      const outros = baseArquivo.exemplos.filter((_, i) => i !== indice)
      expect(classificar(doResultado, outros, 3).gesto).toBe(gesto)
    }
  })
})
