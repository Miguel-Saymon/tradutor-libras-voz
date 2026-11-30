# Tradutor Libras ↔ Voz — protótipo acadêmico

Demonstração de dois fluxos: **português → glosa didática → avatar VLibras** e **classificação de formas de mão → frase → voz**. O nome das telas identifica as direções do protótipo; não significa tradução geral ou reconhecimento de toda a Libras.

A saída de voz está implementada: **Falar frase** lê o texto acumulado em pt-BR, quando a voz está disponível. **Limpar frase** apaga o texto e reinicia a detecção.

## Estado atual

| Direção | O que está implementado |
| --- | --- |
| Voz → Libras | Reconhecimento em pt-BR com parciais/finais, digitação e dez atalhos; normalização; glosa por regras; fila de sinalização no player local do VLibras; repetição; MP4 de reserva e simulação por `?avatar=falha`. |
| Libras → Voz | Câmera espelhada, MediaPipe com 21 pontos por mão e FPS; normalização; coleta/importação/exportação; KNN com rejeição de desconhecido; estabilidade; montagem da frase e síntese de voz. |
| Avaliação | Tentativas por aparelho, acertos, matriz de confusão, transições e exportação JSON. Controles de parâmetros com aplicação imediata e cópia da configuração. |
| Apresentação | Build/preview local em porta fixa, roteiro de três minutos, checklist e plano B. |

As alterações da entrega devem ser publicadas antes de avaliar o link do GitHub Pages. Um build local aprovado não prova que a versão publicada já foi atualizada.

## Visualização e organização

A primeira aba, **Visualização**, é sempre a entrada padrão, inclusive depois de usar a organização. Ela permite escolher Voz → Libras ou Libras → Voz. Não exige senha.

- **Voz → Libras:** microfone, digitação, atalhos, texto reconhecido e avatar/vídeo. A glosa continua sendo calculada, mas seu painel didático fica na organização.
- **Libras → Voz:** câmera, gesto reconhecido, frase acumulada, Falar frase e Limpar frase. O modo Usar é selecionado automaticamente. Pontos, FPS, confiança, coleta, avaliação e parâmetros ficam fora dessa visualização.
- **Organização:** abra a segunda aba e digite **`admin`**. O painel oferece Gestos de demonstração (coleta, teste, avaliação, ajustes e simulação de uso), Voz e sinalização (incluindo glosa) e o Laboratório de movimentos experimental. O laboratório possui 100 exemplos, 25 para cada classe oi, tchau, sim e não; isso não comprova precisão em pessoas novas.

A sessão usa `sessionStorage`, acompanha a navegação na mesma aba e é removida pelo botão **Sair**. Abertura direta de uma ferramenta organizacional sem sessão retorna ao formulário de acesso. A interface exige armazenamento do navegador para esse acesso. Exporte exemplos/resultados e copie parâmetros antes de navegar para outra página: os dados em memória de uma ferramenta não são transferidos automaticamente para a visualização nem salvos no servidor.

**Limite da senha:** trata-se de uma barreira de interface de um site estático, não autenticação segura. A senha está no código e os arquivos publicados continuam públicos. Não guardar dados confidenciais nessa área. Não há backend, contas de usuário ou novo serviço externo.

## Limitações e escopo

- **Vocabulário fechado:** o classificador reconhece somente as classes da base. A glosa usa um vocabulário didático limitado e soletra palavras não cobertas; isso não equivale a traduzir português livre. A reserva MP4 cobre apenas as frases de `frases.json`.
- **Glosa por regras didáticas:** omissões e conversões simples não representam a gramática completa da Libras, expressão facial nem uso do espaço.
- **Papel do VLibras nesta implementação:** o aplicativo gera a glosa e envia sua sequência ao comando `PlayerManager.playNow`. O player executa as animações. Não é correto afirmar que ele faz uma segunda tradução do texto original neste fluxo. Uma integração com o serviço de tradução do VLibras seria outro caminho, não implementado aqui.
- **Modo online de tradução não implementado:** não há chamada ao serviço remoto de tradução de português do VLibras nem uma alternância entre tradutores local/online. Isso não impede hospedar o site em HTTPS no GitHub Pages. Reconhecimento e síntese de voz podem usar serviços do navegador/sistema.
- **Somente formas de mão estáticas:** os três gestos de demonstração não cobrem sinais em movimento, expressão facial, postura corporal ou contexto linguístico. Iluminação ruim, enquadramento, distância, oclusões e mãos parecidas podem causar erros.
- **Rejeição não é garantia:** distância, voto mínimo e estabilidade reduzem aceitações indevidas, mas uma forma desconhecida ou transição lenta pode se parecer com uma classe conhecida. Confiança é a proporção de votos, não probabilidade calibrada de acerto.
- **Aparelhos reais:** testes automatizados verificam implementação e reprodução; microfone, som audível, precisão nos gestos e correção linguística exigem o aceite nos dispositivos e revisão por quem saiba Libras.

