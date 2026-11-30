import { criarCamera } from './camera.js'
import { criarColeta } from './coleta.js'
import { criarFluxoGestos } from './fluxo.js'
import { criarSaidaVoz } from './saida-voz.js'
import { CONFIGURACAO_RECONHECIMENTO } from './configuracao.js'
import { criarAjustes } from './ajustes.js'
import { criarTelaAvaliacao } from './avaliacao-tela.js'
import { EVENTOS, ouvir } from '../comum/contrato.js'
import { EVENTO_FRASE_ALTERADA } from './frase.js'

const fraseVisivel = document.querySelector('#frase-acumulada')
const falarFrase = document.querySelector('#falar-frase')
const limparFrase = document.querySelector('#limpar-frase')
const estadoFala = document.querySelector('#estado-fala')
const estabilidade = document.querySelector('#estado-estabilidade')
const modo = document.querySelector('#modo-gestos')
let fluxo = null
let configAtual = null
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
    document.querySelector('#orientacao-visualizacao').textContent = `Use a mão ${config.mao === 'Right' ? 'direita' : 'esquerda'}. ` +
      config.gestos.map(g => `${g.nome} → “${g.palavra}”`).join('; ') + '.'
    fluxo = criarFluxoGestos(config, parametros)
    avaliacao.configurar(config)
    limparFrase.disabled = false
  },
  aoModo(novo) {
    fluxo?.definirModo(novo); avaliacao.definirModo(novo)
    document.querySelector('#controles-gestos').scrollTop = 0
    document.querySelector('#bloco-gestos').setAttribute('data-modo', novo)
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
  saidaVoz.cancelar('Frase limpa. Faça um gesto estável para começar outra.')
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
    estado.textContent = 'Carregando o modelo de mãos…'
    // MediaPipe só é importado quando o usuário inicia esta tela.
    const { criarRastreador } = await import('./maos.js')
    if (atual !== sessao) return
    const novo = await criarRastreador(video, canvas, {
      aoResultado: resultado => { if (atual === sessao) coleta.atualizar(resultado) },
      aoMedir: dados => {
        if (atual !== sessao) return
        fps.textContent = String(dados.fps)
        maos.textContent = String(dados.maos)
      },
      aoErro: () => { if (atual === sessao) encerrar('O rastreamento foi interrompido. Tente iniciar novamente.') },
    })
    if (atual !== sessao) { novo.parar(); return }
    rastreador = novo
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
