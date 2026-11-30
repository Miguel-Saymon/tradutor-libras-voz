# Roteiro de apresentação — cerca de 3 minutos

Use somente **bom dia**, **tudo bem?**, **mão aberta**, **punho fechado** e **indicador para cima**. As palavras configuradas para os gestos são **aberta**, **fechado** e **apontando**. São associações do demo, não uma tradução geral de Libras.

## Preparação fora do cronômetro

Com as áreas separadas, faça a preparação técnica pela aba **Organização** (senha `admin`). Para este roteiro que mostra a glosa, use **Organização → Voz e sinalização** em Voz → Libras. Para Libras → Voz, use a **Visualização** padrão; o modo Usar já está ativo. Os ajustes em memória da organização não são compartilhados entre páginas: salve base/parâmetros no projeto antes do ensaio. A tela de entrada para o público permanece Visualização.

- Complete o [checklist pré-apresentação](checklist-pre-apresentacao.md) no aparelho e na rede que serão usados.
- Deixe três abas abertas: Voz → Libras normal; Libras → Voz; Voz → Libras com `?avatar=falha`. Deixe a gravação de reserva aberta em um reprodutor local, pausada.
- Ensaie as duas frases e os três gestos. Carregue o avatar uma vez e teste câmera e áudio antes da plateia chegar. Ao trocar de aba, a câmera é pausada; inicie-a novamente no momento indicado.
- Use a mão **direita**, a mesma da base atual. Confirme o modo **Usar**, a frase vazia e os parâmetros já calibrados. Não faça coleta, avaliação ou ajuste de parâmetros durante os três minutos.
- Em uma apresentação sem internet, execute `npm run apresentar` antes de começar e use os atalhos desde o início. A tradução didática, os sinais locais e os vídeos não precisam de um serviço remoto; a captura de fala pode precisar.
- A tabela abaixo é um roteiro, não um registro de testes bem-sucedidos nos aparelhos. Confirme antes a qualidade dos sinais com alguém que saiba Libras.

## Cronograma e fala sugerida

| Tempo | Ação na tela / demonstração | O que dizer |
| --- | --- | --- |
| 0:00–0:20 | Mostre Voz → Libras, sem iniciar a captura enquanto explica. | “Este é um protótipo com duas direções. Primeiro, uma frase em português passa por regras didáticas e chega ao avatar do VLibras. Depois, três formas de mão do nosso demo formam um texto que pode ser falado.” |
| 0:20–0:45 | Clique **Falar**, aguarde “Ouvindo” e diga somente **“bom dia”**. Encerre a captura se necessário e espere o sinal terminar. Sem internet, clique no atalho **bom dia**. | Durante a captura, diga apenas “bom dia”. Depois: “Aqui aparecem o texto reconhecido, BOM-DIA na glosa e a sinalização do avatar.” |
| 0:45–1:10 | Clique no atalho **tudo bem?** e aguarde a conclusão. A tela mostra texto “tudo bem” e glosa TUDO-BEM. | “Os atalhos passam pelo mesmo fluxo da entrada de voz. Agora usamos ‘tudo bem?’. O texto normalizado aparece sem pontuação, enquanto a expressão do demo mantém sua glosa.” |
| 1:10–1:25 | Aponte a glosa, sem enviar outra frase. | “Essas regras são didáticas. A glosa escrita não representa expressão facial nem uso do espaço. Esta demonstração não substitui uma pessoa intérprete.” |
| 1:25–1:40 | Troque para Libras → Voz, confirme **Usar** e clique **Iniciar câmera**. Posicione a mão direita inteira, com luz frontal. | “Na outra direção, o sistema acompanha os pontos da mão. Vamos usar somente três formas já preparadas na base.” |
| 1:40–2:10 | Mostre **mão aberta** até entrar “aberta”; depois **punho fechado** até “fechado”; depois **indicador para cima** até “apontando”. Segure cada pose até a aceitação; não agite a mão. Retire-a ao terminar. | “Mão aberta: ‘aberta’. Punho fechado: ‘fechado’. Indicador para cima: ‘apontando’. Só a previsão estável entra na frase; manter a mesma pose não deve repetir a palavra.” |
| 2:10–2:30 | Confira “aberta fechado apontando”, clique **Falar frase** e deixe o áudio terminar. Com a mão fora da câmera, clique **Limpar frase**. | “As palavras ficam acumuladas aqui. Este botão lê o texto em português. E este limpa a frase para uma nova demonstração.” Não fale por cima da síntese. |
| 2:30–2:50 | Abra a aba de reserva já preparada com `?avatar=falha`, clique **bom dia** e deixe o MP4 terminar (aproximadamente 11 segundos). | “Se o avatar falhar, há vídeos de reserva para estas frases. O aviso identifica quando estamos usando essa alternativa.” |
| 2:50–3:00 | Encerre com a tela parada. | “Mostramos duas frases e três formas de mão. A validação continua com pessoas e aparelhos reais.” |

Se o primeiro avatar ainda estiver carregando, use esse intervalo para explicar as três camadas. Não dispare vários cliques para acelerar: há uma fila.

## Contingência sem ultrapassar o tempo

**Limite de improviso: cerca de cinco segundos por falha.** Não tente corrigir rede, instalar vozes nem coletar exemplos na frente da plateia.

| Falha | Ação imediata | Fala sugerida |
| --- | --- | --- |
| Microfone não reconhece | Cancele/pare a captura e clique em **bom dia**. Se o atalho não for conveniente, digite exatamente “bom dia” ou “tudo bem?” e use **Enviar frase**. | “A captura de áudio depende do navegador. Vou inserir a mesma frase para seguir com o fluxo.” |
| Avatar não carrega ou não termina | Troque para a aba local com `?avatar=falha` e use o atalho. Não espere os limites internos de até 90 segundos durante a apresentação. | “Vou usar o vídeo de reserva desta frase.” |
| Internet cai no site publicado | Abra a aba do servidor local já iniciado. Use digitação/atalhos; para entrar diretamente na reserva, use a URL com `?avatar=falha`. | “A cópia local mantém os recursos preparados para o demo.” |
| Câmera, pontos ou reconhecimento dos três gestos não funcionam | Faça apenas uma correção de enquadramento/luz. Persistindo, exiba o trecho correspondente da gravação local. Não apresente uma previsão errada como acerto. | “Neste aparelho a captura não ficou estável. Este trecho gravado mostra a execução que ensaiamos.” |
| Síntese não fala | Mantenha a frase visível; leia-a em voz alta ou mostre o trecho gravado com áudio. | “O texto foi formado, mas a voz deste aparelho não respondeu. A frase é ‘aberta fechado apontando’.” |
| Servidor, navegador ou interface falham | Reproduza a gravação completa localmente, explicitando que é uma gravação. Use-a **em substituição**, não como mais três minutos depois do demo. | “Vou mostrar a gravação da execução preparada para manter a demonstração.” |

O vídeo de reserva de um sinal e a **gravação completa do demo** são coisas diferentes. Os MP4 dos sinais já estão no projeto; a gravação completa precisa ser feita previamente conforme o checklist. Não há um gravador novo no aplicativo.

