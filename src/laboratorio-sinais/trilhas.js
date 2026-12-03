import { espelharVetor } from '../libras-para-voz/normalizacao.js'
import { mediaMovel, reamostrar } from './classificador.js'
import { INICIO_POSE, maosDoQuadro, poseDoQuadro, quadroCorpoValido } from './corpo.js'

/*
 * Do trecho cru (quadros de corpo.js) à sequência que o DTW compara.
 *
 * 1. acompanharMaos: segue cada mão de quadro em quadro pela posição do pulso.
 *    Se o MediaPipe trocar os rótulos ("Right"/"Left") por alguns quadros, a
 *    mão continua sendo a mesma. Com uma mão só, o rótulo só ajuda a decidir
 *    de quem é uma mão que aparece longe da outra.
 * 2. decidirMaoPrincipal: a mão principal é a que aparece mais; se as duas
 *    aparecem parecido, a mais alta (a de apoio fica embaixo, como no
 *    Obrigado e no Boa noite); na mesma altura, a que mais se mexe;
 *    empatando, a do rótulo configurado. Se a principal for a outra mão
 *    (pessoa canhota), o trecho inteiro é espelhado: formatos, posições e
 *    lados da pose.
 * 3. caracteristicasDoCorpo: mede tudo em relação ao corpo. Origem no meio
 *    dos ombros e unidade = largura dos ombros, então "perto da testa" ou "no
 *    peito" vale em qualquer distância da câmera. Sem pose no trecho, usa a
 *    posição média da mão principal e 4 tamanhos de mão como unidade.
 *
 * Cada quadro vira 131 números (com pesos):
 *   [0..62]    formato da mão principal
 *   [63, 64]   pulso da mão principal em relação aos ombros
 *   [65]       segunda mão presente (0/1)
 *   [66..128]  formato da segunda mão (zeros se ausente)
 *   [129, 130] posição da segunda mão em relação à principal (zeros se ausente)
 * e o trecho é reamostrado para `pontos` quadros.
 *
 * energia: quanto o pulso principal balançou (média quadrática do movimento
 * rápido, em larguras de ombro, só na metade do meio), usada na regra de mão
 * parada de classificador.js.
 *
 * Uso com o classificador:
 *   prepararModelos(base.exemplos, {}, { preparar: criarPreparoCorpo({ mao }) })
 *   classificarExemplo({ quadros, proporcao }, preparado, { limiar })
 */

// pesoSegunda 3: na coleta real de 02/12/2026 (233 exemplos), dar mais peso à
// presença da segunda mão separou melhor os sinais de duas mãos.
export const PADROES_CORPO = Object.freeze({
  pontos: 32,
  pesoFormato: 1,
  pesoPosicao: 1.5,
  pesoSegunda: 3,
  pesoFormatoSegunda: 0.5,
  janelaMovimento: 7,
  visibilidadeMinima: 0.5,
})
export const DIMENSOES_CORPO = 131
// Uma mão sozinha que aparece mais longe que isso (imagem, 0 a 1) da outra, com outro rótulo, é a outra mão.
const SALTO_MAXIMO = 0.12

const distancia = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const media = valores => valores.reduce((s, v) => s + v, 0) / valores.length
const mediana = valores => { const o = [...valores].sort((a, b) => a - b); return o[Math.floor(o.length / 2)] }

function rotuloMaioria(trilha, mao) {
  let iguais = 0, outros = 0
  for (const m of trilha) if (m) { if (m.rotulo === mao) iguais += 1; else outros += 1 }
  return outros > iguais ? (mao === 'Right' ? 'Left' : 'Right') : mao
}

