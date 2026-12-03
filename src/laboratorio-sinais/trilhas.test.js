import { describe, expect, it } from 'vitest'
import { exemploCorpo, gerarCorpo } from './corpo-sintetico.js'
import { INICIO_MAO, lerCorpo } from './corpo.js'
import { acompanharMaos, caracteristicasDoCorpo, criarPreparoCorpo, decidirMaoPrincipal, DIMENSOES_CORPO, PADROES_CORPO } from './trilhas.js'

/** Distância média por número entre duas sequências de características. */
function diferenca(a, b) {
  let soma = 0, n = 0
  a.forEach((v, i) => v.forEach((x, d) => { soma += Math.abs(x - b[i][d]); n += 1 }))
  return soma / n
}

describe('acompanhar as mãos', () => {
  it('com rótulos trocados, cada mão continua na sua trilha', () => {
    const limpo = exemploCorpo('obrigado', { semente: 4 })
    const trocado = exemploCorpo('obrigado', { semente: 4, trocaRotulo: 0.4 })
    const [a, b] = [acompanharMaos(limpo.quadros), acompanharMaos(trocado.quadros)]
    // A ordem das trilhas pode inverter (depende do rótulo do primeiro quadro); a mão de cada uma não.
    const perto = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01 // só o ruído do gerador
    const mesmaOrdem = perto(a[0].find(Boolean).pulso, b[0].find(Boolean).pulso)
    const par = mesmaOrdem ? b : [b[1], b[0]]
    a.forEach((trilha, t) => trilha.forEach((mao, i) => {
      expect(Boolean(mao)).toBe(Boolean(par[t][i]))
      if (mao) expect(perto(par[t][i].pulso, mao.pulso)).toBe(true)
    }))
  })

  it('uma mão só fica numa trilha, mesmo com rótulo trocado e movimento rápido', () => {
    const { quadros } = exemploCorpo('boa-tarde', { semente: 902, velocidade: 1.6, trocaRotulo: 0.4 })
    const [a, b] = acompanharMaos(quadros)
    expect(a.every(Boolean)).toBe(true)
    expect(b.every(m => m === null)).toBe(true)
  })

  it('a mão principal é a que faz o sinal; a da pessoa canhota é espelhada', () => {
    for (const sinal of ['obrigado', 'por-favor', 'boa-noite']) {
      const destro = exemploCorpo(sinal, { semente: 5 }), canhoto = exemploCorpo(sinal, { semente: 5, canhoto: true })
      const d = decidirMaoPrincipal(acompanharMaos(destro.quadros))
      const c = decidirMaoPrincipal(acompanharMaos(canhoto.quadros))
      expect(d.espelhada).toBe(false)
      expect(c.espelhada).toBe(true)
    }
  })

  it('com as duas mãos, a principal é a mais alta mesmo quando a de apoio se mexe mais', () => {
    // Como nos Obrigados reais: a mão de apoio, no peito, balança mais que a do rosto.
    for (const canhoto of [false, true]) {
      const { quadros } = exemploCorpo('obrigado', { semente: 13, canhoto })
      const apoio = canhoto ? INICIO_MAO.Right : INICIO_MAO.Left
      const mexida = quadros.map((q, i) => {
        const c = [...q]
        // Balanço suave (sem saltos de um quadro para o outro), maior que o deslocamento da mão do rosto.
        if (c[apoio] === 1) for (const d of [64, 66]) c[apoio + d] += 0.05 * Math.sin(i * 0.5)
        return c
      })
      const trilhas = acompanharMaos(mexida)
      const { principal, espelhada } = decidirMaoPrincipal(trilhas)
      expect(espelhada).toBe(canhoto)
      expect(trilhas[principal].find(Boolean).rotulo).toBe(canhoto ? 'Left' : 'Right')
    }
  })
})

