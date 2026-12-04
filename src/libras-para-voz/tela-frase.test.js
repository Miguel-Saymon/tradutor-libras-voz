import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import config from '../../public/gestos-config.json'
import base from '../../public/gestos.json'
import { CONFIGURACAO_RECONHECIMENTO as parametros } from './configuracao.js'
import configSinais from '../../public/sinais-duas-maos-config.json'
import { baseCorpoSintetica, sessaoCorpo } from '../laboratorio-sinais/corpo-sintetico.js'

const mocks = vi.hoisted(() => ({ camera: { iniciar: vi.fn(), parar: vi.fn() }, rastrear: vi.fn(), usarPose: vi.fn() }))
vi.mock('./camera.js', () => ({ criarCamera: () => mocks.camera }))
vi.mock('../laboratorio-sinais/rastreador-corpo.js', () => ({ criarRastreadorCorpo: mocks.rastrear }))

class Elemento extends EventTarget {
  value = ''; textContent = ''; disabled = false; hidden = false; files = []; filhos = []
  append(...filhos) { this.filhos.push(...filhos) }
  replaceChildren(...filhos) { this.filhos = filhos }
  setAttribute(nome, valor) { this[nome] = valor }
  focus() {}
  select() {}
  click() { if (!this.disabled) this.dispatchEvent(new Event('click')) }
}
const ids = [...readFileSync(new URL('./index.html', import.meta.url), 'utf8').matchAll(/\bid="([^"]+)"/g)].map(m => m[1])
let elementos, doc, win, synth, quadro, entregar
const el = id => elementos.get(id)
const exemplo = id => {
  const vetor = base.exemplos.find(e => e.gesto === id).vetor
  return { handedness: [[{ categoryName: 'Right' }]], worldLandmarks: [Array.from({ length: 21 }, (_, i) => ({ x: vetor[i * 3], y: vetor[i * 3 + 1], z: vetor[i * 3 + 2] }))] }
}
const aberta = exemplo('mao-aberta'), fechado = exemplo('punho-fechado'), apontando = exemplo('indicador-cima')
function frames(n, pontos = aberta) {
  for (let i = 0; i < n; i++) { vi.advanceTimersByTime(33); quadro(pontos) }
}
function modo(valor) { el('modo-gestos').value = valor; el('modo-gestos').dispatchEvent(new Event('change')) }

beforeEach(async () => {
  vi.resetModules()
  vi.useFakeTimers()
  elementos = new Map(ids.map(id => [id, new Elemento()]))
  el('modo-gestos').value = 'uso'
  el('aparelho-avaliacao').value = 'notebook'
  doc = new EventTarget(); doc.hidden = false
  doc.querySelector = seletor => el(seletor.slice(1))
  doc.createElement = () => new Elemento()
  win = new EventTarget()
  synth = new EventTarget()
  synth.getVoices = () => [{ lang: 'pt-BR' }]
  synth.speak = vi.fn(); synth.cancel = vi.fn()
  vi.stubGlobal('document', doc); vi.stubGlobal('window', win)
  vi.stubGlobal('speechSynthesis', synth)
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(text) { this.text = text } })
  vi.stubGlobal('fetch', vi.fn(async url => ({ ok: true, json: async () => String(url).endsWith('gestos-config.json') ? config : base })))
  mocks.camera.iniciar.mockResolvedValue(true)
  mocks.usarPose.mockResolvedValue()
  mocks.rastrear.mockImplementation(async (video, canvas, callbacks) => {
    // O rastreador entrega { maos, pose }; os gestos parados só usam as mãos.
    entregar = callbacks.aoResultado
    quadro = maos => callbacks.aoResultado({ maos, pose: { landmarks: [] } })
    return { iniciar() {}, parar() {}, usarPose: mocks.usarPose }
  })
  await import('./main.js')
  await vi.waitFor(() => expect(el('estado-coleta').textContent).toContain('Base de public'))
  el('iniciar-camera').click()
  await vi.waitFor(() => expect(el('estado-camera').textContent).toContain('Câmera ativa'))
})
afterEach(() => {
  win?.dispatchEvent(new Event('pagehide'))
  vi.clearAllTimers(); vi.useRealTimers(); vi.clearAllMocks(); vi.unstubAllGlobals()
})

