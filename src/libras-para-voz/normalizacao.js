export const DIMENSOES = 63
export const NORMALIZACAO = 'pulso-medio-world-xyz-v1'

/**
 * Recebe os 21 worldLandmarks (x, y, z em metros) do MediaPipe.
 * Subtrai o pulso (0), divide pela distância 3D entre 0 e 9 e retorna
 * [x0, y0, z0, x1, y1, z1, ..., x20, y20, z20]. Não altera a entrada.
 * Não remove rotação nem espelha os pontos: varie ângulos na coleta.
 */
export function normalizarMao(pontos) {
  if (!Array.isArray(pontos) || pontos.length !== 21 ||
      pontos.some(p => !p || ![p.x, p.y, p.z].every(Number.isFinite))) return null
  const pulso = pontos[0]
  const escala = Math.hypot(pontos[9].x - pulso.x, pontos[9].y - pulso.y, pontos[9].z - pulso.z)
  if (!Number.isFinite(escala) || escala < 1e-8) return null
  const vetor = pontos.flatMap(p => [(p.x - pulso.x) / escala, (p.y - pulso.y) / escala, (p.z - pulso.z) / escala])
  return vetor.every(Number.isFinite) ? vetor : null
}

const OUTRA_MAO = Object.freeze({ Right: 'Left', Left: 'Right' })

/**
 * Espelha um vetor de normalizarMao(): inverte o x de cada um dos 21 pontos.
 * Uma mão esquerda espelhada fica com o formato de uma direita (e vice-versa),
 * por isso a mesma base de exemplos serve às duas mãos. Não altera a entrada.
 * Como a normalização só subtrai o pulso e divide por uma distância, espelhar
 * antes ou depois de normalizar dá o mesmo resultado.
 */
export function espelharVetor(vetor) {
  // 0 - valor (e não -valor) para o pulso continuar 0, e não -0.
  return vetor.map((valor, i) => (i % 3 === 0 ? 0 - valor : valor))
}

/**
 * Qual mão do resultado usar: a configurada; se ela não aparecer, a outra,
 * que deve ser espelhada para ficar com o formato da configurada.
 * Com as duas no quadro, vale a configurada. A ordem das mãos do detector
 * pode mudar; a seleção usa handedness.
 * Retorna { indice, espelhada } ou null quando nenhuma das duas aparece.
 */
export function escolherMao(resultado, mao = 'Right') {
  const indiceDe = rotulo => resultado?.handedness?.findIndex(categorias => categorias[0]?.categoryName === rotulo) ?? -1
  const indice = indiceDe(mao)
  if (indice >= 0) return { indice, espelhada: false }
  const outra = OUTRA_MAO[mao]
  const indiceOutra = outra ? indiceDe(outra) : -1
  return indiceOutra >= 0 ? { indice: indiceOutra, espelhada: true } : null
}

/**
 * Vetor da mão configurada (Right por padrão); nunca concatena as duas.
 * Se ela não estiver presente, usa a outra mão espelhada, para a mesma base
 * reconhecer as duas mãos. Sem nenhuma das duas, retorna null.
 * O espelhamento visual por CSS não altera os pontos usados aqui.
 */
export function vetorDaMao(resultado, mao = 'Right') {
  const escolhida = escolherMao(resultado, mao)
  if (!escolhida) return null
  const vetor = normalizarMao(resultado.worldLandmarks?.[escolhida.indice])
  return vetor && escolhida.espelhada ? espelharVetor(vetor) : vetor
}
