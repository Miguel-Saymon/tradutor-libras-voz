/*
 * Corpo sintético (duas mãos + pose), usado SÓ pelos testes.
 *
 * Gera, quadro a quadro, o que o MediaPipe entregaria (resultado das mãos e da
 * pose) para 10 sinais imaginários com as mesmas diferenças grosseiras dos
 * sinais reais: lugar do corpo (boca, testa, peito, lado da cabeça), formato,
 * movimento e segunda mão. Não é uma descrição linguística dos sinais.
 *
 * Coordenadas do corpo: origem no meio dos ombros, unidade = largura dos
 * ombros, x positivo = lado esquerdo de quem sinaliza (direita da imagem),
 * y negativo = para cima. A mão principal (rótulo "Right") fica do lado direito.
 */

import { compactarQuadros } from './base-corpo.js'
import { FORMATO_CORPO, lerCorpo } from './corpo.js'
import { espelharResultado, FORMATOS, geradorAleatorio, maoSintetica } from './maos-sinteticas.js'

const CORPO = { cx: 0.5, cy: 0.8, largura: 0.3 }
const MAO_EM_OMBROS = 0.28 // pulso → base do dedo médio, em larguras de ombro
const POSE = { 0: [0, -1.05], 2: [0.09, -1.15], 5: [-0.09, -1.15], 9: [0.05, -0.92], 10: [-0.05, -0.92],
  11: [0.5, 0], 12: [-0.5, 0], 13: [0.62, 0.6], 14: [-0.62, 0.6], 15: [0.5, 1.1], 16: [-0.5, 1.1] }
const PARES_POSE = [[1, 4], [2, 5], [3, 6], [7, 8], [9, 10], [11, 12], [13, 14], [15, 16], [17, 18], [19, 20], [21, 22], [23, 24], [25, 26], [27, 28], [29, 30], [31, 32]]
const BOCA = [-0.06, -0.92]

const entre = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t))
const misturar = (a, b, t) => a.map((v, i) => entre(v, b[i], t))
const onda = (hz, t) => Math.sin(2 * Math.PI * hz * t)

/** Sinal em duas partes (BOM/BOA na boca + segunda parte), com transição contínua entre elas. */
function composto(segunda) {
  return (t, p) => {
    const parte = segunda(Math.max(0, (p - 0.45) / 0.55))
    if (p < 0.3) return { curvas: FORMATOS.o, pos: BOCA }
    if (p < 0.45) {
      const k = (p - 0.3) / 0.15 // a mão sai da boca e vai até o começo da segunda parte
      return { curvas: misturar(FORMATOS.o, parte.curvas, k), pos: [entre(BOCA[0], parte.pos[0], k), entre(BOCA[1], parte.pos[1], k)] }
    }
    return parte
  }
}

