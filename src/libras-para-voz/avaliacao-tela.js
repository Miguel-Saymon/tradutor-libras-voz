import { criarAvaliacao, FORMAS_DESCONHECIDAS, resultadosDoContexto, resumirAvaliacao } from './avaliacao.js'

export function criarTelaAvaliacao({ raiz = document, obterParametros, reiniciarFiltro }) {
  const el = id => raiz.querySelector('#' + id)
  const avaliacao = criarAvaliacao()
  let config = null, base = null, casoAtivo = null, modo = 'uso'
  const casos = [], linhas = new Map()
  const contexto = () => ({ aparelho: el('aparelho-avaliacao').value, parametros: obterParametros(), base })
  const nome = id => config?.gestos.find(g => g.id === id)?.nome || (id === 'desconhecido' ? 'Sem aceitação' : id)
  const mensagem = texto => { el('estado-avaliacao').textContent = texto }
  function cancelar(texto = 'Tentativa cancelada. Inicie outra com as condições atuais.') {
    const existia = avaliacao.ativa()
    avaliacao.cancelar(); casoAtivo = null
    if (existia) mensagem(texto)
    atualizar()
  }
  function atualizar() {
    if (!config) return
    const resultados = resultadosDoContexto(avaliacao.resultados(), contexto())
    const { totais, matriz } = resumirAvaliacao(resultados, config.gestos.map(g => g.id))
    for (const caso of casos) {
      const linha = linhas.get(caso.alvo), total = totais[caso.alvo] || { tentativas: 0, acertos: 0 }
      linha.contagem.textContent = total.tentativas ? `${total.acertos}/${total.tentativas} (${Math.round(total.acertos / total.tentativas * 100)}%)` : '0/0'
      linha.meta.textContent = total.tentativas < 10 ? `Faltam ${10 - total.tentativas}` :
        total.acertos / total.tentativas >= (caso.tipo === 'gesto' ? .8 : .9) ? 'Meta atingida' : 'Ajustar e repetir'
      linha.iniciar.disabled = modo !== 'avaliacao' || !base || avaliacao.ativa()
      linha.registrar.disabled = casoAtivo !== caso.alvo
    }
    el('cancelar-tentativa').disabled = !avaliacao.ativa()
    el('exportar-avaliacao').disabled = !avaliacao.resultados().length
    const tabela = el('matriz-confusao')
    tabela.replaceChildren()
    const cabecalho = document.createElement('tr')
    for (const texto of ['Real ↓ / Aceito →', ...Object.keys(matriz).map(nome)]) {
      const th = document.createElement('th'); th.textContent = texto; th.scope = 'col'; cabecalho.append(th)
    }
    const thead = document.createElement('thead'); thead.append(cabecalho); tabela.append(thead)
    const corpo = document.createElement('tbody')
    for (const [id, colunas] of Object.entries(matriz)) {
      const tr = document.createElement('tr'), th = document.createElement('th')
      th.textContent = id === 'desconhecido' ? 'Formas desconhecidas' : nome(id); th.scope = 'row'; tr.append(th)
      for (const valor of Object.values(colunas)) { const td = document.createElement('td'); td.textContent = String(valor); tr.append(td) }
      corpo.append(tr)
    }
    tabela.append(corpo)
  }
  function configurar(nova) {
    config = nova
    for (const g of config.gestos) casos.push({ tipo: 'gesto', alvo: g.id, esperado: [g.id], nome: g.nome })
    for (const g of FORMAS_DESCONHECIDAS) casos.push({ tipo: 'desconhecido', alvo: g.id, esperado: [], nome: g.nome })
    for (const de of config.gestos) for (const para of config.gestos) if (de.id !== para.id) {
      casos.push({ tipo: 'transicao', alvo: de.id + '>' + para.id, esperado: [de.id, para.id], nome: de.nome + ' → ' + para.nome })
    }
    for (const caso of casos) {
      const tr = document.createElement('tr'), titulo = document.createElement('th')
      titulo.textContent = caso.nome; titulo.scope = 'row'
      const contagem = document.createElement('td'), meta = document.createElement('td'), acoes = document.createElement('td')
      const iniciar = document.createElement('button'), registrar = document.createElement('button')
      iniciar.type = registrar.type = 'button'; iniciar.textContent = 'Iniciar'; registrar.textContent = 'Registrar tentativa'
      iniciar.setAttribute('aria-label', 'Iniciar tentativa: ' + caso.nome)
      registrar.setAttribute('aria-label', 'Registrar tentativa: ' + caso.nome)
      iniciar.addEventListener('click', () => {
        if (iniciar.disabled) return
        reiniciarFiltro()
        avaliacao.iniciar(caso, contexto()); casoAtivo = caso.alvo
        mensagem(caso.tipo === 'transicao'
          ? 'Mantenha o primeiro gesto até ser aceito, mude diretamente para o segundo sem retirar a mão e mantenha até ser aceito. Depois registre.'
          : 'Faça a forma indicada por pelo menos 2 segundos. Registre também quando a previsão estiver errada ou nenhuma palavra for aceita.')
        el('sequencia-avaliacao').textContent = 'Nenhuma aceitação nesta tentativa.'
        atualizar()
      })
      registrar.addEventListener('click', () => {
        if (registrar.disabled) return
        try {
          const r = avaliacao.registrar(); casoAtivo = null
          mensagem(r.acerto ? 'Tentativa registrada: acerto.' : 'Tentativa registrada: erro (inclui palavra extra, repetição ou gesto não aceito).')
          atualizar()
        } catch (erro) { mensagem(erro.message) }
      })
      acoes.append(iniciar, registrar); tr.append(titulo, contagem, meta, acoes)
      el(caso.tipo === 'transicao' ? 'tentativas-transicoes' : 'tentativas-gestos').append(tr)
      linhas.set(caso.alvo, { contagem, meta, iniciar, registrar })
    }
    atualizar()
  }
  el('aparelho-avaliacao').addEventListener('change', () => cancelar())
  el('cancelar-tentativa').addEventListener('click', () => cancelar())
  el('exportar-avaliacao').addEventListener('click', () => {
    const resultados = avaliacao.resultados()
    if (!resultados.length) return
    const dados = { versao: 1, observacao: 'Resultados de tentativas; sem imagens, vídeo ou vetores. Transições exigem a sequência exata. Não é validação clínica ou linguística.', resultados }
    const url = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a'); link.href = url; link.download = 'avaliacao-gestos.json'
    document.body.append(link); link.click(); link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    mensagem('Exportação solicitada: inclui todos os aparelhos, parâmetros e tentativas registradas nesta sessão.')
  })
  return { configurar, observar: avaliacao.observar, cancelar,
    definirModo(novo) { modo = novo; cancelar() },
    definirBase(nova) { base = nova; cancelar('Base alterada: inicie uma nova tentativa.') },
    aceitar(previsao) {
      avaliacao.aceitar(previsao)
      if (avaliacao.ativa()) {
        const atual = el('sequencia-avaliacao')
        atual.textContent = (atual.textContent === 'Nenhuma aceitação nesta tentativa.' ? '' : atual.textContent + ' → ') + nome(previsao.gesto)
      }
    },
  }
}
