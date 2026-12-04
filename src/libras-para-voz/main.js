import { criarCamera } from './camera.js'
import { criarColeta } from './coleta.js'
import { criarFluxoGestos } from './fluxo.js'
import { criarSaidaVoz } from './saida-voz.js'
import { CONFIGURACAO_RECONHECIMENTO } from './configuracao.js'
import { criarAjustes } from './ajustes.js'
import { criarTelaAvaliacao } from './avaliacao-tela.js'
import { EVENTOS, ouvir } from '../comum/contrato.js'
import { EVENTO_FRASE_ALTERADA } from './frase.js'
import { criarSinaisMovimento } from './sinais-movimento.js'

const fraseVisivel = document.querySelector('#frase-acumulada')
const falarFrase = document.querySelector('#falar-frase')
const limparFrase = document.querySelector('#limpar-frase')
const estadoFala = document.querySelector('#estado-fala')
const estabilidade = document.querySelector('#estado-estabilidade')
const modo = document.querySelector('#modo-gestos')
let fluxo = null
let configAtual = null

// Tipo de reconhecimento: gestos parados (coleta.js + filtro) ou sinais com movimento
// (sinais-movimento.js, por trecho). Os dois acrescentam palavras à mesma frase.
const tipoGestos = document.querySelector('#tipo-gestos')
const tipoSinais = document.querySelector('#tipo-sinais')
const gestoPrevisto = document.querySelector('#gesto-previsto')
const sinalReconhecido = document.querySelector('#sinal-reconhecido')
const estadoSinais = document.querySelector('#estado-sinais')
const orientacao = document.querySelector('#orientacao-visualizacao')
const dica = document.querySelector('#dica-reconhecimento')
const DICA_GESTOS = 'Mantenha a mão no enquadramento até a palavra aparecer. Retire a mão ou mude de gesto para continuar.'
const DICA_SINAIS = 'Enquadre do peito para cima. Levante as mãos, faça o sinal uma vez e abaixe as mãos até saírem da câmera. A palavra aparece quando as mãos saem.'
let tipo = 'gestos'
let orientacaoGestos = ''

const sinais = criarSinaisMovimento({
  aoEstado: ({ mensagem }) => { if (tipo === 'sinais') estadoSinais.textContent = mensagem },
  aoSinal: resultado => {
    if (tipo !== 'sinais') return
    if (!resultado.aceito) {
      const porque = {
        distancia: 'ficou longe dos exemplos',
        confianca: 'os exemplos mais parecidos não concordaram',
        movimento: 'a mão quase não se mexeu',
      }[resultado.motivo]
      sinalReconhecido.textContent = 'Sinal não reconhecido'
      estadoSinais.textContent = `Parecido com ${resultado.nome}, mas ${porque}. Tente de novo.`
      return
    }
    sinalReconhecido.textContent = `${resultado.nome} → “${resultado.palavra}”`
    if (!fluxo?.adicionarSinal(resultado.sinal)) {
      estadoSinais.textContent = `Sinal reconhecido no teste: ${resultado.nome}. A frase não foi alterada.`
    }
  },
})

function orientacaoSinais() {
  const lista = sinais.sinais()
  return lista.length ? `Use uma ou as duas mãos, como no sinal. ${lista.map(s => `${s.nome} → “${s.palavra}”`).join('; ')}.` : ''
}

function avisarModoSinais() {
  if (tipo === 'sinais' && !['uso', 'teste'].includes(modo.value)) {
    estadoSinais.textContent = 'A coleta e a avaliação dos sinais com movimento ficam no Laboratório de sinais.'
  }
}

async function definirTipo(novo) {
  if (novo === tipo) return
  tipo = novo
  const comSinais = tipo === 'sinais'
  coleta.limpar('tipo') // zera o filtro dos gestos parados e o temporizador de quadros
  sinais.reiniciar()
  // A pose (ombros e rosto) só roda com os sinais com movimento.
  rastreador?.usarPose(comSinais).catch(() => {
    if (tipo === 'sinais') sinalReconhecido.textContent = 'Não foi possível carregar o modelo do corpo.'
  })
  gestoPrevisto.hidden = comSinais
  sinalReconhecido.hidden = !comSinais
  estadoSinais.hidden = !comSinais
  dica.textContent = comSinais ? DICA_SINAIS : DICA_GESTOS
  orientacao.textContent = comSinais ? orientacaoSinais() : orientacaoGestos
  if (!comSinais) return
  sinalReconhecido.textContent = 'Preparando os sinais…'
  try {
    await sinais.carregar()
    if (tipo !== 'sinais') return
    fluxo?.incluirSinais(sinais.sinais())
    orientacao.textContent = orientacaoSinais()
    sinalReconhecido.textContent = 'Faça um sinal.'
    avisarModoSinais()
  } catch {
    if (tipo === 'sinais') sinalReconhecido.textContent = 'Sinais com movimento indisponíveis.'
  }
}