export const SINAIS_CORPO = Object.freeze({
  oi: { duracao: 1000, d: (t, p) => ({ curvas: misturar(FORMATOS.o, FORMATOS.i, (p - 0.3) / 0.4), pos: [-0.12, -0.85] }) },
  tchau: { duracao: 1200, d: t => ({ curvas: FORMATOS.aberta, pos: [-0.75 + 0.15 * onda(2.5, t), -1.1] }) },
  sim: { duracao: 1000, d: t => ({ curvas: FORMATOS.punho, pos: [-0.5, -0.35 + 0.12 * onda(2, t)] }) },
  nao: { duracao: 1000, d: t => ({ curvas: FORMATOS.indicador, pos: [-0.45 + 0.12 * onda(3, t), -0.45] }) },
  'tudo-bem': { duracao: 1100, d: (t, p) => ({ curvas: misturar(FORMATOS.aberta, FORMATOS.punho, (p - 0.3) / 0.4), pos: [-0.2, -0.55 + 0.1 * p] }) },
  'bom-dia': {
    duracao: 1800,
    d: composto(q => ({ curvas: FORMATOS.indicador, pos: [entre(-0.15, -0.75, q), -0.6 - 0.3 * Math.sin(Math.PI * q)] })),
  },
  'boa-tarde': {
    duracao: 1800,
    d: composto(q => ({ curvas: FORMATOS.aberta, pos: [-0.7, entre(-1.2, -0.5, q)] })),
  },
  'boa-noite': {
    duracao: 1800,
    d: composto(q => ({ curvas: FORMATOS.aberta, pos: [-0.25, entre(-0.65, -0.05, q)] })),
    s: (t, p) => (p < 0.35 ? null : { curvas: FORMATOS.aberta, pos: [0.15, -0.15] }),
  },
  obrigado: {
    duracao: 1300,
    d: (t, p) => ({ curvas: FORMATOS.aberta, pos: [entre(-0.05, -0.45, p), entre(-1.3, -0.8, p)] }),
    s: () => ({ curvas: FORMATOS.aberta, pos: [0.25, -0.3] }),
  },
  'por-favor': {
    duracao: 1300,
    d: t => ({ curvas: FORMATOS.aberta, pos: [-0.12 + 0.08 * Math.cos(2 * Math.PI * 2 * t), -0.35 + 0.08 * onda(2, t)] }),
    s: () => ({ curvas: FORMATOS.aberta, pos: [0.15, -0.35] }),
  },
})
export const SINAIS_SINTETICOS = Object.freeze(Object.keys(SINAIS_CORPO))

/** O mesmo quadro feito por uma pessoa canhota: mãos e pose espelhadas, rótulos e lados trocados. */
export function espelharCorpoResultado({ maos, pose }) {
  const landmarks = (pose.landmarks ?? []).map(lista => {
    const espelhada = lista.map(p => ({ ...p, x: 1 - p.x }))
    for (const [a, b] of PARES_POSE) [espelhada[a], espelhada[b]] = [espelhada[b], espelhada[a]]
    return espelhada
  })
  return { maos: espelharResultado(maos), pose: { landmarks } }
}

/**
 * Resultados quadro a quadro ({ maos, pose }) de um sinal: as mãos sobem, fazem o sinal e descem.
 * escala < 1 = pessoa mais longe da câmera; deslocamento move a pessoa na imagem.
 * trocaRotulo = fração dos quadros em que o MediaPipe troca os rótulos das mãos.
 */
export function gerarCorpo(sinal, {
  semente = 1, velocidade = 1, amplitude = 1, deslocamento = [0, 0], escala = 1,
  canhoto = false, trocaRotulo = 0, semPose = false, fps = 30, subida = 250,
} = {}) {
  const definicao = SINAIS_CORPO[sinal]
  if (!definicao) throw new Error(`Sinal sintético desconhecido: ${sinal}`)
  const aleatorio = geradorAleatorio(semente)
  const duracao = definicao.duracao / velocidade
  const largura = CORPO.largura * escala
  const imagem = ([bx, by]) => [CORPO.cx + deslocamento[0] + bx * largura, CORPO.cy + deslocamento[1] + by * largura]
  const tremor = () => (aleatorio() - 0.5) * 0.004
  const inicial = { d: definicao.d(0, 0).pos, s: definicao.s?.(0, 0)?.pos }
  const resultados = []
  for (let ms = 0; ms <= subida * 2 + duracao; ms += 1000 / fps) {
    const noSinal = ms >= subida && ms <= subida + duracao
    const p = ms < subida ? 0 : noSinal ? (ms - subida) / duracao : 1
    const t = noSinal ? (ms - subida) * velocidade / 1000 : p * definicao.duracao / 1000
    const lugar = ms < subida ? ms / subida : noSinal ? 1 : 1 - (ms - subida - duracao) / subida
    const posicao = (pos, base) => {
      const ampliada = base ? [base[0] + (pos[0] - base[0]) * amplitude, base[1] + (pos[1] - base[1]) * amplitude] : pos
      return [ampliada[0], entre(0.5, ampliada[1], lugar)] // 0,5 abaixo dos ombros = entrando na imagem
    }
    const maos = [{ ...definicao.d(t, p), rotulo: 'Right', base: inicial.d }]
    const segunda = definicao.s?.(t, p)
    if (segunda) maos.push({ ...segunda, rotulo: 'Left', base: inicial.s, esquerda: true })

    const resultadoMaos = { landmarks: [], worldLandmarks: [], handedness: [] }
    for (const mao of maos) {
      const mundo = maoSintetica(mao.curvas, aleatorio).map(p => (mao.esquerda ? { ...p, x: -p.x } : p))
      const [x0, y0] = imagem(posicao(mao.pos, mao.base)).map(v => v + tremor())
      const fator = MAO_EM_OMBROS * largura / 0.09
      resultadoMaos.landmarks.push(mundo.map(p => ({ x: x0 + p.x * fator, y: y0 + p.y * fator, z: p.z })))
      resultadoMaos.worldLandmarks.push(mundo)
      resultadoMaos.handedness.push([{ categoryName: mao.rotulo, score: 0.95 }])
    }
    const pontos = Array.from({ length: 33 }, (_, i) => {
      if (!POSE[i]) return { x: 0, y: 0, z: 0, visibility: 0 }
      const [x, y] = imagem(POSE[i])
      return { x: x + tremor(), y: y + tremor(), z: 0, visibility: 0.99 }
    })
    let resultado = { maos: resultadoMaos, pose: { landmarks: semPose ? [] : [pontos] } }
    if (canhoto) resultado = espelharCorpoResultado(resultado)
    if (trocaRotulo && aleatorio() < trocaRotulo) {
      const troca = { Right: 'Left', Left: 'Right' }
      resultado.maos.handedness = resultado.maos.handedness.map(c => [{ ...c[0], categoryName: troca[c[0].categoryName] }])
    }
    resultados.push(resultado)
  }
  return resultados
}

