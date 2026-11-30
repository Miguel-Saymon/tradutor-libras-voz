import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const simulados = vi.hoisted(() => ({
  criarAvatar: vi.fn(), criarPlanoB: vi.fn(),
}))
vi.mock('./vlibras.js', () => ({ criarAvatar: simulados.criarAvatar }))
vi.mock('./videos.js', () => ({ criarPlanoB: simulados.criarPlanoB }))

let enviar
let elementos
beforeEach(async () => {
  vi.resetModules()
  vi.resetAllMocks()
  elementos = new Map()
  vi.stubGlobal('document', { querySelector: seletor => {
    if (!elementos.has(seletor)) elementos.set(seletor, new EventTarget())
    return elementos.get(seletor)
  } })
  vi.stubGlobal('location', new URL('https://exemplo.test/demo/src/voz-para-libras/'))
  vi.stubGlobal('window', new EventTarget())
  const { EVENTOS, emitir } = await import('../comum/contrato.js')
  enviar = texto => emitir(EVENTOS.TEXTO_RECONHECIDO, { texto })
})
afterEach(() => vi.unstubAllGlobals())

it('envia textos finais em ordem para uma única instância do avatar', async () => {
  const sinalizar = vi.fn().mockResolvedValue(undefined)
  simulados.criarAvatar.mockReturnValue({ sinalizar })
  await import('./avatar.js')
  enviar('bom dia')
  enviar('tudo bem')
  enviar('outra frase')
  await vi.waitFor(() => expect(sinalizar.mock.calls.flat()).toEqual([
    'BOM DIA', 'TUDO_BEM [INTERROGAÇÃO]', 'O U T R A F R A S E',
  ]))
  expect(simulados.criarAvatar).toHaveBeenCalledTimes(1)
  expect(simulados.criarPlanoB).not.toHaveBeenCalled()
})

it('transfere a frase que falhou e a fila para os vídeos', async () => {
  const video = vi.fn()
  const fechar = vi.fn()
  simulados.criarAvatar.mockReturnValue({ fechar, sinalizar: vi.fn().mockRejectedValue(new Error('WebGL')) })
  simulados.criarPlanoB.mockReturnValue(video)
  await import('./avatar.js')
  enviar('bom dia')
  enviar('tudo bem')
  await vi.waitFor(() => expect(video.mock.calls.flat()).toEqual(['bom dia', 'tudo bem']))
  expect(fechar).toHaveBeenCalledOnce()
  expect(elementos.get('#aviso-avatar').textContent).toBe('usando vídeos de reserva')
})

it('avatar=falha usa os vídeos em vinte envios sem criar o player nem modificar a glosa', async () => {
  location.search = '?avatar=falha'
  const video = vi.fn()
  simulados.criarPlanoB.mockReturnValue(video)
  await import('./avatar.js')
  for (let i = 0; i < 10; i++) {
    enviar('bom dia')
    expect(elementos.get('#glosa').textContent).toBe('BOM-DIA')
    enviar('tudo bem')
    expect(elementos.get('#glosa').textContent).toBe('TUDO-BEM')
  }
  expect(video.mock.calls.flat()).toEqual(Array.from({ length: 10 }, () => ['bom dia', 'tudo bem']).flat())
  expect(simulados.criarAvatar).not.toHaveBeenCalled()
  expect(simulados.criarPlanoB).toHaveBeenCalledOnce()
  expect(elementos.get('#aviso-avatar').textContent).toBe('usando vídeos de reserva')
  expect(elementos.get('#avatar-vlibras').hidden).toBe(true)
})

it('outro valor no parâmetro mantém o avatar como padrão', async () => {
  location.search = '?avatar=normal'
  const sinalizar = vi.fn().mockResolvedValue()
  simulados.criarAvatar.mockReturnValue({ sinalizar })
  await import('./avatar.js')
  enviar('bom dia')
  await vi.waitFor(() => expect(sinalizar).toHaveBeenCalledWith('BOM DIA'))
  expect(simulados.criarPlanoB).not.toHaveBeenCalled()
})