tipoGestos.addEventListener('change', () => { if (tipoGestos.checked) definirTipo('gestos') })
tipoSinais.addEventListener('change', () => { if (tipoSinais.checked) definirTipo('sinais') })
const parametros = { ...CONFIGURACAO_RECONHECIMENTO }
const avaliacao = criarTelaAvaliacao({
  obterParametros: () => ({ ...parametros }),
  reiniciarFiltro: () => coleta.limpar('tentativa'),
})
const ajustes = criarAjustes(parametros, () => {
  fluxo?.configurar(parametros)
  coleta.limpar('parametros')
  avaliacao.cancelar()
})

const saidaVoz = criarSaidaVoz({
  lerTexto: () => fluxo?.texto() || '',
  falarTexto: () => fluxo?.falar(),
  aoEstado: ({ podeFalar, mensagem }) => {
    falarFrase.disabled = !podeFalar
    estadoFala.textContent = mensagem
  },
})

// O barramento atualiza a interface; só fluxo.js acrescenta palavras à frase.
ouvir(EVENTO_FRASE_ALTERADA, ({ texto }) => {
  fraseVisivel.textContent = texto || 'Nenhuma palavra adicionada.'
  saidaVoz.atualizar()
})
ouvir(EVENTOS.GESTO_RECONHECIDO, aceito => {
  const { gesto } = aceito
  avaliacao.aceitar(aceito)
  const nome = configAtual?.gestos.find(g => g.id === gesto)?.nome || gesto
  estabilidade.textContent = modo.value === 'uso' ? `Gesto aceito: ${nome}.` : `Gesto estável no teste: ${nome}. A frase não foi alterada.`
})

const coleta = criarColeta(document, {
  parametros,
  aoConfigurar(config) {
    configAtual = config
    orientacaoGestos = `Use a mão ${config.mao === 'Right' ? 'direita' : 'esquerda'}. ` +
      config.gestos.map(g => `${g.nome} → “${g.palavra}”`).join('; ') + '.'
    if (tipo === 'gestos') orientacao.textContent = orientacaoGestos
    fluxo = criarFluxoGestos(config, parametros)
    fluxo.incluirSinais(sinais.sinais())
    avaliacao.configurar(config)
    limparFrase.disabled = false
  },
  aoModo(novo) {
    fluxo?.definirModo(novo); avaliacao.definirModo(novo)
    document.querySelector('#controles-gestos').scrollTop = 0
    document.querySelector('#bloco-gestos').setAttribute('data-modo', novo)
    if (tipo === 'sinais') { sinais.reiniciar(); avisarModoSinais() }
  },
  aoBase(base, config) {
    document.querySelector('#aviso-visualizacao').textContent = config.gestos.every(g => base.exemplos.some(e => e.gesto === g.id))
      ? '' : 'Os gestos ainda precisam de exemplos. Peça ao responsável para preparar a base na área Organização.'
    // Identificador da base no relatório, sem exportar os vetores de treinamento.
    let hash = 2166136261
    for (const letra of JSON.stringify(base)) hash = Math.imul(hash ^ letra.charCodeAt(0), 16777619)
    avaliacao.definirBase({ assinatura: (hash >>> 0).toString(16), exemplos: base.exemplos.length,
      porGesto: Object.fromEntries(config.gestos.map(g => [g.id, base.exemplos.filter(e => e.gesto === g.id).length])) })
    ajustes.definirBase(base, config)
  },
  aoReiniciar(motivo) {
    fluxo?.reiniciar()
    avaliacao.observar(null)
    if (motivo !== 'ausencia') avaliacao.cancelar()
    estabilidade.textContent = 'Aguardando novos quadros da mão.'
    if (motivo !== 'ausencia') saidaVoz.cancelar()
  },
  aoQuadro(previsao) {
    if (!fluxo) return
    avaliacao.observar(previsao)
    const aceito = fluxo.receber(previsao)
    if (aceito) return // O evento do filtro já apresentou a aceitação.
    const progresso = fluxo.estado()
    estabilidade.textContent = !previsao ? 'Aguardando uma previsão válida.'
      : previsao.gesto === 'desconhecido' ? 'Forma desconhecida: nenhuma palavra adicionada.'
      : !progresso.quadros ? 'Confiança insuficiente. Mantenha o gesto no enquadramento.'
      : progresso.quadros >= progresso.necessarios ? 'Gesto mantido. Faça outro gesto ou retire a mão para repetir.'
      : `Estabilizando: ${progresso.quadros} de ${progresso.necessarios} quadros.`
  },
})

