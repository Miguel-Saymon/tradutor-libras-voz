import { afterEach, describe, expect, it, vi } from 'vitest'
import configArquivo from '../../public/sinais-duas-maos-config.json'
import { baseCorpoSintetica, espelharCorpoResultado, sessaoCorpo } from '../laboratorio-sinais/corpo-sintetico.js'
import { criarSinaisMovimento } from './sinais-movimento.js'

const PROPORCAO = 4 / 3
const base = baseCorpoSintetica({ porSinal: 4, compactar: true, proporcao: PROPORCAO })

function servidor({ config = configArquivo, exemplos = base, falhar = false } = {}) {
  return vi.fn(async url => {
    if (falhar) return { ok: false, status: 404 }
    if (url.endsWith('sinais-duas-maos-config.json')) return { ok: true, json: async () => structuredClone(config) }
    if (url.endsWith('sinais-duas-maos.json')) return { ok: true, json: async () => structuredClone(exemplos) }
    return { ok: false, status: 404 }
  })
}

function criar(opcoes = {}) {
  const estados = [], reconhecidos = []
  const sinais = criarSinaisMovimento({
    buscar: opcoes.buscar ?? servidor(), raiz: '/',
    aoEstado: e => estados.push(e), aoSinal: r => reconhecidos.push(r),
  })
  return { sinais, estados, reconhecidos }
}

/** Uma sessão de câmera passada quadro a quadro, com o instante de cada quadro. */
function rodar(sinais, itens, transformar = r => r) {
  for (const { resultado, agora } of sessaoCorpo(itens)) sinais.atualizar(transformar(resultado), PROPORCAO, agora)
}

// Uma mão, duas mãos e um composto.
const frase = [
  { pausa: 400 }, { sinal: 'tchau', opcoes: { semente: 501 } }, { pausa: 700 },
  { sinal: 'obrigado', opcoes: { semente: 502 } }, { pausa: 700 },
  { sinal: 'boa-noite', opcoes: { semente: 503 } }, { pausa: 700 },
  { sinal: 'sim', opcoes: { semente: 504 } }, { pausa: 700 },
]
const esperado = ['tchau', 'obrigado', 'boa-noite', 'sim']

afterEach(() => vi.useRealTimers())

describe('sinais com movimento na tela Libras → Voz (duas mãos e corpo)', () => {
  it('só baixa a base quando carregar é chamado, uma vez só', async () => {
    const buscar = servidor()
    const { sinais, estados } = criar({ buscar })
    expect(buscar).not.toHaveBeenCalled()
    expect(sinais.sinais()).toEqual([])
    await Promise.all([sinais.carregar(), sinais.carregar()])
    await sinais.carregar()
    expect(buscar.mock.calls.map(([url]) => url)).toEqual(['/sinais-duas-maos-config.json', '/sinais-duas-maos.json'])
    expect(sinais.sinais()).toHaveLength(10)
    expect(estados.map(e => e.fase)).toEqual(['carregando', 'aguardando'])
    expect(estados.at(-1).mensagem).toContain('Pronto')
  })

  it('reconhece cada sinal de uma sessão, de uma ou duas mãos', async () => {
    const { sinais, reconhecidos } = criar()
    await sinais.carregar()
    rodar(sinais, frase)
    expect(reconhecidos.map(r => [r.sinal, r.aceito])).toEqual(esperado.map(s => [s, true]))
    expect(reconhecidos[1]).toMatchObject({ nome: 'Obrigado', palavra: 'obrigado', motivo: null, semPose: false })
    expect(reconhecidos[1].duasMaos).toBeGreaterThan(0.5)
  })

  it('reconhece a pessoa canhota com a base da destra', async () => {
    const { sinais, reconhecidos } = criar()
    await sinais.carregar()
    rodar(sinais, frase, r => (r.maos.handedness.length ? espelharCorpoResultado(r) : r))
    expect(reconhecidos.filter(r => r.aceito).map(r => r.sinal)).toEqual(esperado)
    expect(reconhecidos.every(r => r.espelhada)).toBe(true)
  })

  it('mão parada no formato do sinal é recusada, com o motivo', async () => {
    const { sinais, reconhecidos } = criar()
    await sinais.carregar()
    rodar(sinais, [{ pausa: 400 }, { sinal: 'sim', opcoes: { semente: 777, amplitude: 0 } }, { pausa: 700 }])
    expect(reconhecidos).toHaveLength(1)
    expect(reconhecidos[0]).toMatchObject({ sinal: 'sim', aceito: false, motivo: 'movimento' })
  })

  it('ignora quadros antes de carregar', () => {
    const { sinais, reconhecidos } = criar()
    expect(() => rodar(sinais, frase)).not.toThrow()
    expect(reconhecidos).toEqual([])
  })

  it('falha no download avisa e permite tentar de novo', async () => {
    let falhar = true
    const buscar = vi.fn(async (...args) => servidor({ falhar })(...args))
    const { sinais, estados } = criar({ buscar })
    await expect(sinais.carregar()).rejects.toThrow('HTTP 404')
    expect(estados.at(-1)).toMatchObject({ fase: 'erro' })
    expect(estados.at(-1).mensagem).toContain('Não foi possível carregar')
    falhar = false
    await sinais.carregar()
    expect(sinais.sinais()).toHaveLength(10)
  })

  it('recusa uma base sem exemplos de algum sinal', async () => {
    const semObrigado = { ...base, exemplos: base.exemplos.filter(e => e.sinal !== 'obrigado') }
    const { sinais, estados } = criar({ buscar: servidor({ exemplos: semObrigado }) })
    await expect(sinais.carregar()).rejects.toThrow('Faltam exemplos de: Obrigado')
    expect(estados.at(-1).fase).toBe('erro')
  })

  it('reiniciar descarta o sinal pela metade e reenvia o estado', async () => {
    const { sinais, estados, reconhecidos } = criar()
    await sinais.carregar()
    const quadros = sessaoCorpo([{ sinal: 'obrigado', opcoes: { semente: 9 } }])
    quadros.slice(0, 30).forEach(({ resultado, agora }) => sinais.atualizar(resultado, PROPORCAO, agora))
    expect(estados.at(-1).fase).toBe('gravando')
    sinais.reiniciar()
    expect(estados.at(-1).fase).toBe('aguardando')
    sinais.reiniciar()
    expect(estados.at(-1).mensagem).toContain('Pronto') // reenvia mesmo sem mudança
    rodar(sinais, [{ pausa: 700 }]) // as mãos saem: o pedaço descartado não vira sinal
    expect(reconhecidos).toEqual([])
  })

  it('se os quadros param de chegar, o sinal termina mesmo assim', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] })
    const { sinais, reconhecidos } = criar()
    await sinais.carregar()
    for (const { resultado } of sessaoCorpo([{ pausa: 300 }, { sinal: 'nao', opcoes: { semente: 31 } }])) {
      vi.advanceTimersByTime(33)
      sinais.atualizar(resultado, PROPORCAO)
    }
    expect(reconhecidos).toEqual([]) // as mãos ainda não saíram
    vi.advanceTimersByTime(500) // nenhum quadro novo
    expect(reconhecidos.map(r => r.sinal)).toEqual(['nao'])
  })
})
