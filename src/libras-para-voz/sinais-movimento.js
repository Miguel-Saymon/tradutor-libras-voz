import { validarBaseSinais, validarConfigSinais } from '../laboratorio-sinais/base.js'
import { calibrarLimiar, classificarTrecho, prepararModelos } from '../laboratorio-sinais/classificador.js'
import { quadroDaMao } from '../laboratorio-sinais/quadro.js'
import { criarSegmentador } from '../laboratorio-sinais/trecho.js'

/*
 * Sinais com movimento (Oi, Tchau, Sim, Não) na tela Libras → Voz.
 *
 * Usa os mesmos módulos e a mesma base do Laboratório de sinais
 * (public/sinais-config.json e public/sinais-exemplos.json), sem mexer nos
 * gestos parados. A base só é baixada quando carregar() é chamado, ou seja,
 * quando alguém escolhe "Sinais com movimento" na tela.
 *
 * Funções
 *   criarSinaisMovimento({ aoEstado, aoSinal, buscar?, raiz? })
 *   carregar() → Promise com a configuração. Baixa e prepara uma vez; se falhar,
 *     a próxima chamada tenta de novo.
 *   atualizar(resultado, proporcao, agora?) → uma vez por quadro da câmera, com o
 *     resultado do MediaPipe. Quando um trecho termina, classifica e chama aoSinal.
 *   reiniciar() → esquece o trecho atual (trocar de modo, parar a câmera).
 *   sinais() → lista { id, nome, palavra, ... } depois de carregar.
 *
 * Avisos
 *   aoEstado({ fase, mensagem }) com fase 'carregando' | 'erro' | 'aguardando' |
 *     'gravando' | 'esperando-saida'. A mensagem é para mostrar na tela.
 *   aoSinal({ sinal, nome, palavra, aceito, motivo, distancia, confianca, movimento })
 *     a cada trecho classificado, aceito ou não (motivo diz por que não foi).
 */

export function criarSinaisMovimento({
  aoEstado = () => {}, aoSinal = () => {},
  buscar = (...argumentos) => globalThis.fetch(...argumentos), raiz = import.meta.env.BASE_URL,
} = {}) {
  const segmentador = criarSegmentador()
  let carregamento = null, config = null, preparado = null, limiar = Infinity
  let vigia = null, ultimaMensagem = ''

  function avisar(fase, mensagem) {
    if (mensagem === ultimaMensagem) return
    ultimaMensagem = mensagem
    aoEstado({ fase, mensagem })
  }

  function mostrarFase() {
    if (!preparado) return
    const { fase, descarte } = segmentador.estado()
    const maximo = Math.round(segmentador.configuracao.duracaoMaximaMs / 1000)
    const mensagens = {
      gravando: 'Gravando o sinal… abaixe a mão quando terminar.',
      'esperando-saida': `Passou de ${maximo} segundos e foi descartado. Abaixe a mão para recomeçar.`,
      aguardando: descarte === 'curto'
        ? 'Movimento curto demais, descartado. Levante a mão, faça o sinal e abaixe.'
        : 'Pronto: levante a mão, faça o sinal e abaixe a mão.',
    }
    avisar(fase, mensagens[fase])
  }

  async function lerJson(nome) {
    const resposta = await buscar(`${raiz}${nome}`, { cache: 'no-store' })
    if (!resposta.ok) throw new Error(`${nome}: HTTP ${resposta.status}`)
    return resposta.json()
  }

  function carregar() {
    carregamento ??= (async () => {
      avisar('carregando', 'Carregando os sinais com movimento…')
      const novaConfig = validarConfigSinais(await lerJson('sinais-config.json'))
      const base = validarBaseSinais(await lerJson('sinais-exemplos.json'), novaConfig)
      const faltando = novaConfig.sinais.filter(s => !base.exemplos.some(e => e.sinal === s.id))
      if (faltando.length) throw new Error(`Faltam exemplos de: ${faltando.map(s => s.nome).join(', ')}.`)
      const novoPreparado = prepararModelos(base.exemplos)
      limiar = calibrarLimiar(novoPreparado)
      config = novaConfig
      preparado = novoPreparado
      segmentador.reiniciar()
      mostrarFase()
      return config
    })().catch(erro => {
      carregamento = null
      avisar('erro', `Não foi possível carregar os sinais com movimento. ${erro.message}`)
      throw erro
    })
    return carregamento
  }

  function concluir(trecho) {
    mostrarFase()
    if (!trecho || !preparado) return null
    const resultado = classificarTrecho(trecho.quadros, preparado, { limiar })
    const sinal = config.sinais.find(s => s.id === resultado.sinal)
    const completo = { ...resultado, nome: sinal.nome, palavra: sinal.palavra }
    aoSinal(completo)
    return completo
  }

  function atualizar(resultado, proporcao = 4 / 3, agora = performance.now()) {
    if (!preparado) return null
    const trecho = segmentador.atualizar(quadroDaMao(resultado, config.mao, proporcao), agora)
    // Se os quadros pararem de chegar (vídeo travado), o trecho termina mesmo assim.
    clearTimeout(vigia)
    vigia = setTimeout(() => concluir(segmentador.atualizar(null)), segmentador.configuracao.toleranciaAusenciaMs + 150)
    return concluir(trecho)
  }

  function reiniciar() {
    clearTimeout(vigia)
    segmentador.reiniciar()
    ultimaMensagem = '' // a tela pode ter escrito outra coisa; reenviar o estado atual
    mostrarFase()
  }

  return { carregar, atualizar, reiniciar, sinais: () => config?.sinais ?? [] }
}
