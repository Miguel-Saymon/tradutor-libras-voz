import { describe, expect, it } from 'vitest'
import { calibrarLimiar, classificarTrecho, prepararModelos } from './classificador.js'
import { criarLeitorDeTrechos } from './leitor.js'
import { baseSintetica, espelharResultado, gerarSinal, geradorAleatorio, SEM_MAO } from './maos-sinteticas.js'
import { espelharQuadro, lerMao, quadroDaMao, X } from './quadro.js'
import { PADROES_TRECHO } from './trecho.js'

const QUADRO = 33

/** O MediaPipe errando o rótulo: mesma geometria, rótulo da outra mão. */
const comRotulo = (resultado, rotulo) => ({ ...resultado, handedness: [[{ categoryName: rotulo, score: 0.6 }]] })

/** Um sinal feito com a mão pedida, com `fracao` dos quadros com o rótulo trocado. */
function sinalComTroca(sinal, { semente = 1, esquerda = false, fracao = 0, proporcao = 1 } = {}) {
  const aleatorio = geradorAleatorio(semente * 7)
  const certo = esquerda ? 'Left' : 'Right', errado = esquerda ? 'Right' : 'Left'
  const resultados = gerarSinal(sinal, { semente }).map(r => (esquerda ? espelharResultado(r) : r))
  const trocados = resultados.map(r => (aleatorio() < fracao ? comRotulo(r, errado) : comRotulo(r, certo)))
  return { resultados: trocados, semTroca: resultados.map(r => comRotulo(r, certo)), proporcao }
}

/** Passa uma sessão (sem mão, sinal, sem mão) pelo leitor e devolve os trechos. */
function ler(leitor, resultados, proporcao = 1) {
  const trechos = []
  const sessao = [...Array(10).fill(SEM_MAO), ...resultados, ...Array(12).fill(SEM_MAO)]
  sessao.forEach((r, i) => { const t = leitor.atualizar(r, proporcao, i * QUADRO); if (t) trechos.push(t) })
  return trechos
}

describe('espelhar um quadro já lido', () => {
  it('é igual a ler a imagem espelhada, e espelhar duas vezes volta ao original', () => {
    const resultado = gerarSinal('nao', { semente: 3 })[20]
    for (const proporcao of [1, 16 / 9]) {
      const direto = quadroDaMao(resultado, 'Right', proporcao)
      // A imagem espelhada lida como está (configurada 'Left': não espelha de volta).
      const lidoEspelhado = quadroDaMao(espelharResultado(resultado), 'Left', proporcao)
      espelharQuadro(direto, proporcao).forEach((v, i) => expect(v).toBeCloseTo(lidoEspelhado[i], 12))
      espelharQuadro(espelharQuadro(direto, proporcao), proporcao).forEach((v, i) => expect(v).toBeCloseTo(direto[i], 12))
    }
    expect(lerMao(espelharResultado(resultado))).toMatchObject({ espelhada: true })
    expect(lerMao(resultado)).toMatchObject({ espelhada: false })
  })
})