## Executar e apresentar

Requer Node.js **24 ou superior**. Instale as dependências antecipadamente com internet:

```sh
npm ci
npm test
npm run dev
```

Abra o endereço exibido pelo Vite no navegador, normalmente `http://localhost:5173/`. As três páginas da visualização são:

- `/` — início;
- `/src/voz-para-libras/`;
- `/src/libras-para-voz/`.

Organização: `/src/organizacao/`. As ferramentas das duas direções usam seus endereços existentes com `?area=organizacao`. O laboratório fica em `/src/laboratorio-sinais/` e exige a mesma sessão de organização. O build agora inclui cinco páginas HTML; todos esses endereços preservam o prefixo do GitHub Pages.

Para a apresentação local:

```sh
npm run apresentar
```

O comando compila com base `/` e inicia o preview em **http://127.0.0.1:4173/**. A porta é fixa; se estiver ocupada, o comando encerra com erro. Mantenha o terminal aberto e use Ctrl+C para encerrar. O comando não instala pacotes nem publica o site.

No celular, use o site atualizado em HTTPS. HTTP pelo IP do notebook não habilita câmera/microfone. O preview de apresentação usa loopback e não é exposto na rede. Para uma apresentação móvel offline, prepare previamente encaminhamento USB ou infraestrutura HTTPS local, conforme o [checklist](docs/checklist-pre-apresentacao.md). Não abra o HTML por `file://`.

## Voz → Libras

Microfone, campo de texto e atalhos passam pelo mesmo fluxo. O texto normalizado aparece na tela, a glosa didática é montada localmente e o avatar sinaliza em sequência. Para inspecionar a glosa na tela, entre em Organização → Voz e sinalização.

| Entrada do demo | Texto normalizado | Glosa na tela | Sequência enviada ao player |
| --- | --- | --- | --- |
| bom dia | bom dia | BOM-DIA | `BOM DIA` |
| tudo bem? | tudo bem | TUDO-BEM | `TUDO_BEM [INTERROGAÇÃO]` |

O player Unity/WebGL, as animações do vocabulário e as letras ficam em `public/vlibras/`. A integração usa o runtime do repositório `spbgovbr-vlibras/vlibras-web-browsers`, revisão **d79ca86ad09109e77887537aa96cd485c89037e1**. Não há instalação do pacote npm `vlibras-player-webjs` nem uso de `translate(texto)`.

Se o player ou a animação falhar/expirar, a frase atual e a fila passam aos vídeos. Para testar imediatamente:

```text
/src/voz-para-libras/?avatar=falha
```

A tela mostra **“usando vídeos de reserva”**. Remova o parâmetro e recarregue para voltar ao avatar. Arquivo indisponível ou frase sem cobertura completa mostra **“sinal ainda não disponível”**.

As dez frases têm MP4: **oi, bom dia, boa tarde, boa noite, tudo bem, obrigado, por favor, tchau, sim e não**. Não há frase do dicionário sem arquivo nesta entrega. Presença e decodificação não certificam correção linguística; consulte o [aceite de Voz → Libras](docs/aceite-voz-para-libras.md).

## Gestos de demonstração — classificação de formas de mão

Estas associações são **GESTOS DE DEMONSTRAÇÃO**, não sinais oficiais ou traduções validadas de Libras.

| ID | Forma de mão do demo | Palavra adicionada e falada |
| --- | --- | --- |
| `mao-aberta` | mão aberta | aberta |
| `punho-fechado` | punho fechado | fechado |
| `indicador-cima` | indicador para cima | apontando |

