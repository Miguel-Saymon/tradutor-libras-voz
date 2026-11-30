import { EVENTOS, ouvir } from '../comum/contrato.js'
import { criarAvatar } from './vlibras.js'
import { criarPlanoB } from './videos.js'
import { paraGlosa, glosaParaTela, glosaParaVLibras } from './glosa.js'

const area = document.querySelector('#avatar-vlibras')
const legenda = document.querySelector('#legenda-sinal')
const aviso = document.querySelector('#aviso-avatar')
const repetir = document.querySelector('#repetir-sinal')
const painelGlosa = document.querySelector('#glosa')
// Gancho de aceite: força o mesmo caminho de reserva de uma falha real,
// sem inicializar Unity/WebGL. Remova o parâmetro e recarregue para usar VLibras.
const simularFalha = new URLSearchParams(globalThis.location?.search || '').get('avatar') === 'falha'
const fila = []
let avatar
let planoB
let ultimo = ''
let executando = false
let geracao = 0

async function enviar(texto) {
  const itens = paraGlosa(texto)
  painelGlosa.textContent = glosaParaTela(itens) || 'Sem itens após aplicar as regras.'
  const glosa = glosaParaVLibras(itens)
  if (planoB) return planoB(texto)
  fila.push({ texto, glosa })
  if (executando) return
  executando = true
  repetir.disabled = true
  const sessao = geracao
  while (fila.length && geracao === sessao) {
    const { texto: frase, glosa } = fila.shift()
    if (!glosa) {
      ultimo = ''
      legenda.textContent = 'Sem sequência de sinais para esta entrada.'
      continue
    }
    try {
      if (simularFalha) throw new Error('Falha do avatar simulada para aceite.')
      aviso.textContent = avatar ? '' : 'Carregando o avatar VLibras…'
      avatar ??= criarAvatar(area)
      legenda.textContent = frase
      await avatar.sinalizar(glosa)
      if (geracao !== sessao) return
      aviso.textContent = ''
      ultimo = frase
    } catch {
      if (geracao !== sessao) return
      avatar?.fechar()
      avatar = null
      area.hidden = true
      aviso.textContent = 'usando vídeos de reserva'
      planoB = criarPlanoB()
      planoB(frase)
      for (const proxima of fila.splice(0)) planoB(proxima.texto)
    }
  }
  executando = false
  if (!planoB) repetir.disabled = !ultimo
}

ouvir(EVENTOS.TEXTO_RECONHECIDO, ({ texto }) => enviar(texto))
repetir.addEventListener('click', () => {
  if (!planoB && ultimo) enviar(ultimo)
})
window.addEventListener('pagehide', () => {
  geracao++
  fila.length = 0
  avatar?.fechar()
  avatar = null
  ultimo = ''
  executando = false
  repetir.disabled = true
})