coleta.pronto.then(() => {
  if (!configAtual) {
    document.querySelector('#orientacao-visualizacao').textContent = ''
    document.querySelector('#aviso-visualizacao').textContent = 'Não foi possível preparar os gestos. Recarregue a página ou peça ajuda ao responsável pela organização.'
  }
})

falarFrase.addEventListener('click', () => saidaVoz.falar())
limparFrase.addEventListener('click', () => {
  fluxo?.limpar()
  coleta.limpar('limpeza')
  sinais.reiniciar()
  saidaVoz.cancelar(tipo === 'sinais'
    ? 'Frase limpa. Faça um sinal para começar outra.'
    : 'Frase limpa. Faça um gesto estável para começar outra.')
})

const video = document.querySelector('#camera')
const canvas = document.querySelector('#pontos')
const iniciar = document.querySelector('#iniciar-camera')
const parar = document.querySelector('#parar-camera')
const estado = document.querySelector('#estado-camera')
const fps = document.querySelector('#fps')
const maos = document.querySelector('#quantidade-maos')
let rastreador = null
let sessao = 0
const camera = criarCamera(video, { aoEncerrar: () => encerrar('A câmera foi desconectada. Você pode tentar iniciar novamente.') })

function encerrar(mensagem = 'Câmera parada.') {
  sessao += 1
  rastreador?.parar()
  rastreador = null
  camera.parar()
  coleta.limpar('camera')
  sinais.reiniciar()
  fps.textContent = '0'
  maos.textContent = '0'
  iniciar.disabled = false
  parar.disabled = true
  estado.textContent = mensagem
}

function mensagemErro(erro) {
  if (erro.name === 'NotAllowedError') return 'Permita o uso da câmera nas configurações do navegador e tente novamente.'
  if (erro.name === 'NotFoundError') return 'Nenhuma câmera foi encontrada neste aparelho.'
  if (erro.name === 'NotReadableError') return 'Não foi possível abrir a câmera. Feche outros aplicativos que a estejam usando e tente novamente.'
  return erro.message || 'Não foi possível iniciar a câmera e o rastreamento.'
}

iniciar.addEventListener('click', async () => {
  const atual = ++sessao
  iniciar.disabled = true
  parar.disabled = false
  estado.textContent = 'Aguardando permissão da câmera…'
  let etapa = 'camera'
  try {
    if (!await camera.iniciar() || atual !== sessao) return
    etapa = 'modelo'
    estado.textContent = tipo === 'sinais' ? 'Carregando os modelos de mãos e corpo…' : 'Carregando o modelo de mãos…'
    // MediaPipe só é importado quando o usuário inicia esta tela. O mesmo rastreador
    // serve aos dois tipos; a pose só é ligada com os sinais com movimento.
    const { criarRastreadorCorpo } = await import('../laboratorio-sinais/rastreador-corpo.js')
    if (atual !== sessao) return
    const novo = await criarRastreadorCorpo(video, canvas, {
      pose: tipo === 'sinais',
      aoResultado: ({ maos: resultadoMaos, pose }) => {
        if (atual !== sessao) return
        if (tipo === 'gestos') { coleta.atualizar(resultadoMaos); return }
        // Sinais com movimento: só em Usar e Teste (coleta e avaliação ficam no laboratório).
        if (!['uso', 'teste'].includes(modo.value)) return
        sinais.atualizar({ maos: resultadoMaos, pose }, video.videoWidth && video.videoHeight ? video.videoWidth / video.videoHeight : 4 / 3)
      },
      aoMedir: dados => {
        if (atual !== sessao) return
        fps.textContent = String(dados.fps)
        maos.textContent = String(dados.maos)
      },
      aoErro: () => { if (atual === sessao) encerrar('O rastreamento foi interrompido. Tente iniciar novamente.') },
    })
    if (atual !== sessao) { novo.parar(); return }
    rastreador = novo
    // O tipo pode ter mudado enquanto os modelos carregavam.
    rastreador.usarPose(tipo === 'sinais').catch(() => {})
    rastreador.iniciar()
    estado.textContent = 'Câmera ativa. Mostre uma ou duas mãos dentro do enquadramento.'
  } catch (erro) {
    if (atual !== sessao) return
    encerrar(etapa === 'camera' ? mensagemErro(erro) : 'Não foi possível carregar o rastreador. Confira os arquivos locais em public/mediapipe e tente novamente.')
  }
})

parar.addEventListener('click', () => encerrar())
window.addEventListener('pagehide', () => encerrar())
document.addEventListener('visibilitychange', () => {
  if (document.hidden) encerrar('Câmera pausada ao sair da tela. Clique em Iniciar câmera para retomar.')
})
