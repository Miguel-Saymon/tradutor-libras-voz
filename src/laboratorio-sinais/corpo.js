import { normalizarMao } from '../libras-para-voz/normalizacao.js'

/*
 * Quadro com as duas mãos e o corpo (formato "maos-pose-v1").
 *
 * Guarda os pontos quase crus, para dar para mudar o reconhecimento depois sem
 * coletar de novo. Cada quadro é um array de 170 números:
 *
 *   [0..67]    mão com rótulo "Right" do MediaPipe
 *   [68..135]  mão com rótulo "Left"
 *              cada mão: [presente (0/1), 63 do formato (normalizarMao),
 *                         pulso x, pulso y, base do dedo médio x, base y]
 *              x e y na imagem, de 0 a 1 (sem a proporção do vídeo).
 *   [136]      pose presente (0/1)
 *   [137..169] 11 pontos da pose, cada um [x, y, visibilidade]:
 *              nariz, olhos, cantos da boca, ombros, cotovelos e pulsos.
 *
 * Os rótulos podem estar trocados (o MediaPipe erra às vezes); quem acompanha
 * as mãos de verdade é trilhas.js. Se as duas mãos vierem com o mesmo rótulo,
 * a segunda vai para o outro lugar. Os pontos de pose "esquerda"/"direita" são
 * os do próprio MediaPipe.
 *
 * Funções
 *   lerCorpo(resultadoMaos, resultadoPose) → quadro, ou null sem nenhuma mão
 *   quadroCorpoValido(quadro) → boolean
 *   maosDoQuadro(quadro) → [{ rotulo, forma, pulso: [x, y], base: [x, y] }]
 *   poseDoQuadro(quadro) → null ou { nariz: { x, y, v }, 'ombro-esquerdo': ..., ... }
 */

export const FORMATO_CORPO = 'maos-pose-v1'
export const TAMANHO_MAO = 68
export const INICIO_MAO = Object.freeze({ Right: 0, Left: 68 })
export const INICIO_POSE = 136
export const PONTOS_POSE = Object.freeze([0, 2, 5, 9, 10, 11, 12, 13, 14, 15, 16])
export const NOMES_POSE = Object.freeze([
  'nariz', 'olho-esquerdo', 'olho-direito', 'boca-esquerda', 'boca-direita',
  'ombro-esquerdo', 'ombro-direito', 'cotovelo-esquerdo', 'cotovelo-direito', 'pulso-esquerdo', 'pulso-direito',
])
export const TAMANHO_CORPO = INICIO_POSE + 1 + PONTOS_POSE.length * 3

export function lerCorpo(resultadoMaos, resultadoPose) {
  const quadro = new Array(TAMANHO_CORPO).fill(0)
  const ocupados = new Set()
  ;(resultadoMaos?.handedness ?? []).forEach((categorias, i) => {
    let rotulo = categorias?.[0]?.categoryName
    if (!Object.hasOwn(INICIO_MAO, rotulo)) return
    if (ocupados.has(rotulo)) rotulo = rotulo === 'Right' ? 'Left' : 'Right'
    if (ocupados.has(rotulo)) return
    const forma = normalizarMao(resultadoMaos.worldLandmarks?.[i])
    const pontos = resultadoMaos.landmarks?.[i]
    if (!forma || !Array.isArray(pontos) || pontos.length !== 21) return
    const posicoes = [pontos[0]?.x, pontos[0]?.y, pontos[9]?.x, pontos[9]?.y]
    if (!posicoes.every(Number.isFinite)) return
    const inicio = INICIO_MAO[rotulo]
    quadro[inicio] = 1
    forma.forEach((valor, d) => { quadro[inicio + 1 + d] = valor })
    posicoes.forEach((valor, d) => { quadro[inicio + 64 + d] = valor })
    ocupados.add(rotulo)
  })
  if (!ocupados.size) return null

  const pose = resultadoPose?.landmarks?.[0]
  if (Array.isArray(pose) && PONTOS_POSE.every(i => Number.isFinite(pose[i]?.x) && Number.isFinite(pose[i]?.y))) {
    quadro[INICIO_POSE] = 1
    PONTOS_POSE.forEach((indice, k) => {
      const ponto = pose[indice]
      quadro[INICIO_POSE + 1 + k * 3] = ponto.x
      quadro[INICIO_POSE + 2 + k * 3] = ponto.y
      quadro[INICIO_POSE + 3 + k * 3] = Number.isFinite(ponto.visibility) ? ponto.visibility : 1
    })
  }
  return quadro
}

export function quadroCorpoValido(quadro) {
  if (!Array.isArray(quadro) || quadro.length !== TAMANHO_CORPO || !quadro.every(Number.isFinite)) return false
  const flags = [INICIO_MAO.Right, INICIO_MAO.Left, INICIO_POSE].map(i => quadro[i])
  return flags.every(f => f === 0 || f === 1) && (flags[0] === 1 || flags[1] === 1)
}

export function maosDoQuadro(quadro) {
  return Object.entries(INICIO_MAO).filter(([, inicio]) => quadro[inicio] === 1).map(([rotulo, inicio]) => ({
    rotulo,
    forma: quadro.slice(inicio + 1, inicio + 64),
    pulso: [quadro[inicio + 64], quadro[inicio + 65]],
    base: [quadro[inicio + 66], quadro[inicio + 67]],
  }))
}

export function poseDoQuadro(quadro) {
  if (quadro[INICIO_POSE] !== 1) return null
  return Object.fromEntries(NOMES_POSE.map((nome, k) => [nome, {
    x: quadro[INICIO_POSE + 1 + k * 3], y: quadro[INICIO_POSE + 2 + k * 3], v: quadro[INICIO_POSE + 3 + k * 3],
  }]))
}
