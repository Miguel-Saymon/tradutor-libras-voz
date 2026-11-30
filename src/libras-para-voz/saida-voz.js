/** A política de exigir voz pt-BR vale só nesta tela; o contrato compartilhado permanece intacto. */
function disponibilidade() {
  const synth = globalThis.speechSynthesis
  if (!synth || typeof synth.speak !== 'function' || typeof globalThis.SpeechSynthesisUtterance !== 'function') {
    return { disponivel: false, mensagem: 'Síntese de voz indisponível neste navegador. A frase continua visível.' }
  }
  try {
    const temVoz = synth.getVoices().some(voz => voz.lang.toLowerCase() === 'pt-br')
    if (!temVoz) return { disponivel: false, mensagem: 'Nenhuma voz pt-BR disponível no momento. Ative uma voz em português do Brasil no aparelho; a frase continua visível.' }
    return { disponivel: true, mensagem: '' }
  } catch {
    return { disponivel: false, mensagem: 'Não foi possível consultar as vozes do aparelho. A frase continua visível.' }
  }
}

export function criarSaidaVoz({ lerTexto, falarTexto, aoEstado }) {
  const synth = globalThis.speechSynthesis
  let atual = null
  let mensagem = ''
  let encerrado = false

  function atualizar() {
    if (encerrado) return
    const voz = disponibilidade()
    aoEstado({
      podeFalar: voz.disponivel && Boolean(lerTexto()) && !atual,
      falando: Boolean(atual),
      mensagem: voz.disponivel ? mensagem || 'Voz pt-BR disponível. Use Falar frase quando terminar.' : voz.mensagem,
    })
  }

  function falar() {
    if (encerrado || atual) return
    mensagem = ''
    if (!lerTexto() || !disponibilidade().disponivel) { atualizar(); return }
    try {
      const fala = falarTexto()
      if (!fala) throw new Error('A síntese não iniciou.')
      atual = fala
      mensagem = 'Preparando a fala…'
      fala.onstart = () => {
        if (atual !== fala) return
        mensagem = `Falando: ${fala.text}`
        atualizar()
      }
      fala.onend = () => concluir(fala, 'Frase falada. O texto foi mantido.')
      fala.onerror = () => concluir(fala, 'Não foi possível falar a frase. Confira o áudio e a voz pt-BR do aparelho e tente novamente. O texto foi mantido.')
    } catch {
      atual = null
      mensagem = 'Não foi possível iniciar a fala. A frase continua visível; tente novamente.'
    }
    atualizar()
  }

  function concluir(fala, texto) {
    if (encerrado || atual !== fala) return
    atual = null
    fala.onstart = fala.onend = fala.onerror = null
    mensagem = texto
    atualizar()
  }

  function cancelar(texto = '') {
    const anterior = atual
    atual = null
    if (anterior) {
      anterior.onstart = anterior.onend = anterior.onerror = null
      try { synth?.cancel() } catch { /* O texto permanece disponível mesmo se o cancelamento falhar. */ }
    }
    mensagem = texto
    atualizar()
  }

  // A lista pode chegar depois de a página abrir; não depende de um recarregamento.
  function vozesAlteradas() { atualizar() }
  synth?.addEventListener?.('voiceschanged', vozesAlteradas)
  atualizar()
  return {
    atualizar, falar, cancelar,
    destruir() {
      cancelar()
      encerrado = true
      synth?.removeEventListener?.('voiceschanged', vozesAlteradas)
    },
  }
}