A base atual usa a mão **direita** e contém **947 exemplos**: 308 de mão aberta, 304 de punho fechado e 335 de indicador para cima. As palavras são rótulos de demonstração. O texto esperado ao realizar os três gestos em ordem é **“aberta fechado apontando”**.

O MediaPipe detecta até duas mãos, mas o classificador utiliza somente a mão selecionada por `mao` em `public/gestos-config.json`. A normalização usa worldLandmarks: subtrai o pulso, divide pela distância pulso–base do dedo médio e achata as coordenadas em 63 números. Somente vetores são coletados; a avaliação exporta apenas resultados, não imagens nem vetores.

### Usar, coletar, testar e avaliar

Usar é o padrão da visualização. Para os demais modos, entre em **Organização → Gestos de demonstração**. Essa ferramenta abre em Teste; **Simular uso** permite conferir a montagem da frase dentro da organização.

- **Usar:** gestos estáveis acrescentam uma palavra por aceitação. Segurar a mesma pose não a repete continuamente. Clique em **Falar frase** para ler e **Limpar frase** para apagar.
- **Coleta:** selecione a classe, varie posição/ângulo/luz e clique em **Gravar exemplo**. Exporte `gestos.json` antes de fechar. A importação substitui a base em memória; não publica o arquivo.
- **Teste:** mostra previsão e estabilidade sem alterar a frase.
- **Avaliação:** escolha o aparelho e registre tentativas, inclusive erros e ausência de aceitação. Faça dez por gesto conhecido (meta ≥ 8/10), por forma desconhecida e por transição (meta ≥ 9/10 sem palavras indevidas). Exporte os resultados antes de fechar.

Parar a câmera, mudar de modo, perder a mão ou invalidar os quadros reinicia a detecção e preserva a frase. **Limpar frase** também cancela a fala. A câmera pode continuar ativa após limpar; retire a mão para conferir o texto vazio.

A fala exige uma voz pt-BR disponível. Se não houver suporte/voz, ou se ocorrer erro de síntese, a mensagem explica o problema e o texto permanece visível.

### Trocar palavras, nomes e formas de mão

Edite **`public/gestos-config.json`**, sem alterar JavaScript:

- `palavra`: texto que entra na frase e será falado. Trocar somente essa associação não exige novos vetores.
- `nome` e `instrucao`: rótulo e orientação exibidos. Atualizá-los não muda o reconhecimento.
- `id`: identifica a classe nos exemplos de `gestos.json`. Se renomear/remover um ID, migre/remova seus exemplos; mantenha IDs únicos. `desconhecido` é reservado para rejeição.
- `mao`: `Right` ou `Left`; deve corresponder à mão e aos metadados da base.

**Mudar a forma da mão exige coletar novos exemplos.** Renomear uma classe ou trocar a palavra não ensina uma pose nova ao KNN. Para substituir uma pose, remova os vetores da forma antiga dessa classe e colete a nova; não misture as duas sob o mesmo ID. Para adicionar uma classe, crie um ID novo, recarregue a configuração e colete exemplos próprios.

Comece com 30–50 exemplos variados por forma, com mais de uma pessoa. Exporte a base completa e copie para `public/gestos.json`, mantendo versão, normalização e mão compatíveis. Reavalie todos os gestos e desconhecidos em tentativas novas no notebook e celular. Trocar a mão configurada exige uma base compatível e nova avaliação. Publique ambos os JSON e atualize a documentação das associações.

### Registro de revisão por quem saiba Libras

**Nenhuma validação linguística foi registrada nesta entrega.** Só preencha após a revisão real. O registro não transforma automaticamente os rótulos do demo em sinais oficiais.

| Escopo revisado | Nome da pessoa responsável | Data | Parecer, limites e versão revisada |
| --- | --- | --- | --- |
| Três formas de mão e suas associações | A preencher | A preencher | Não validado |
| Sinalização de “bom dia” e “tudo bem?” no avatar | A preencher | A preencher | Não validado |
| Vídeos MP4 de reserva | A preencher | A preencher | Não validado |

### Parâmetros e rejeição

Os padrões estão em `src/libras-para-voz/configuracao.js`: k=3, dez quadros estáveis, confiança mínima 0,6, intervalo 1.500 ms, validade do quadro 1.500 ms, voto mínimo 0,67 e distância máxima automática.