describe('características do sinal', () => {
  it('gera pontos × 131 números, com a segunda mão zerada nos sinais de uma mão', () => {
    const uma = caracteristicasDoCorpo(exemploCorpo('sim', { semente: 6 }))
    expect(uma.sequencia).toHaveLength(PADROES_CORPO.pontos)
    expect(uma.sequencia.every(v => v.length === DIMENSOES_CORPO)).toBe(true)
    expect(uma.sequencia.every(v => v.slice(65).every(x => x === 0))).toBe(true)
    expect(uma.duasMaos).toBe(0)
    const duas = caracteristicasDoCorpo(exemploCorpo('obrigado', { semente: 6 }))
    expect(duas.duasMaos).toBeGreaterThan(0.9)
    expect(duas.sequencia[16][65]).toBeCloseTo(PADROES_CORPO.pesoSegunda, 9)
    expect(duas.comPose).toBe(1)
  })

  it('não muda quando a pessoa está em outro lugar ou mais longe da câmera', () => {
    const perto = caracteristicasDoCorpo(exemploCorpo('obrigado', { semente: 7 }))
    const longe = caracteristicasDoCorpo(exemploCorpo('obrigado', { semente: 7, escala: 0.7, deslocamento: [0.1, -0.06] }))
    expect(diferenca(perto.sequencia, longe.sequencia)).toBeLessThan(0.02)
    expect(Math.abs(perto.energia - longe.energia)).toBeLessThan(0.05 * perto.energia + 0.01)
  })

  it('o sinal da pessoa canhota fica igual ao da destra', () => {
    for (const sinal of ['tchau', 'obrigado', 'boa-noite']) {
      const destro = caracteristicasDoCorpo(exemploCorpo(sinal, { semente: 8 }))
      const canhoto = caracteristicasDoCorpo(exemploCorpo(sinal, { semente: 8, canhoto: true }))
      expect(canhoto.espelhada).toBe(true)
      expect(diferenca(destro.sequencia, canhoto.sequencia)).toBeLessThan(0.01)
    }
  })

  it('rótulos trocados não mudam o resultado', () => {
    const limpo = caracteristicasDoCorpo(exemploCorpo('por-favor', { semente: 9 }))
    const trocado = caracteristicasDoCorpo(exemploCorpo('por-favor', { semente: 9, trocaRotulo: 0.4 }))
    expect(diferenca(limpo.sequencia, trocado.sequencia)).toBeLessThan(0.01)
  })

  it('sem pose usa a própria mão como referência; ignorarPose mede do mesmo jeito', () => {
    const semPose = caracteristicasDoCorpo(exemploCorpo('tchau', { semente: 10, semPose: true }))
    expect(semPose.comPose).toBe(0)
    expect(semPose.sequencia.every(v => v.every(Number.isFinite))).toBe(true)
    const ignorando = caracteristicasDoCorpo(exemploCorpo('tchau', { semente: 10 }), { ignorarPose: true })
    expect(diferenca(semPose.sequencia, ignorando.sequencia)).toBeLessThan(0.01)
  })

  it('recusa opções e exemplos inválidos', () => {
    const bom = exemploCorpo('oi', { semente: 11 })
    for (const opcoes of [{ peso: 1 }, { pontos: 1 }, { pesoPosicao: -1 }, { janelaMovimento: 0 }, { mao: 'Outra' }]) {
      expect(() => caracteristicasDoCorpo(bom, opcoes)).toThrow()
      expect(() => criarPreparoCorpo(opcoes)).toThrow()
    }
    for (const ruim of [null, { ...bom, proporcao: undefined }, { ...bom, quadros: bom.quadros.slice(0, 1) }, { ...bom, quadros: [...bom.quadros, [1]] }]) {
      expect(() => caracteristicasDoCorpo(ruim)).toThrow()
    }
  })

  it('aceita o quadro lido direto do resultado do MediaPipe', () => {
    const quadros = gerarCorpo('nao', { semente: 12 }).map(r => lerCorpo(r.maos, r.pose))
    expect(() => caracteristicasDoCorpo({ quadros, proporcao: 4 / 3 })).not.toThrow()
  })
})