export function acompanharMaos(quadros, proporcao = 1) {
  const trilhas = [[], []]
  const ultimo = [null, null]
  const contagem = [new Map(), new Map()]
  const maioria = t => [...contagem[t].entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
  for (const quadro of quadros) {
    const maos = maosDoQuadro(quadro).map(m => ({ ...m, ponto: [m.pulso[0] * proporcao, m.pulso[1]] }))
    let par = [null, null]
    if (maos.length === 2) {
      if (!ultimo[0] && !ultimo[1]) {
        par = maos[0].rotulo === 'Left' ? [maos[1], maos[0]] : [maos[0], maos[1]]
      } else {
        const custo = (a, b) => (ultimo[0] ? distancia(ultimo[0], a.ponto) : 0) + (ultimo[1] ? distancia(ultimo[1], b.ponto) : 0)
        par = custo(maos[0], maos[1]) <= custo(maos[1], maos[0]) ? [maos[0], maos[1]] : [maos[1], maos[0]]
      }
    } else if (maos.length === 1) {
      const [mao] = maos
      if (ultimo[0] && ultimo[1]) {
        par = distancia(ultimo[0], mao.ponto) <= distancia(ultimo[1], mao.ponto) ? [mao, null] : [null, mao]
      } else if (ultimo[0] || ultimo[1]) {
        const conhecida = ultimo[0] ? 0 : 1
        const outraMao = mao.rotulo !== maioria(conhecida) && distancia(ultimo[conhecida], mao.ponto) > SALTO_MAXIMO
        par[outraMao ? 1 - conhecida : conhecida] = mao
      } else {
        par = mao.rotulo === 'Left' ? [null, mao] : [mao, null]
      }
    }
    par.forEach((mao, t) => {
      trilhas[t].push(mao)
      if (mao) {
        ultimo[t] = mao.ponto
        contagem[t].set(mao.rotulo, (contagem[t].get(mao.rotulo) ?? 0) + 1)
      }
    })
  }
  // Nenhum quadro com duas mãos ao mesmo tempo: é uma mão só, mesmo que o rótulo
  // tenha trocado ou ela tenha andado rápido. Tudo vai para a mesma trilha.
  if (!trilhas[0].some((m, i) => m && trilhas[1][i])) {
    return [trilhas[0].map((m, i) => m ?? trilhas[1][i]), trilhas[0].map(() => null)]
  }
  return trilhas
}

/**
 * Quanto a mão anda no meio do trecho (sem o subir e descer das pontas): desvio
 * padrão da posição do pulso, em tamanhos de mão. Pega tanto o deslocamento
 * (descer da testa ao peito) quanto o balanço (círculo, aceno).
 */
function balanco(trilha, proporcao, pontos = PADROES_CORPO.pontos) {
  const presentes = trilha.filter(Boolean)
  if (presentes.length < 2) return 0
  const escala = media(presentes.map(m => Math.hypot((m.base[0] - m.pulso[0]) * proporcao, m.base[1] - m.pulso[1]))) || 1
  const meio = reamostrar(preencher(trilha).map(m => m.ponto), pontos).slice(Math.floor(pontos / 4), Math.ceil(pontos * 3 / 4))
  const mx = media(meio.map(p => p[0])), my = media(meio.map(p => p[1]))
  return Math.sqrt(media(meio.map(p => (p[0] - mx) ** 2 + (p[1] - my) ** 2))) / escala
}

/** Altura média do pulso na imagem (y menor = mais alto) e o tamanho médio da mão, na mesma unidade. */
function altura(trilha, proporcao) {
  const presentes = trilha.filter(Boolean)
  if (!presentes.length) return { y: Infinity, escala: 0 }
  return {
    y: media(presentes.map(m => m.pulso[1])),
    escala: media(presentes.map(m => Math.hypot((m.base[0] - m.pulso[0]) * proporcao, m.base[1] - m.pulso[1]))),
  }
}

export function decidirMaoPrincipal(trilhas, proporcao = 1, mao = 'Right') {
  const presenca = trilhas.map(t => t.filter(Boolean).length)
  let principal
  const alturas = trilhas.map(t => altura(t, proporcao))
  if (Math.min(...presenca) < 0.6 * Math.max(...presenca)) {
    principal = presenca[0] >= presenca[1] ? 0 : 1
  } else if (Math.abs(alturas[0].y - alturas[1].y) > (alturas[0].escala + alturas[1].escala) / 2) {
    // Mais de um tamanho de mão de diferença: a mais alta faz o sinal, a outra é apoio.
    // Na coleta real, a que mais se mexia era a de apoio em vários Obrigados.
    principal = alturas[0].y < alturas[1].y ? 0 : 1
  } else {
    const mov = trilhas.map(t => balanco(t, proporcao))
    const maior = Math.max(...mov)
    // Abaixo de 0,1 tamanho de mão, as duas estão paradas (tremor): decide o rótulo.
    if (maior > 0.1 && Math.abs(mov[0] - mov[1]) > 0.25 * maior) principal = mov[0] > mov[1] ? 0 : 1
    else principal = rotuloMaioria(trilhas[1], mao) === mao && rotuloMaioria(trilhas[0], mao) !== mao ? 1 : 0
  }
  return { principal, espelhada: rotuloMaioria(trilhas[principal], mao) !== mao }
}

/** Preenche quadros sem a mão principal com o vizinho mais próximo que a tem. */
function preencher(trilha) {
  const cheia = [...trilha]
  let ultima = null
  for (let i = 0; i < cheia.length; i++) { if (cheia[i]) ultima = cheia[i]; else cheia[i] = ultima }
  let proxima = null
  for (let i = cheia.length - 1; i >= 0; i--) { if (trilha[i]) proxima = trilha[i]; else if (!cheia[i]) cheia[i] = proxima }
  return cheia
}

function referenciaDoCorpo(quadros, proporcao, xs, principal, visibilidadeMinima) {
  const referencias = quadros.map(poseDoQuadro).map(pose => {
    const esquerdo = pose?.['ombro-esquerdo'], direito = pose?.['ombro-direito']
    if (!esquerdo || !direito || Math.min(esquerdo.v, direito.v) < visibilidadeMinima) return null
    const [ax, bx] = [xs(esquerdo.x) * proporcao, xs(direito.x) * proporcao]
    const largura = Math.hypot(ax - bx, esquerdo.y - direito.y)
    return largura > 1e-3 ? { ox: (ax + bx) / 2, oy: (esquerdo.y + direito.y) / 2, u: largura } : null
  }).filter(Boolean)
  if (referencias.length) {
    return { ox: mediana(referencias.map(r => r.ox)), oy: mediana(referencias.map(r => r.oy)), u: mediana(referencias.map(r => r.u)), comPose: referencias.length / quadros.length }
  }
  const presentes = principal.filter(Boolean)
  const escala = media(presentes.map(m => Math.hypot((m.base[0] - m.pulso[0]) * proporcao, m.base[1] - m.pulso[1])))
  return {
    ox: media(presentes.map(m => xs(m.pulso[0]) * proporcao)), oy: media(presentes.map(m => m.pulso[1])),
    u: Math.max(4 * escala, 1e-3), comPose: 0,
  }
}

export function caracteristicasDoCorpo(exemplo, opcoes = {}) {
  const { mao, ignorarPose, ...pesos } = { mao: 'Right', ignorarPose: false, ...opcoes }
  const config = validarOpcoes(pesos)
  if (!['Right', 'Left'].includes(mao)) throw new TypeError('mao deve ser Right ou Left.')
  const { quadros, proporcao } = exemplo ?? {}
  if (!Number.isFinite(proporcao) || proporcao <= 0) throw new Error('O exemplo precisa da proporção do vídeo.')
  if (!Array.isArray(quadros) || quadros.length < 2 || !quadros.every(quadroCorpoValido)) {
    throw new Error('Trecho inválido: são necessários 2 ou mais quadros com pelo menos uma mão.')
  }
  const trilhas = acompanharMaos(quadros, proporcao)
  const { principal, espelhada } = decidirMaoPrincipal(trilhas, proporcao, mao)
  const xs = x => (espelhada ? 1 - x : x)
  const forma = f => (espelhada ? espelharVetor(f) : f)
  const principais = preencher(trilhas[principal])
  const segundas = trilhas[1 - principal]
  // ignorarPose: mede como se não houvesse pose (para comparar com trechos sem os ombros).
  const visiveis = ignorarPose ? quadros.map(q => { const c = [...q]; c[INICIO_POSE] = 0; return c }) : quadros
  const { ox, oy, u, comPose } = referenciaDoCorpo(visiveis, proporcao, xs, trilhas[principal], config.visibilidadeMinima)

  const posicoes = principais.map(m => [(xs(m.pulso[0]) * proporcao - ox) / u, (m.pulso[1] - oy) / u])
  const vetores = principais.map((m, i) => {
    const v = new Array(DIMENSOES_CORPO).fill(0)
    forma(m.forma).forEach((valor, d) => { v[d] = valor * config.pesoFormato })
    v[63] = posicoes[i][0] * config.pesoPosicao
    v[64] = posicoes[i][1] * config.pesoPosicao
    const s = segundas[i]
    if (s) {
      v[65] = config.pesoSegunda
      forma(s.forma).forEach((valor, d) => { v[66 + d] = valor * config.pesoFormatoSegunda })
      v[129] = (xs(s.pulso[0]) - xs(m.pulso[0])) * proporcao / u * config.pesoPosicao
      v[130] = (s.pulso[1] - m.pulso[1]) / u * config.pesoPosicao
    }
    return v
  })

  const sequencia = reamostrar(vetores, config.pontos).map(v => Float64Array.from(v))
  const amostrasPosicao = reamostrar(posicoes, config.pontos)
  const px = amostrasPosicao.map(p => p[0]), py = amostrasPosicao.map(p => p[1])
  const mx = mediaMovel(px, config.janelaMovimento), my = mediaMovel(py, config.janelaMovimento)
  const inicio = Math.floor(config.pontos / 4), fim = Math.max(inicio + 1, Math.ceil(config.pontos * 3 / 4))
  let soma = 0
  for (let i = inicio; i < fim; i++) soma += (px[i] - mx[i]) ** 2 + (py[i] - my[i]) ** 2
  return {
    sequencia,
    energia: Math.sqrt(soma / (fim - inicio)),
    espelhada,
    duasMaos: segundas.filter(Boolean).length / quadros.length,
    comPose,
  }
}

/** Função `preparar` para prepararModelos(): fixa a mão configurada e os pesos. */
export function criarPreparoCorpo(opcoes = {}) {
  const { mao = 'Right', ignorarPose = false, ...pesos } = opcoes
  validarOpcoes(pesos) // erro já na criação, não no primeiro exemplo
  if (!['Right', 'Left'].includes(mao)) throw new TypeError('mao deve ser Right ou Left.')
  return exemplo => caracteristicasDoCorpo(exemplo, opcoes)
}

function validarOpcoes(opcoes) {
  for (const nome of Object.keys(opcoes)) {
    if (!Object.hasOwn(PADROES_CORPO, nome)) throw new TypeError(`Opção desconhecida: ${nome}.`)
  }
  const valores = { ...PADROES_CORPO, ...opcoes }
  if (!Number.isInteger(valores.pontos) || valores.pontos < 2) throw new RangeError('pontos deve ser um inteiro maior ou igual a 2.')
  if (!Number.isInteger(valores.janelaMovimento) || valores.janelaMovimento < 1) throw new RangeError('janelaMovimento deve ser um inteiro positivo.')
  for (const nome of ['pesoFormato', 'pesoPosicao', 'pesoSegunda', 'pesoFormatoSegunda', 'visibilidadeMinima']) {
    if (!Number.isFinite(valores[nome]) || valores[nome] < 0) throw new RangeError(`${nome} deve ser um número maior ou igual a 0.`)
  }
  return valores
}