A sugestão de distância remove duplicatas, amostra até 200 vetores por classe, calcula o P95 da distância ao vizinho distinto mais próximo da mesma classe e usa o maior P95 × 1,5. Para a base atual, resulta em **3,5189**. Cada classe precisa de pelo menos dois vetores distintos para a sugestão. Isso não substitui calibração com desconhecidos.

Os controles aplicam valores válidos imediatamente e reiniciam o filtro, preservando a frase. **Copiar parâmetros** prepara a constante para colar no arquivo. Ajustes e exemplos em memória se perdem ao fechar se não forem exportados/salvos. Tabelas de avaliação separam aparelho, base e parâmetros.

## Recursos locais e dependências de internet

- Modelo MediaPipe e WASM: `public/mediapipe/`. Se precisar prepará-los novamente, execute `npm run preparar:maos` com internet, antes da apresentação. O script baixa a versão fixada do modelo, valida SHA-256 e copia os WASM do pacote instalado.
- Avatar e sinais: `public/vlibras/`; MP4: `public/sinais/`; base e configuração: `public/gestos.json` e `public/gestos-config.json`.
- Todos os caminhos de recursos da aplicação usam `import.meta.env.BASE_URL`. O build copia o conteúdo de `public/` para a raiz de `dist/`, sem uma subpasta `public/`.
- Reconhecimento de fala pode precisar de rede. A voz de síntese pode ser local ou remota; o app escolhe a primeira pt-BR, sem filtrar `localService`. Instalar uma voz de síntese não torna o reconhecimento de fala offline.
- O avatar das duas frases, os MP4 e a inferência MediaPipe foram testados com conexões externas bloqueadas. Falha real de WebGL acionou a reserva automática. Isso não valida áudio físico nem todos os aparelhos.
- A tela da câmera usa `connect-src 'self'`, bloqueando o endpoint de telemetria do SDK MediaPipe. A interface não usa CDN de fontes. Não há service worker que garanta o site publicado offline.

A auditoria detalhada de URLs, limites dos binários e serviços está no [checklist pré-apresentação](docs/checklist-pre-apresentacao.md).

## Créditos e licenças

As licenças foram conferidas nos arquivos disponíveis, sem atribuir uma licença por suposição a imagens, vídeos ou modelos.

| Componente | Versão / origem | Licença principal encontrada |
| --- | --- | --- |
| VLibras, runtime oficial distribuído | Revisão d79ca86… | GNU LGPL versão 3, em `public/vlibras/unity/LICENSE` |
| MediaPipe / Google | @mediapipe/tasks-vision 1.2.3 | Apache-2.0 declarada no pacote; cópia em `public/mediapipe/LICENSE`, com aviso adicional UTF |
| Vite / VoidZero e contribuidores | 8.3.6 | MIT no núcleo; avisos próprios dos componentes incorporados |
| Vitest / VoidZero e contribuidores | 5.1.0 | MIT no núcleo; avisos próprios dos componentes incorporados |
| Rolldown e binding nativo | 1.2.16 | MIT no núcleo; THIRD-PARTY-LICENSE separado; binding declara MIT |
| Lightning CSS e binding nativo | 1.33.0 | MPL-2.0 |
| Demais dependências | Versões fixadas no lockfile | Inventário individual no documento abaixo |

O [inventário completo de créditos e licenças](docs/creditos-licencas.md) lista **36 pacotes instalados**, **25 opcionais de outras plataformas** e os componentes incorporados pelo Vite/Vitest, distinguindo arquivo lido de declaração no lockfile.

**Pendências documentais:** não há licença autoral na raiz do aplicativo; os MP4/base fornecidos pelo usuário não têm autorização/licença registrada; a licença específica dos pesos do modelo e os direitos separados de todos os recursos visuais/Unity não estão esclarecidos pelos arquivos encontrados. O documento aponta as fontes para conferir. A LGPL do componente não deve ser apresentada como licença confirmada de todos os materiais. Nenhum termo de licença foi alterado.

## Documentação e testes de aceite

- [Aceite Voz → Libras](docs/aceite-voz-para-libras.md): dez tentativas por frase, entrada, aparelho e modo normal/reserva.
- [Roteiro de três minutos](docs/roteiro-3-minutos.md): apenas as duas frases e os três gestos do demo.
- [Checklist, apresentação offline e plano B](docs/checklist-pre-apresentacao.md).
- [Créditos, licenças e registros de autoria](docs/creditos-licencas.md).

