import { DIMENSOES } from './normalizacao.js'

export function vetorValido(vetor) {
  return Array.isArray(vetor) && vetor.length === DIMENSOES && vetor.every(Number.isFinite)
}

/** KNN com distância euclidiana e votação simples, sem treinamento assíncrono.
 * Confiança = votos do vencedor / k efetivo; não é probabilidade de acerto.
 * Empates: menor soma das distâncias e, por último, ID em ordem alfabética.
 * A tela passa limites de distância e voto; sem opções mantém o KNN básico.
 * "desconhecido" é rejeição, nunca uma palavra para a frase.
 */
export function classificar(vetor, exemplos, k = 3, { distanciaMaxima = Infinity, proporcaoMinimaVotos = 0 } = {}) {
  if (!Number.isInteger(k) || k < 1) throw new Error('k deve ser um inteiro positivo.')
  if (!(distanciaMaxima >= 0) || (distanciaMaxima !== Infinity && !Number.isFinite(distanciaMaxima))) throw new Error('Distância máxima inválida.')
  if (!Number.isFinite(proporcaoMinimaVotos) || proporcaoMinimaVotos < 0 || proporcaoMinimaVotos > 1) throw new Error('Proporção mínima de votos inválida.')
  if (!vetorValido(vetor)) throw new Error('Vetor inválido: são necessários 63 números finitos.')
  if (!Array.isArray(exemplos) || exemplos.some(e => !e || typeof e.gesto !== 'string' || !e.gesto || !vetorValido(e.vetor))) {
    throw new Error('Base de exemplos inválida.')
  }
  if (!exemplos.length) return null
  const vizinhos = exemplos.map(e => ({
    gesto: e.gesto,
    distancia: Math.hypot(...vetor.map((valor, i) => valor - e.vetor[i])),
  })).sort((a, b) => a.distancia - b.distancia || compararId(a.gesto, b.gesto)).slice(0, k)
  const votos = new Map()
  for (const vizinho of vizinhos) {
    const voto = votos.get(vizinho.gesto) || { gesto: vizinho.gesto, votos: 0, distancia: 0 }
    voto.votos += 1
    voto.distancia += vizinho.distancia
    votos.set(vizinho.gesto, voto)
  }
  const vencedor = [...votos.values()].sort((a, b) => b.votos - a.votos || a.distancia - b.distancia || compararId(a.gesto, b.gesto))[0]
  const confianca = vencedor.votos / vizinhos.length
  const distancia = vizinhos[0].distancia
  const motivo = distancia > distanciaMaxima ? 'distancia' : confianca < proporcaoMinimaVotos ? 'votos' : null
  return { gesto: motivo ? 'desconhecido' : vencedor.gesto, confianca, kEfetivo: vizinhos.length,
    distancia, motivo, candidato: vencedor.gesto }
}

function compararId(a, b) { return a < b ? -1 : a > b ? 1 : 0 }

/**
 * Sugestão inicial, não validação: P95 da distância ao vizinho distinto mais
 * próximo da MESMA classe × 1,5. Usa o maior valor entre classes.
 * Remove duplicatas exatas e amostra até 200 vetores por classe, distribuídos
 * na ordem da base, para limitar o custo. Não roda a cada quadro.
 * Uma classe com menos de dois vetores distintos impede a sugestão automática.
 */
export function sugerirLimiar(exemplos, ids = [...new Set(exemplos.map(e => e.gesto))]) {
  const grupos = new Map(ids.map(id => [id, new Map()]))
  for (const e of exemplos) {
    if (!vetorValido(e.vetor)) throw new Error('Exemplo inválido para calcular limiar.')
    grupos.get(e.gesto)?.set(e.vetor.join(','), e.vetor)
  }
  const classes = [...grupos].map(([gesto, distintos]) => {
    const todos = [...distintos.values()]
    const n = Math.min(200, todos.length)
    const amostra = Array.from({ length: n }, (_, i) => todos[Math.floor(i * todos.length / n)])
    if (n < 2) return { gesto, distintos: todos.length, amostrados: n, p95: null }
    const distancias = amostra.map((v, i) => {
      let menor = Infinity
      for (let j = 0; j < n; j++) {
        if (i === j) continue
        let soma = 0
        for (let d = 0; d < v.length; d++) soma += (v[d] - amostra[j][d]) ** 2
        menor = Math.min(menor, Math.sqrt(soma))
      }
      return menor
    }).sort((a, b) => a - b)
    return { gesto, distintos: todos.length, amostrados: n, p95: distancias[Math.ceil(n * .95) - 1] }
  })
  const distanciaMaxima = classes.length && classes.every(c => c.p95 !== null)
    ? Math.ceil(Math.max(...classes.map(c => c.p95)) * 1.5 * 10000) / 10000 : null
  return { distanciaMaxima, classes }
}
