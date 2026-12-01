import { describe, expect, it } from 'vitest'
import { baseCorpoSintetica, exemploCorpo, SINAIS_SINTETICOS } from './corpo-sintetico.js'
import { criarReconhecedorCorpo } from './reconhecedor-corpo.js'

const base = baseCorpoSintetica()
const reconhecedor = criarReconhecedorCorpo(base.exemplos)

describe('reconhecedor com as duas mãos e o corpo', () => {
  it('cada exemplo da base é reconhecido pelos outros', () => {
    expect(reconhecedor.avaliar()).toMatchObject({ acertos: base.exemplos.length, total: base.exemplos.length })
    expect(reconhecedor.limiar()).toBeGreaterThan(0)
  })

  const casos = {
    'sinais novos': {},
    'pessoa canhota': { canhoto: true },
    'rótulos trocados em 30% dos quadros': { trocaRotulo: 0.3 },
    'sem os ombros na imagem': { semPose: true },
    'mais longe e em outro lugar da imagem': { escala: 0.7, deslocamento: [0.12, -0.05] },
    'canhota, longe e com rótulos trocados': { canhoto: true, trocaRotulo: 0.3, escala: 0.8 },
  }
  for (const [caso, opcoes] of Object.entries(casos)) {
    it(`reconhece os 10 sinais: ${caso}`, () => {
      for (const sinal of SINAIS_SINTETICOS) {
        const resultado = reconhecedor.classificar(exemploCorpo(sinal, { semente: 901, velocidade: 1.15, ...opcoes }))
        expect(resultado, sinal).toMatchObject({ sinal, aceito: true, semPose: Boolean(opcoes.semPose) })
      }
    })
  }

  it('informa espelhamento e segunda mão', () => {
    expect(reconhecedor.classificar(exemploCorpo('obrigado', { semente: 902, canhoto: true }))).toMatchObject({ espelhada: true })
    expect(reconhecedor.classificar(exemploCorpo('sim', { semente: 902 })).duasMaos).toBe(0)
  })

  it('compostos que começam iguais na boca ficam separados', () => {
    for (const sinal of ['bom-dia', 'boa-tarde', 'boa-noite']) {
      for (const semente of [903, 904]) expect(reconhecedor.classificar(exemploCorpo(sinal, { semente })).sinal).toBe(sinal)
    }
  })

  it('mão parada no formato do sinal é recusada por falta de movimento', () => {
    const resultado = reconhecedor.classificar(exemploCorpo('sim', { semente: 905, amplitude: 0 }))
    expect(resultado).toMatchObject({ sinal: 'sim', aceito: false, motivo: 'movimento' })
  })

  it('sem exemplos devolve null', () => {
    expect(criarReconhecedorCorpo([]).classificar(exemploCorpo('oi'))).toBeNull()
  })
})
