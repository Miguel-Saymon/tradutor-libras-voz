import { validarConfigSinais } from '../laboratorio-sinais/base.js'
import { compactarQuadros, validarBaseCorpo } from '../laboratorio-sinais/base-corpo.js'
import { lerCorpo } from '../laboratorio-sinais/corpo.js'
import { criarReconhecedorCorpo } from '../laboratorio-sinais/reconhecedor-corpo.js'
import { criarSegmentador } from '../laboratorio-sinais/trecho.js'

/*
 * Sinais com movimento na tela Libras → Voz: os 10 sinais com as duas mãos e o
 * corpo (oi, tchau, sim, não, tudo bem, bom dia, boa tarde, boa noite, obrigado,
 * por favor).
 *
 * Usa os mesmos módulos e a mesma base do Laboratório de sinais
 * (public/sinais-duas-maos-config.json e public/sinais-duas-maos.json), sem mexer
 * nos gestos parados. A base só é baixada quando carregar() é chamado, ou seja,
 * quando alguém escolhe "Sinais com movimento" na tela.
 *
 * Funções
 *   criarSinaisMovimento({ aoEstado, aoSinal, buscar?, raiz? })
 *   carregar() → Promise com a configuração. Baixa e prepara uma vez; se falhar,
 *     a próxima chamada tenta de novo.
 *   atualizar({ maos, pose }, proporcao, agora?) → uma vez por quadro da câmera, com
 *     o resultado do rastreador de mãos e corpo. Quando um trecho termina (as mãos
 *     saem da câmera), classifica e chama aoSinal.
 *   reiniciar() → esquece o trecho atual (trocar de modo, parar a câmera).
 *   sinais() → lista { id, nome, palavra, ... } depois de carregar.
 *
 * Avisos
 *   aoEstado({ fase, mensagem }) com fase 'carregando' | 'erro' | 'aguardando' |
 *     'gravando' | 'esperando-saida'. A mensagem é para mostrar na tela.
 *   aoSinal({ sinal, nome, palavra, aceito, motivo, distancia, confianca, movimento,
 *     espelhada, duasMaos, semPose }) a cada trecho classificado, aceito ou não
 *     (motivo diz por que não foi).
 */

const ARQUIVO_CONFIG = 'sinais-duas-maos-config.json'
const ARQUIVO_BASE = 'sinais-duas-maos.json'

export function criarSinaisMovimento({
  aoEstado = () => {}, aoSinal = () => {},
  buscar = (...argumentos) => globalThis.fetch(...argumentos), raiz = import.meta.env.BASE_URL,
} = {}) {
  // Sinais em duas partes (bom dia, boa tarde, boa noite) são mais longos: até 6 s, como no laboratório.
  const segmentador = criarSegmentador({ duracaoMaximaMs: 6000 })
  let carregamento = null, config = null, reconhecedor = null
  let vigia = null, ultimaMensagem = '', proporcaoAtual = 4 / 3

  function avisar(fase, mensagem) {
    if (mensagem === ultimaMensagem) return
    ultimaMensagem = mensagem
    aoEstado({ fase, mensagem })
  }

  function mostrarFase() {
    if (!reconhecedor) return
    const { fase, descarte } = segmentador.estado()
    const maximo = Math.round(segmentador.configuracao.duracaoMaximaMs / 1000)
    const mensagens = {
      gravando: 'Gravando o sinal… abaixe as mãos quando terminar.',
      'esperando-saida': `Passou de ${maximo} segundos e foi descartado. Abaixe as mãos para recomeçar.`,
      aguardando: descarte === 'curto'
        ? 'Movimento curto demais, descartado. Levante as mãos, faça o sinal e abaixe.'
        : 'Pronto: levante as mãos, faça o sinal e abaixe as mãos.',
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
      const novaConfig = validarConfigSinais(await lerJson(ARQUIVO_CONFIG))
      const base = validarBaseCorpo(await lerJson(ARQUIVO_BASE), novaConfig)
      const faltando = novaConfig.sinais.filter(s => !base.exemplos.some(e => e.sinal === s.id))
      if (faltando.length) throw new Error(`Faltam exemplos de: ${faltando.map(s => s.nome).join(', ')}.`)
      reconhecedor = criarReconhecedorCorpo(base.exemplos, { mao: novaConfig.mao })
      config = novaConfig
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
    if (!trecho || !reconhecedor) return null
    const resultado = reconhecedor.classificar({ quadros: compactarQuadros(trecho.quadros), proporcao: proporcaoAtual })
    const sinal = config.sinais.find(s => s.id === resultado.sinal)
    const completo = { ...resultado, nome: sinal.nome, palavra: sinal.palavra }
    aoSinal(completo)
    return completo
  }

  function atualizar({ maos, pose } = {}, proporcao = 4 / 3, agora = performance.now()) {
    if (!reconhecedor) return null
    proporcaoAtual = proporcao
    const trecho = segmentador.atualizar(lerCorpo(maos, pose), agora)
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
