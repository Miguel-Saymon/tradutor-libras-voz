import { criarFiltroEstabilidade } from './suavizacao.js'
import { criarFrase } from './frase.js'
import { CONFIGURACAO_RECONHECIMENTO } from './configuracao.js'

/** Liga os módulos existentes. Somente receber(), uma vez por quadro, avança o filtro. */
export function criarFluxoGestos(config, parametros = CONFIGURACAO_RECONHECIMENTO) {
  const novoFiltro = p => criarFiltroEstabilidade({
    quadrosSeguidos: p.quadrosSeguidos,
    confiancaMinima: p.confiancaMinima,
    intervaloRepeticaoMs: p.intervaloRepeticaoMs,
    repetirSegurando: false,
  })
  let filtro = novoFiltro(parametros)
  const frase = criarFrase(config)
  let modo = 'coleta'

  function reiniciar() { filtro.reiniciar() }

  function definirModo(novo) {
    if (!['coleta', 'teste', 'uso', 'avaliacao'].includes(novo)) throw new Error('Modo de reconhecimento inválido.')
    modo = novo
    reiniciar()
  }

  function receber(previsao, agora) {
    if (modo === 'coleta' || !previsao) { reiniciar(); return null }
    // Rejeição quebra a sequência, mas preserva a trava do gesto já aceito.
    // Assim uma oscilação curta conhecida → desconhecida → conhecida não duplica.
    if (previsao.gesto === 'desconhecido') { filtro.atualizar(null, agora); return null }
    const aceito = filtro.atualizar(previsao, agora)
    // O filtro já emite GESTO_RECONHECIDO; não adicionar novamente pelo evento.
    if (aceito && modo === 'uso') frase.adicionar(aceito.gesto)
    return aceito
  }

  function limpar() { reiniciar(); frase.limpar() }

  // Sinais com movimento (sinais-movimento.js): já chegam decididos, sem o filtro de quadros.
  function incluirSinais(sinais) { frase.cadastrar(sinais) }
  function adicionarSinal(id) { return modo === 'uso' ? frase.adicionar(id) : null }

  function configurar(p) { filtro = novoFiltro(p) } // conserva a frase, exige sequência nova
  return {
    receber, definirModo, configurar, reiniciar, limpar, incluirSinais, adicionarSinal,
    estado: () => filtro.estado(), texto: frase.texto, falar: frase.falar, modo: () => modo,
  }
}
