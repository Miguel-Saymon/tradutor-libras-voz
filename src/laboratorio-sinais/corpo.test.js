import { describe, expect, it } from 'vitest'
import { normalizarMao } from '../libras-para-voz/normalizacao.js'
import { gerarCorpo } from './corpo-sintetico.js'
import { INICIO_MAO, INICIO_POSE, lerCorpo, maosDoQuadro, poseDoQuadro, quadroCorpoValido, TAMANHO_CORPO } from './corpo.js'

const { maos, pose } = gerarCorpo('obrigado', { semente: 3 })[20]

describe('quadro com as duas mãos e o corpo', () => {
  it('guarda cada mão no lugar do seu rótulo, com o formato e as posições na imagem', () => {
    const quadro = lerCorpo(maos, pose)
    expect(quadro).toHaveLength(TAMANHO_CORPO)
    expect(TAMANHO_CORPO).toBe(170)
    for (const rotulo of ['Right', 'Left']) {
      const i = maos.handedness.findIndex(c => c[0].categoryName === rotulo)
      const inicio = INICIO_MAO[rotulo], pontos = maos.landmarks[i]
      expect(quadro[inicio]).toBe(1)
      expect(quadro.slice(inicio + 1, inicio + 64)).toEqual(normalizarMao(maos.worldLandmarks[i]))
      expect(quadro.slice(inicio + 64, inicio + 68)).toEqual([pontos[0].x, pontos[0].y, pontos[9].x, pontos[9].y])
    }
    expect(maosDoQuadro(quadro).map(m => m.rotulo)).toEqual(['Right', 'Left'])
    expect(maosDoQuadro(quadro)[0].pulso).toEqual(quadro.slice(64, 66))
    expect(quadroCorpoValido(quadro)).toBe(true)
  })

  it('guarda 11 pontos da pose com a visibilidade', () => {
    const quadro = lerCorpo(maos, pose)
    expect(quadro[INICIO_POSE]).toBe(1)
    const corpo = poseDoQuadro(quadro)
    expect(Object.keys(corpo)).toHaveLength(11)
    expect(corpo.nariz).toEqual({ x: pose.landmarks[0][0].x, y: pose.landmarks[0][0].y, v: 0.99 })
    expect(corpo['ombro-esquerdo']).toMatchObject({ x: pose.landmarks[0][11].x, y: pose.landmarks[0][11].y })
    expect(corpo['pulso-direito']).toMatchObject({ x: pose.landmarks[0][16].x })
    const semVisibilidade = { landmarks: [pose.landmarks[0].map(({ visibility, ...p }) => p)] }
    expect(poseDoQuadro(lerCorpo(maos, semVisibilidade)).nariz.v).toBe(1)
  })

  it('sem pose (ou com pontos faltando), guarda só as mãos', () => {
    for (const semPose of [{ landmarks: [] }, null, { landmarks: [pose.landmarks[0].slice(0, 10)] }]) {
      const quadro = lerCorpo(maos, semPose)
      expect(quadro[INICIO_POSE]).toBe(0)
      expect(poseDoQuadro(quadro)).toBeNull()
      expect(quadroCorpoValido(quadro)).toBe(true)
    }
  })

  it('duas mãos com o mesmo rótulo: a segunda vai para o outro lugar', () => {
    const mesmo = { ...maos, handedness: [[{ categoryName: 'Right' }], [{ categoryName: 'Right' }]] }
    const quadro = lerCorpo(mesmo, pose)
    expect([quadro[INICIO_MAO.Right], quadro[INICIO_MAO.Left]]).toEqual([1, 1])
    expect(quadro.slice(INICIO_MAO.Left + 1, INICIO_MAO.Left + 64)).toEqual(normalizarMao(maos.worldLandmarks[1]))
  })

  it('sem nenhuma mão válida devolve null', () => {
    expect(lerCorpo({ landmarks: [], worldLandmarks: [], handedness: [] }, pose)).toBeNull()
    expect(lerCorpo(null, pose)).toBeNull()
    expect(lerCorpo({ ...maos, landmarks: maos.landmarks.map(l => l.slice(1)) }, pose)).toBeNull()
    expect(lerCorpo({ ...maos, handedness: maos.handedness.map(() => [{ categoryName: 'Outra' }]) }, pose)).toBeNull()
  })

  it('reconhece quadros inválidos', () => {
    const quadro = lerCorpo(maos, pose)
    expect(quadroCorpoValido(quadro.slice(1))).toBe(false)
    expect(quadroCorpoValido(Object.assign([...quadro], { [INICIO_POSE]: 0.5 }))).toBe(false)
    expect(quadroCorpoValido(Object.assign([...quadro], { [INICIO_MAO.Right]: 0, [INICIO_MAO.Left]: 0 }))).toBe(false)
    expect(quadroCorpoValido(Object.assign([...quadro], { 5: NaN }))).toBe(false)
    expect(quadroCorpoValido(null)).toBe(false)
  })
})
