import { afterEach, describe, expect, it, vi } from 'vitest'
import configArquivo from '../../public/sinais-config.json'
import { baseSintetica, espelharResultado, sessao } from '../laboratorio-sinais/maos-sinteticas.js'
import { criarSinaisMovimento } from './sinais-movimento.js'

const PROPORCAO = 4 / 3
const base = baseSintetica({ proporcao: PROPORCAO })

function servidor({ config = configArquivo, exemplos = base, falhar = false } = {}) {
  return vi.fn(async url => {
    if (falhar) return { ok: false, status: 404 }
    if (url.endsWith('sinais-config.json')) return { ok: true, json: async () => structuredClone(config) }
    if (url.endsWith('sinais-exemplos.json')) return { ok: true, json: async () => structuredClone(exemplos) }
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
  for (const { resultado, agora } of sessao(itens)) sinais.atualizar(transformar(resultado), PROPORCAO, agora)
}

const frase = [
  { pausa: 400 }, { sinal: 'tchau', opcoes: { semente: 501 } }, { pausa: 700 },
  { sinal: 'sim', opcoes: { semente: 502 } }, { pausa: 700 },
  { sinal: 'nao', opcoes: { semente: 503 } }, { pausa: 700 },
  { sinal: 'oi', opcoes: { semente: 504 } }, { pausa: 700 },
]

afterEach(() => vi.useRealTimers())

describe('sinais com movimento na tela Libras → Voz', () => {
  it('só baixa a base quando carregar é chamado, uma vez só', async () => {
    const buscar = servidor()
    const { sinais, estados } = criar({ buscar })
    expect(buscar).not.toHaveBeenCalled()
    expect(sinais.sinais()).toEqual([])
    await Promise.all([sinais.carregar(), sinais.carregar()])
    await sinais.carregar()
    expect(buscar.mock.calls.map(([url]) => url)).toEqual(['/sinais-config.json', '/sinais-exemplos.json'])
    expect(sinais.sinais().map(s => s.id)).toEqual(['oi', 'tchau', 'sim', 'nao'])
    expect(estados.map(e => e.fase)).toEqual(['carregando', 'aguardando'])
    expect(estados.at(-1).mensagem).toContain('Pronto')
  })

  it('reconhece cada sinal de uma sessão', async () => {
    const { sinais, reconhecidos } = criar()
    await sinais.carregar()
    rodar(sinais, frase)
    expect(reconhecidos.map(r => [r.sinal, r.aceito])).toEqual([['tchau', true], ['sim', true], ['nao', true], ['oi', true]])
    expect(reconhecidos[1]).toMatchObject({ nome: 'Sim', palavra: 'sim', motivo: null })
  })

  it('reconhece a mão esquerda com a base da direita', async () => {
    const { sinais, reconhecidos } = criar()
    await sinais.carregar()
    rodar(sinais, frase, r => (r.handedness.length ? espelharResultado(r) : r))
    expect(reconhecidos.filter(r => r.aceito).map(r => r.sinal)).toEqual(['tchau', 'sim', 'nao', 'oi'])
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
    expect(sinais.sinais()).toHaveLength(4)
  })

  it('recusa uma base sem exemplos de algum sinal', async () => {
    const semOi = { ...base, exemplos: base.exemplos.filter(e => e.sinal !== 'oi') }
    const { sinais, estados } = criar({ buscar: servidor({ exemplos: semOi }) })
    await expect(sinais.carregar()).rejects.toThrow('Faltam exemplos de: Oi')
    expect(estados.at(-1).fase).toBe('erro')
  })

  it('reiniciar descarta o sinal pela metade e reenvia o estado', async () => {
    const { sinais, estados, reconhecidos } = criar()
    await sinais.carregar()
    const quadros = sessao([{ sinal: 'tchau', opcoes: { semente: 9 } }])
    quadros.slice(0, 30).forEach(({ resultado, agora }) => sinais.atualizar(resultado, PROPORCAO, agora))
    expect(estados.at(-1).fase).toBe('gravando')
    sinais.reiniciar()
    expect(estados.at(-1).fase).toBe('aguardando')
    sinais.reiniciar()
    expect(estados.at(-1).mensagem).toContain('Pronto') // reenvia mesmo sem mudança
    // A mão sai: o pedaço descartado não vira sinal.
    rodar(sinais, [{ pausa: 700 }])
    expect(reconhecidos).toEqual([])
  })

  it('se os quadros param de chegar, o sinal termina mesmo assim', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] })
    const { sinais, reconhecidos } = criar()
    await sinais.carregar()
    for (const { resultado } of sessao([{ pausa: 300 }, { sinal: 'nao', opcoes: { semente: 31 } }])) {
      vi.advanceTimersByTime(33)
      sinais.atualizar(resultado, PROPORCAO)
    }
    expect(reconhecidos).toEqual([]) // a mão ainda não saiu
    vi.advanceTimersByTime(500) // nenhum quadro novo
    expect(reconhecidos.map(r => r.sinal)).toEqual(['nao'])
  })
})