describe('leitor de trechos', () => {
  it('sem troca de rótulo, entrega o mesmo trecho que quadroDaMao', () => {
    const { semTroca } = sinalComTroca('tchau', { semente: 4, esquerda: true })
    const [trecho] = ler(criarLeitorDeTrechos(), semTroca)
    expect(trecho).toMatchObject({ espelhada: true, corrigidos: 0 })
    expect(trecho.quadros).toEqual(semTroca.map(r => quadroDaMao(r)))
  })

  it('a mão esquerda com rótulos trocados volta toda para o mesmo lado', () => {
    const { resultados, semTroca } = sinalComTroca('oi', { semente: 5, esquerda: true, fracao: 0.25, proporcao: 4 / 3 })
    const trocados = resultados.filter(r => r.handedness[0][0].categoryName === 'Right').length
    expect(trocados).toBeGreaterThan(0)
    const [trecho] = ler(criarLeitorDeTrechos(), resultados, 4 / 3)
    expect(trecho).toMatchObject({ espelhada: true, corrigidos: trocados })
    const esperado = semTroca.map(r => quadroDaMao(r, 'Right', 4 / 3))
    trecho.quadros.forEach((q, i) => q.forEach((v, d) => expect(v).toBeCloseTo(esperado[i][d], 9)))
  })

  it('a mão direita com rótulos trocados também é corrigida', () => {
    const { resultados, semTroca } = sinalComTroca('sim', { semente: 6, fracao: 0.25 })
    const [trecho] = ler(criarLeitorDeTrechos(), resultados)
    expect(trecho.espelhada).toBe(false)
    expect(trecho.corrigidos).toBeGreaterThan(0)
    const esperado = semTroca.map(r => quadroDaMao(r))
    trecho.quadros.forEach((q, i) => expect(q[X]).toBeCloseTo(esperado[i][X], 9))
  })

  it('empate fica com a mão configurada', () => {
    const [direita, esquerda] = [gerarSinal('oi', { semente: 7 })[15], espelharResultado(gerarSinal('oi', { semente: 7 })[15])]
    const metade = Array.from({ length: 30 }, (_, i) => (i % 2 ? direita : esquerda))
    const [trecho] = ler(criarLeitorDeTrechos(), metade)
    expect(trecho).toMatchObject({ espelhada: false, corrigidos: 15 })
  })

  it('cada trecho decide o seu lado', () => {
    const leitor = criarLeitorDeTrechos()
    const esquerda = sinalComTroca('nao', { semente: 8, esquerda: true }).semTroca
    const direita = sinalComTroca('nao', { semente: 9 }).semTroca
    const trechos = ler(leitor, [...esquerda, ...Array(12).fill(SEM_MAO), ...direita])
    expect(trechos.map(t => [t.espelhada, t.corrigidos])).toEqual([[true, 0], [false, 0]])
  })

  it('um trecho descartado não deixa lados para o próximo', () => {
    const leitor = criarLeitorDeTrechos()
    const esquerdaParada = Array(200).fill(espelharResultado(gerarSinal('oi', { semente: 10 })[10]))
    const { resultados } = sinalComTroca('tchau', { semente: 11, esquerda: true, fracao: 0.2 })
    const trocados = resultados.filter(r => r.handedness[0][0].categoryName === 'Right').length
    const trechos = ler(leitor, [...esquerdaParada, ...Array(12).fill(SEM_MAO), ...resultados])
    expect(trechos).toHaveLength(1) // o longo foi descartado
    expect(trechos[0]).toMatchObject({ espelhada: true, corrigidos: trocados })
    expect(trocados).toBeGreaterThan(0)
  })

  it('encerra quando os quadros param de chegar e expõe o segmentador', () => {
    const leitor = criarLeitorDeTrechos()
    expect(leitor.configuracao).toEqual(PADROES_TRECHO)
    const { semTroca } = sinalComTroca('sim', { semente: 12 })
    semTroca.forEach((r, i) => leitor.atualizar(r, 1, i * QUADRO))
    expect(leitor.estado().fase).toBe('gravando')
    expect(leitor.encerrarSeParado((semTroca.length - 1) * QUADRO + 100)).toBeNull()
    expect(leitor.encerrarSeParado((semTroca.length - 1) * QUADRO + 300)).toMatchObject({ espelhada: false })
    leitor.atualizar(semTroca[0], 1, 99999)
    leitor.reiniciar()
    expect(leitor.estado().fase).toBe('aguardando')
  })

  it('com rótulos trocados, os quatro sinais da mão esquerda continuam reconhecidos', () => {
    const preparado = prepararModelos(baseSintetica().exemplos)
    const limiar = calibrarLimiar(preparado)
    for (const sinal of ['oi', 'tchau', 'sim', 'nao']) {
      for (const semente of [900, 901, 902]) {
        const { resultados } = sinalComTroca(sinal, { semente, esquerda: true, fracao: 0.2 })
        const [trecho] = ler(criarLeitorDeTrechos(), resultados)
        expect(classificarTrecho(trecho.quadros, preparado, { limiar })).toMatchObject({ sinal, aceito: true })
      }
    }
  })
})