```sh
npm test
npm run build
```

O conjunto automatizado cobre contrato de voz/barramento, normalização, reconhecimento, glosa, avatar/reserva, câmera, KNN, rejeição, estabilidade, frase, avaliação e disponibilidade de voz. O roteiro manual permanece necessário para o aceite em hardware real.

Na separação entre visualização e organização, **226 testes em 24 arquivos passaram**, e o build com o prefixo `/tradutor-libras-voz/` passou. A navegação, o acesso com senha, saída, retorno por histórico, abertura direta e layout foram conferidos em 1366×768 e 390×844. Os recursos de public não foram alterados. Essa verificação foi local, não um deploy. A revisão anterior em `docs/revisao-final.md` registra especificamente o commit citado no próprio relatório.

## Publicar e conferir no GitHub Pages

O workflow `.github/workflows/deploy.yml` usa Node 24, executa `npm ci` e o build e publica `dist/`. Em Settings → Pages, selecione **GitHub Actions**. O workflow recebe o prefixo do Pages como `VITE_BASE_PATH`; execute os testes antes de publicar, pois o workflow atual faz build, mas não executa Vitest.

Para um repositório publicado em `/tradutor-libras-voz/`, confira:

- [ ] **Início:** `/tradutor-libras-voz/` carrega CSS, textos de demonstração e links para as duas direções.
- [ ] **Voz → Libras:** `/tradutor-libras-voz/src/voz-para-libras/` abre diretamente e ao recarregar; “bom dia” e “tudo bem?” mostram texto, glosa e sinalização. Microfone é testado em HTTPS.
- [ ] **Libras → Voz:** `/tradutor-libras-voz/src/libras-para-voz/` carrega câmera/pontos, base e configuração; os três gestos formam a frase; Falar/Limpar funcionam conforme a voz disponível.
- [ ] **Reserva:** acrescente `?avatar=falha`; confirme aviso, os dois MP4 e Repetir. Frase não coberta mostra “sinal ainda não disponível”.
- [ ] **Base/configuração:** `gestos.json` e `gestos-config.json` respondem com JSON, não com HTML de erro; classes/contagens correspondem à base publicada.
- [ ] **Vídeos:** `sinais/` contém os dez MP4 do dicionário, incluindo `não.mp4`; não há 404, mudança de nome ou diferença de maiúsculas/acentos.
- [ ] **Avatar:** `vlibras/unity/index.html`, `index.js`, `unity-loader.js`, `playerweb.json`, os três `.unityweb`, `LICENSE` e os sinais em `vlibras/sinais/` estão presentes. Confira BOM, DIA, TUDO_BEM e [INTERROGAÇÃO].
- [ ] **MediaPipe:** `mediapipe/hand_landmarker.task`, todos os JS/WASM da pasta `mediapipe/wasm/` e `mediapipe/LICENSE` estão presentes. WASM não pode receber uma página HTML de 404.
- [ ] **Prefixo e recursos:** no Network, recursos usam o prefixo do repositório, sem referências quebradas à raiz do domínio. Não procure `/public/` na URL: o conteúdo é publicado diretamente.
- [ ] **Aparelhos:** confira notebook e celular, permissões, áudio pt-BR, luz, layout e links Voltar ao início. Um build aprovado não substitui essas verificações.
- [ ] **Separação:** a raiz abre Visualização. Sem sessão, os endereços organizacionais mostram o formulário; senha errada não abre as ferramentas. `admin` abre o painel, Sair encerra a sessão e voltar pelo histórico não reabre a organização sem acesso.
- [ ] **Organização:** `/tradutor-libras-voz/src/organizacao/` e os links para as três ferramentas preservam o prefixo. A glosa é inspecionada na organização; a visualização de Libras → Voz não mostra coleta, parâmetros ou avaliação.
- [ ] **Licenças e entrega:** arquivos de licença originais acompanham os recursos. Registre as pendências de autoria/validação, versão testada e resultado do aceite.

Não foram criados commit, tag ou deploy automaticamente nesta revisão. Sugestão de mensagem: **`docs: finaliza entrega com limites, gestos de demonstração e créditos`**. Tag sugerida: **`v1.0-entrega`**, apontando para o commit efetivamente revisado e publicado. A tag não altera sozinha a versão do package.json nem representa validação linguística.