describe('tela: pontos → normalização → KNN → estabilidade → frase → fala', () => {
  it('forma a frase com três gestos, mantém gesto parado uma vez e fala pelo botão', () => {
    frames(40)
    expect(el('frase-acumulada').textContent).toBe('aberta')
    frames(parametros.quadrosSeguidos, fechado)
    frames(parametros.quadrosSeguidos, apontando)
    expect(el('frase-acumulada').textContent).toBe('aberta fechado apontando')
    expect(el('confianca').textContent).toContain('%')
    el('falar-frase').click(); el('falar-frase').click()
    expect(synth.speak).toHaveBeenCalledTimes(1)
    expect(synth.speak.mock.calls[0][0]).toMatchObject({ text: 'aberta fechado apontando', lang: 'pt-BR' })
    el('limpar-frase').click()
    expect(el('frase-acumulada').textContent).toBe('Nenhuma palavra adicionada.')
    expect(synth.cancel).toHaveBeenCalledOnce()
    frames(parametros.quadrosSeguidos - 1)
    expect(el('frase-acumulada').textContent).toBe('Nenhuma palavra adicionada.')
  })
  it('parar descarta quadros tardios e reiniciar exige uma sequência nova', async () => {
    frames(parametros.quadrosSeguidos - 1)
    const antigo = quadro
    el('parar-camera').click()
    antigo(aberta)
    expect(el('frase-acumulada').textContent).not.toBe('aberta')
    el('iniciar-camera').click()
    await vi.waitFor(() => expect(el('estado-camera').textContent).toContain('Câmera ativa'))
    frames(parametros.quadrosSeguidos - 1)
    expect(el('frase-acumulada').textContent).not.toBe('aberta')
    frames(1)
    expect(el('frase-acumulada').textContent).toBe('aberta')
  })
  it('reinicia ao trocar entre os três modos e só Uso monta a frase', () => {
    frames(parametros.quadrosSeguidos - 1)
    modo('teste'); frames(20)
    expect(el('estado-estabilidade').textContent).toContain('Gesto mantido')
    expect(el('frase-acumulada').textContent).not.toBe('aberta')
    modo('coleta'); frames(20)
    expect(el('frase-acumulada').textContent).not.toBe('aberta')
    modo('uso'); frames(parametros.quadrosSeguidos - 1)
    expect(el('frase-acumulada').textContent).not.toBe('aberta')
    frames(1)
    expect(el('frase-acumulada').textContent).toBe('aberta')
  })
  it('perda da mão descarta a sequência parcial e permite repetir após nova estabilidade', () => {
    frames(parametros.quadrosSeguidos - 1)
    quadro({ handedness: [], worldLandmarks: [] })
    frames(parametros.quadrosSeguidos - 1)
    expect(el('frase-acumulada').textContent).not.toBe('aberta')
    frames(1)
    quadro({ handedness: [], worldLandmarks: [] })
    frames(parametros.quadrosSeguidos)
    expect(el('frase-acumulada').textContent).toBe('aberta aberta')
  })
  it('quadros expirados reiniciam o filtro; eventos de interface não contam como quadros', () => {
    frames(parametros.quadrosSeguidos - 1)
    vi.advanceTimersByTime(parametros.validadeQuadroMs + 1)
    frames(parametros.quadrosSeguidos - 1)
    for (let i = 0; i < 10; i++) el('k-vizinhos').dispatchEvent(new Event('input'))
    expect(el('frase-acumulada').textContent).not.toBe('aberta')
    frames(1)
    expect(el('frase-acumulada').textContent).toBe('aberta')
  })
  it('importar outra base invalida a sequência sem acrescentar um quadro de formulário', async () => {
    frames(parametros.quadrosSeguidos - 1)
    el('importar-gestos').files = [{ size: 100, text: async () => JSON.stringify(base) }]
    el('importar-gestos').dispatchEvent(new Event('change'))
    await vi.waitFor(() => expect(el('estado-coleta').textContent).toContain('Base importada'))
    frames(parametros.quadrosSeguidos - 1)
    expect(el('frase-acumulada').textContent).not.toBe('aberta')
    frames(1)
    expect(el('frase-acumulada').textContent).toBe('aberta')
  })
  it('sem pt-BR mantém frase visível e habilita a fala quando a voz aparece', () => {
    synth.getVoices = () => [{ lang: 'en-US' }]
    synth.dispatchEvent(new Event('voiceschanged'))
    frames(parametros.quadrosSeguidos)
    expect(el('frase-acumulada').textContent).toBe('aberta')
    expect(el('falar-frase').disabled).toBe(true)
    expect(el('estado-fala').textContent).toContain('Nenhuma voz pt-BR')
    synth.getVoices = () => [{ lang: 'pt-BR' }]
    synth.dispatchEvent(new Event('voiceschanged'))
    expect(el('falar-frase').disabled).toBe(false)
  })
  it('aplica parâmetros imediatamente, reinicia a sequência e preserva a frase', () => {
    frames(parametros.quadrosSeguidos - 1)
    el('quadros-estaveis').value = '3'
    el('quadros-estaveis').dispatchEvent(new Event('input'))
    frames(2)
    expect(el('frase-acumulada').textContent).not.toBe('aberta')
    frames(1)
    expect(el('frase-acumulada').textContent).toBe('aberta')
    el('k-vizinhos').value = '1'
    el('k-vizinhos').dispatchEvent(new Event('input'))
    expect(el('parametros-copiaveis').value).toContain('"k": 1')
    expect(el('frase-acumulada').textContent).toBe('aberta')
    el('k-vizinhos').value = '0'
    el('k-vizinhos').dispatchEvent(new Event('input'))
    expect(el('estado-parametros').textContent).toContain('entre 1 e 99')
    expect(el('parametros-copiaveis').value).toContain('"k": 1')
  })
  it('avalia só aceitações da janela e não monta frase; trocar modo cancela a tentativa', () => {
    modo('avaliacao'); frames(80)
    const linha = el('tentativas-gestos').filhos[0]
    const [iniciar, registrar] = linha.filhos[3].filhos
    iniciar.click(); frames(80); registrar.click()
    expect(linha.filhos[1].textContent).toBe('1/1 (100%)')
    expect(el('frase-acumulada').textContent).not.toBe('aberta')
    iniciar.click()
    expect(registrar.disabled).toBe(false)
    modo('teste')
    expect(registrar.disabled).toBe(true)
    expect(linha.filhos[1].textContent).toBe('1/1 (100%)')
  })
  it('rejeita vetor distante no fluxo real e avalia desconhecido sem palavra', () => {
    const distante = structuredClone(aberta)
    distante.worldLandmarks[0][8].x += 100
    frames(80, distante)
    expect(el('gesto-previsto').textContent).toBe('Desconhecido')
    expect(el('frase-acumulada').textContent).not.toBe('aberta')
    modo('avaliacao')
    const linha = el('tentativas-gestos').filhos[3]
    const [iniciar, registrar] = linha.filhos[3].filhos
    iniciar.click(); frames(80, distante); registrar.click()
    expect(linha.filhos[1].textContent).toBe('1/1 (100%)')
  })
  it('avalia a transição inteira e registra a palavra intermediária errada', () => {
    modo('avaliacao')
    const linha = el('tentativas-transicoes').filhos[0]
    const [iniciar, registrar] = linha.filhos[3].filhos
    iniciar.click(); frames(40); frames(2, apontando); frames(40, fechado); registrar.click()
    expect(linha.filhos[1].textContent).toBe('1/1 (100%)')
    iniciar.click(); frames(40); frames(40, apontando); frames(40, fechado); registrar.click()
    expect(linha.filhos[1].textContent).toBe('1/2 (50%)')
    expect(el('sequencia-avaliacao').textContent).toContain('Indicador')
  })
  it('troca para sinais com movimento: liga a pose, baixa a base só então e monta a mesma frase', async () => {
    // O segmentador mede tempo; aqui o relógio acompanha os temporizadores falsos.
    vi.spyOn(performance, 'now').mockImplementation(() => Date.now())
    const baseSinais = baseCorpoSintetica({ porSinal: 4, compactar: true, proporcao: 4 / 3 })
    fetch.mockImplementation(async url => ({
      ok: true,
      json: async () => String(url).endsWith('sinais-duas-maos-config.json') ? configSinais
        : String(url).endsWith('sinais-duas-maos.json') ? baseSinais
          : String(url).endsWith('gestos-config.json') ? config : base,
    }))
    const camera = itens => { for (const { resultado } of sessaoCorpo(itens)) { vi.advanceTimersByTime(33); entregar(resultado) } }
    try {
      // Com os gestos parados, a câmera começa sem a pose.
      expect(mocks.rastrear.mock.calls[0][2].pose).toBe(false)
      expect(fetch.mock.calls.some(([url]) => String(url).includes('sinais'))).toBe(false)
      el('tipo-sinais').checked = true
      el('tipo-sinais').dispatchEvent(new Event('change'))
      expect(mocks.usarPose).toHaveBeenLastCalledWith(true)
      expect(el('gesto-previsto').hidden).toBe(true)
      expect(el('sinal-reconhecido').hidden).toBe(false)
      await vi.waitFor(() => expect(el('estado-sinais').textContent).toContain('Pronto'))
      expect(el('orientacao-visualizacao').textContent).toContain('Obrigado → “obrigado”')

      camera([{ pausa: 300 }, { sinal: 'tchau', opcoes: { semente: 501 } }, { pausa: 700 }, { sinal: 'obrigado', opcoes: { semente: 502 } }, { pausa: 700 }])
      expect(el('frase-acumulada').textContent).toBe('tchau obrigado')
      expect(el('sinal-reconhecido').textContent).toBe('Obrigado → “obrigado”')

      modo('teste')
      camera([{ sinal: 'nao', opcoes: { semente: 503 } }, { pausa: 700 }])
      expect(el('frase-acumulada').textContent).toBe('tchau obrigado')
      expect(el('estado-sinais').textContent).toContain('teste')

      modo('uso')
      el('tipo-sinais').checked = false
      el('tipo-gestos').checked = true
      el('tipo-gestos').dispatchEvent(new Event('change'))
      expect(mocks.usarPose).toHaveBeenLastCalledWith(false)
      expect(el('gesto-previsto').hidden).toBe(false)
      expect(el('estado-sinais').hidden).toBe(true)
      frames(parametros.quadrosSeguidos)
      expect(el('frase-acumulada').textContent).toBe('tchau obrigado aberta')
    } finally {
      vi.restoreAllMocks()
    }
  })
})
