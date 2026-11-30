import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { criarSaidaVoz } from './saida-voz.js'
import { criarFrase } from './frase.js'

let synth, frase, saida, estado
beforeEach(() => {
  synth = new EventTarget()
  synth.getVoices = vi.fn(() => [{ lang: 'pt-BR', name: 'Voz de teste' }])
  synth.speak = vi.fn()
  synth.cancel = vi.fn()
  vi.stubGlobal('speechSynthesis', synth)
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(text) { this.text = text } })
  frase = criarFrase({ gestos: [{ id: 'a', palavra: 'aberta' }] })
  frase.adicionar('a')
})
afterEach(() => { saida?.destruir(); saida = null; vi.unstubAllGlobals() })
function criar() {
  saida = criarSaidaVoz({ lerTexto: frase.texto, falarTexto: frase.falar, aoEstado: e => { estado = e } })
  return saida
}

describe('saída de voz da tela', () => {
  it('usa a frase e o contrato existentes, sem acumular cliques na fila', () => {
    criar().falar()
    saida.falar()
    expect(synth.speak).toHaveBeenCalledTimes(1)
    const fala = synth.speak.mock.calls[0][0]
    expect(fala).toMatchObject({ text: 'aberta', lang: 'pt-BR', voice: { lang: 'pt-BR' } })
    expect(estado.podeFalar).toBe(false)
    fala.onstart()
    expect(estado.mensagem).toContain('Falando')
    fala.onend()
    expect(estado.podeFalar).toBe(true)
    expect(frase.texto()).toBe('aberta')
  })
  it('avisa sem suporte e preserva texto', () => {
    vi.stubGlobal('speechSynthesis', undefined)
    criar().falar()
    expect(estado.mensagem).toContain('indisponível neste navegador')
    expect(estado.podeFalar).toBe(false)
    expect(frase.texto()).toBe('aberta')
  })
  it('não usa uma voz de outro idioma e reage a voiceschanged', () => {
    synth.getVoices.mockReturnValue([{ lang: 'en-US' }])
    criar().falar()
    expect(synth.speak).not.toHaveBeenCalled()
    expect(estado.mensagem).toContain('Nenhuma voz pt-BR')
    synth.getVoices.mockReturnValue([{ lang: 'pt-BR' }])
    synth.dispatchEvent(new Event('voiceschanged'))
    expect(estado.podeFalar).toBe(true)
    saida.falar()
    expect(synth.speak).toHaveBeenCalledOnce()
  })
  it('reage à lista inicialmente vazia e a erros na consulta', () => {
    synth.getVoices.mockReturnValue([])
    criar()
    expect(estado.podeFalar).toBe(false)
    synth.getVoices.mockImplementation(() => { throw new Error('falha') })
    expect(() => saida.atualizar()).not.toThrow()
    expect(estado.mensagem).toContain('consultar as vozes')
  })
  it('mostra erro assíncrono e permite tentar novamente, sem apagar a frase', () => {
    criar().falar()
    synth.speak.mock.calls[0][0].onerror({ error: 'audio-busy' })
    expect(estado.mensagem).toContain('Não foi possível falar')
    expect(estado.podeFalar).toBe(true)
    expect(frase.texto()).toBe('aberta')
    saida.falar()
    expect(synth.speak).toHaveBeenCalledTimes(2)
  })
  it('trata falha síncrona do navegador', () => {
    synth.speak.mockImplementation(() => { throw new Error('bloqueado') })
    criar().falar()
    expect(estado.mensagem).toContain('Não foi possível iniciar')
    expect(estado.falando).toBe(false)
    expect(frase.texto()).toBe('aberta')
  })
  it('cancelar ignora callbacks antigos e não fala frase vazia', () => {
    criar().falar()
    const antigo = synth.speak.mock.calls[0][0].onend
    frase.limpar()
    saida.cancelar('Frase limpa.')
    antigo()
    expect(synth.cancel).toHaveBeenCalledOnce()
    expect(estado.mensagem).toBe('Frase limpa.')
    expect(estado.podeFalar).toBe(false)
    saida.falar()
    expect(synth.speak).toHaveBeenCalledOnce()
  })
})
