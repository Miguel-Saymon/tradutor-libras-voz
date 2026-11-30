import { validarParametros } from './configuracao.js'
import { sugerirLimiar } from './knn.js'

export function criarAjustes(parametros, aoAlterar, raiz = document) {
  const el = id => raiz.querySelector('#' + id)
  const campos = { k: 'k-vizinhos', quadrosSeguidos: 'quadros-estaveis', confiancaMinima: 'confianca-minima',
    distanciaMaxima: 'distancia-maxima', proporcaoMinimaVotos: 'voto-minimo' }
  let sugestao = null, automatico = parametros.distanciaMaxima === null
  function renderizar() {
    for (const [nome, id] of Object.entries(campos)) el(id).value = parametros[nome] === null ? '' : String(parametros[nome])
    el('parametros-estabilidade').textContent = `k = ${parametros.k}; ${parametros.quadrosSeguidos} quadros; confiança mínima ${Math.round(parametros.confiancaMinima * 100)}%; distância máxima ${parametros.distanciaMaxima ?? 'aguardando base'}; voto mínimo ${Math.round(parametros.proporcaoMinimaVotos * 100)}%; intervalo ${parametros.intervaloRepeticaoMs} ms.`
    el('parametros-copiaveis').value = 'export const CONFIGURACAO_RECONHECIMENTO = Object.freeze(' + JSON.stringify(parametros, null, 2) + ')'
  }
  for (const [nome, id] of Object.entries(campos)) el(id).addEventListener('input', () => {
    try {
      if (el(id).value.trim() === '') throw new Error('Preencha o campo para aplicar. O último valor válido continua em uso.')
      const novo = validarParametros({ ...parametros, [nome]: Number(el(id).value) })
      if (novo[nome] === parametros[nome]) return
      Object.assign(parametros, novo)
      if (nome === 'distanciaMaxima') automatico = false
      aoAlterar()
      renderizar()
      el('estado-parametros').textContent = 'Parâmetros aplicados. Filtro reiniciado; frase preservada. Inicie uma nova tentativa de avaliação.'
    } catch (erro) { el('estado-parametros').textContent = erro.message }
  })
  el('usar-limiar-sugerido').addEventListener('click', () => {
    if (sugestao?.distanciaMaxima == null) return
    parametros.distanciaMaxima = sugestao.distanciaMaxima; automatico = true
    aoAlterar(); renderizar()
    el('estado-parametros').textContent = 'Sugestão aplicada. Calibre com tentativas novas nos dois aparelhos.'
  })
  el('copiar-parametros').addEventListener('click', async () => {
    renderizar()
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Sem clipboard')
      await navigator.clipboard.writeText(el('parametros-copiaveis').value)
      el('estado-parametros').textContent = 'Copiado. Substitua a constante em src/libras-para-voz/configuracao.js e publique novamente.'
    } catch {
      el('parametros-copiaveis').focus(); el('parametros-copiaveis').select()
      el('estado-parametros').textContent = 'Cópia automática indisponível. Copie o texto selecionado abaixo.'
    }
  })
  renderizar()
  return { definirBase(base, config) {
    sugestao = sugerirLimiar(base.exemplos, config.gestos.map(g => g.id))
    if (automatico) parametros.distanciaMaxima = sugestao.distanciaMaxima
    el('usar-limiar-sugerido').disabled = sugestao.distanciaMaxima === null
    el('sugestao-distancia').textContent = sugestao.distanciaMaxima === null
      ? 'Sem sugestão: cada gesto precisa de pelo menos dois vetores distintos. Colete mais exemplos ou informe um limite manual. Sem limite definido, as previsões ficam bloqueadas.'
      : `Sugestão: ${sugestao.distanciaMaxima}. Maior P95 entre classes × 1,5; vizinho distinto da mesma classe, até 200 amostras por classe. ${sugestao.classes.map(c => c.gesto + ': ' + c.distintos + ' distintos, P95 ' + c.p95?.toFixed(4)).join('; ')}. Não garante rejeição de formas novas.`
    aoAlterar(); renderizar()
  } }
}
