import { describe, expect, it } from 'vitest'
import { criarFluxoGestos } from './fluxo.js'
import { CONFIGURACAO_RECONHECIMENTO } from './configuracao.js'
import { EVENTO_FRASE_ALTERADA } from './frase.js'
import { ouvir } from '../comum/contrato.js'
import config from '../../public/gestos-config.json'

const parametros = { ...CONFIGURACAO_RECONHECIMENTO, quadrosSeguidos: 3 }
const previsao = { gesto: 'mao-aberta', confianca: 1 }
function criar() { const f = criarFluxoGestos(config, parametros); f.definirModo('uso'); return f }
function quadros(f, n, inicio = 0, p = previsao) { for (let i = 0; i < n; i++) f.receber(p, inicio + i * 33) }

describe('fluxo usado pela tela', () => {
  it('adiciona uma vez pelo filtro e publica a frase pelo barramento', () => {
    const f = criar(), textos = []
    const remover = ouvir(EVENTO_FRASE_ALTERADA, e => textos.push(e.texto))
    try {
      quadros(f, 100)
      expect(f.texto()).toBe('aberta')
      expect(textos).toEqual(['aberta'])
    } finally { remover() }
  })
  it('perder a mão zera contagem e trava sem apagar a frase', () => {
    const f = criar()
    quadros(f, 2)
    f.receber(null, 70)
    quadros(f, 2, 100)
    expect(f.texto()).toBe('')
    f.receber(previsao, 166)
    f.receber(null, 200)
    quadros(f, 3, 230)
    expect(f.texto()).toBe('aberta aberta')
  })
  it('parar/reiniciar descarta a sequência parcial e conserva texto aceito', () => {
    const f = criar()
    quadros(f, 3)
    f.reiniciar()
    expect(f.estado().quadros).toBe(0)
    expect(f.texto()).toBe('aberta')
    quadros(f, 2, 100)
    expect(f.texto()).toBe('aberta')
    f.receber(previsao, 166)
    expect(f.texto()).toBe('aberta aberta')
  })
  it('coleta não filtra e teste não acrescenta palavras; toda troca reinicia', () => {
    const f = criar()
    quadros(f, 2)
    for (const modo of ['teste', 'coleta']) {
      f.definirModo(modo)
      expect(f.estado().quadros).toBe(0)
      quadros(f, 20, 100)
      expect(f.texto()).toBe('')
    }
    f.definirModo('uso')
    quadros(f, 2, 1000)
    expect(f.texto()).toBe('')
    f.receber(previsao, 1066)
    expect(f.texto()).toBe('aberta')
  })
  it('limpar esvazia a frase e remove contagem, intervalo e travas', () => {
    const f = criar()
    quadros(f, 3)
    f.limpar()
    expect(f.texto()).toBe('')
    expect(f.estado().quadros).toBe(0)
    quadros(f, 2, 100)
    expect(f.texto()).toBe('')
    f.receber(previsao, 166)
    expect(f.texto()).toBe('aberta')
  })
  it('respeita confiança e quadros configurados, rejeitando modo inválido', () => {
    const f = criar()
    quadros(f, 20, 0, { ...previsao, confianca: 0.2 })
    expect(f.texto()).toBe('')
    expect(() => f.definirModo('outro')).toThrow()
  })
  it('transições curtas e rejeições quebram a sequência sem gerar palavras ou duplicar', () => {
    const f = criar(), outro = { gesto: 'punho-fechado', confianca: 1 }
    quadros(f, 3)
    quadros(f, 2, 100, outro)
    quadros(f, 3, 200, { gesto: 'desconhecido', confianca: 1 })
    quadros(f, 3, 300)
    expect(f.texto()).toBe('aberta')
    quadros(f, 3, 500, outro)
    expect(f.texto()).toBe('aberta fechado')
  })
  it('ajustar os parâmetros exige uma sequência nova e preserva a frase', () => {
    const f = criar()
    quadros(f, 3)
    f.configurar({ ...parametros, quadrosSeguidos: 5 })
    expect(f.estado()).toMatchObject({ quadros: 0, necessarios: 5 })
    quadros(f, 4, 100)
    expect(f.texto()).toBe('aberta')
    quadros(f, 1, 300)
    expect(f.texto()).toBe('aberta aberta')
  })
  it('avaliação aceita pelo barramento, mas não modifica a frase', () => {
    const f = criar(); f.definirModo('avaliacao')
    quadros(f, 3)
    expect(f.estado().quadros).toBe(3)
    expect(f.texto()).toBe('')
  })
  it('sinais com movimento entram na mesma frase, só no modo Usar', () => {
    const f = criar()
    expect(f.adicionarSinal('tchau')).toBeNull() // ainda não cadastrado
    f.incluirSinais([{ id: 'tchau', palavra: 'tchau' }, { id: 'nao', palavra: 'não' }])
    quadros(f, 3)
    expect(f.adicionarSinal('tchau')).toBe('tchau')
    expect(f.texto()).toBe('aberta tchau')
    for (const modo of ['teste', 'coleta', 'avaliacao']) {
      f.definirModo(modo)
      expect(f.adicionarSinal('nao')).toBeNull()
    }
    f.definirModo('uso')
    expect(f.adicionarSinal('nao')).toBe('não')
    expect(f.modo()).toBe('uso')
    expect(f.texto()).toBe('aberta tchau não')
  })
})