/**
 * Uma sessão de câmera: lista de { sinal, opcoes } ou { pausa: ms } (sem mãos, ombros na imagem).
 * Devolve [{ resultado: { maos, pose }, agora }], como o rastreador de mãos e corpo entrega.
 */
export function sessaoCorpo(itens, fps = 30) {
  const passo = 1000 / fps
  const semMaos = { maos: { landmarks: [], worldLandmarks: [], handedness: [] }, pose: { landmarks: [] } }
  const quadros = []
  let agora = 0
  for (const item of itens) {
    const resultados = item.pausa !== undefined
      ? Array.from({ length: Math.round(item.pausa / passo) }, () => semMaos)
      : gerarCorpo(item.sinal, { fps, ...item.opcoes })
    for (const resultado of resultados) {
      quadros.push({ resultado, agora })
      agora += passo
    }
  }
  return quadros
}

/** Um exemplo no formato da base (quadros de corpo.js). */
export function exemploCorpo(sinal, opcoes = {}) {
  return { sinal, proporcao: 1, quadros: gerarCorpo(sinal, opcoes).map(r => lerCorpo(r.maos, r.pose)).filter(Boolean) }
}

/**
 * Base sintética com `porSinal` exemplos variados de cada sinal.
 * compactar: no máximo 64 quadros por exemplo, como a base de verdade (para validarBaseCorpo).
 * proporcao: a proporção registrada nos exemplos (a mesma que a tela vai passar).
 */
export function baseCorpoSintetica({ sinais = SINAIS_SINTETICOS, porSinal = 4, compactar = false, proporcao = 1 } = {}) {
  return {
    versao: 2, formato: FORMATO_CORPO, mao: 'Right',
    exemplos: sinais.flatMap((sinal, s) => Array.from({ length: porSinal }, (_, i) => {
      const exemplo = exemploCorpo(sinal, {
        semente: 100 * s + i + 1, velocidade: 0.85 + 0.1 * i, amplitude: 0.9 + 0.07 * i,
        deslocamento: [0.03 * (i - 1.5), 0.02 * (1.5 - i)], escala: 0.9 + 0.07 * i,
      })
      return { ...exemplo, proporcao, quadros: compactar ? compactarQuadros(exemplo.quadros) : exemplo.quadros }
    })),
  }
}
