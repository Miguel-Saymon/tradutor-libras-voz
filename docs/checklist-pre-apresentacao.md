# Checklist pré-apresentação e plano B

Execute no **mesmo aparelho, navegador, projetor/saída de áudio e rede** da apresentação. Reserve tempo para isso antes dos três minutos. Use o [roteiro cronometrado](roteiro-3-minutos.md) e o [aceite de Voz → Libras](aceite-voz-para-libras.md).

Após a separação das áreas: faça coleta, testes, avaliação e ajustes em **Organização**, com a senha `admin`. Exporte e salve as configurações/bases no projeto antes de navegar para a **Visualização**, que é a entrada padrão. Na visualização, Libras → Voz já usa o modo de montagem de frase, sem os controles técnicos. Para mostrar a glosa no roteiro, abra previamente Organização → Voz e sinalização. O acesso é só uma barreira de interface, não proteção de dados publicados.

## Antes de sair para o local

- [ ] A versão publicada corresponde ao código que será demonstrado. O link foi aberto em uma janela nova e no celular, sem depender de uma aba antiga em cache.
- [ ] O link publicado usa HTTPS e preserva o caminho do repositório. O ícone do site permite conferir câmera e microfone.
- [ ] As duas frases foram ensaiadas por voz e atalho; os três gestos foram avaliados no aparelho (meta anterior: ao menos 8/10 por gesto). Não declare esse resultado sem medi-lo.
- [ ] A base e os parâmetros calibrados estão nos arquivos do projeto, não apenas em memória. Exporte/importações e copie ajustes antes de fechar; os controles temporários não alteram os arquivos automaticamente.
- [ ] Node.js 24 ou superior e as dependências já estão instalados. A pasta completa do projeto e seus recursos locais estão no notebook.
- [ ] O comando `npm run apresentar` foi executado e testado sem acesso à internet, mantendo o servidor local.
- [ ] Os dois MP4 de reserva (`bom-dia.mp4`, `tudo-bem.mp4`) tocam até o final em `?avatar=falha`.
- [ ] Há uma gravação real e recente do demo, salva no disco e em uma cópia de segurança. Ela abre sem internet e tem áudio audível. A gravação completa não é fornecida automaticamente pelo projeto.
- [ ] Carregador, bateria carregada, cabo/adaptador do projetor e, se necessário, cabo USB do celular estão disponíveis. Desative suspensão automática durante a apresentação.

## No aparelho e na rede da apresentação

- [ ] Abra diretamente no navegador ensaiado, por exemplo Chrome ou Edge com as APIs disponíveis. Não use a prévia embutida do VS Code.
- [ ] Permissões de câmera e microfone estão autorizadas **no site e no sistema operacional**; o dispositivo de entrada correto está selecionado.
- [ ] Outros programas não estão ocupando câmera/microfone. A câmera funciona, os pontos aparecem e o FPS permite estabilizar os gestos sem espera excessiva.
- [ ] Há luz frontal, fundo simples e contraste suficiente. Evite contraluz; enquadre a mão direita inteira, com distância semelhante à coleta.
- [ ] A saída de áudio é a desejada (notebook, caixa ou projetor), sem mudo e com volume testado. Bluetooth/HDMI não desviou o áudio.
- [ ] Uma voz pt-BR está disponível e **Falar frase foi ouvido de verdade**. Para uso sem internet, teste a mesma voz com a rede desligada: o código escolhe a primeira pt-BR e não garante que ela seja local.
- [ ] O Wi-Fi não exige login pendente em portal. VPN, proxy ou firewall não bloqueiam o reconhecimento de voz. O teste foi feito na rede do local, não só em casa.
- [ ] Se a internet falhar, a cópia local e os atalhos estão prontos; não conte com o cache do GitHub Pages.
- [ ] Teste microfone, avatar, câmera e saída de voz separadamente. Permissão de microfone não garante que o serviço de reconhecimento esteja acessível.
- [ ] Desative notificações e confirme que a tela e o texto estão legíveis no projetor. Teste a reprodução da gravação no mesmo equipamento.

## Imediatamente antes de começar

- [ ] Terminal do servidor local aberto, sem mensagens de erro. Não o feche durante o demo.
- [ ] Abas preparadas: Voz → Libras normal; Libras → Voz; reserva com `?avatar=falha`.
- [ ] Avatar carregado previamente; câmera ensaiada e depois parada. Ela precisará ser iniciada ao voltar à sua aba.
- [ ] Modo **Usar**, frase limpa, mão fora da imagem até o momento de demonstrar. Não deixe uma tentativa de avaliação ou reconhecimento de voz em andamento.
- [ ] Gravação completa pausada no início; pontos de entrada dos dois sentidos conhecidos.
- [ ] Cronômetro e regra de contingência combinados: após cerca de cinco segundos sem progresso, usar o plano B.

## Modo local sem internet

### Preparar com antecedência

No terminal, dentro da pasta que contém `package.json`:

```sh
npm ci
npm test
npm run apresentar
```

`npm ci` instala dependências e normalmente requer internet; execute antes, não durante a apresentação. O comando de apresentação **não instala nem baixa dependências**. Caso tenha recebido o ZIP, extraia-o antes de executar. Mantenha a pasta `public/` completa.

O script é:

```sh
vite build --base=/ && vite preview --base=/ --host 127.0.0.1 --port 4173 --strictPort
```

Ele compila, só inicia o preview se o build passar e serve apenas neste notebook em **http://127.0.0.1:4173/**. A porta é fixa: se estiver ocupada, encerre o servidor anterior conhecido e tente novamente; o comando não migra silenciosamente para outra porta. Para encerrar, use **Ctrl+C**.

Os parâmetros `--base=/` prevalecem mesmo que `VITE_BASE_PATH` esteja configurada para o GitHub Pages. Isso torna os endereços locais previsíveis; não altera a configuração do deploy. O comando recria `dist/`, portanto use o workflow de publicação normal para gerar novamente o build do Pages.

| Uso | Endereço local |
| --- | --- |
| Início | http://127.0.0.1:4173/ |
| Voz → Libras, avatar padrão | http://127.0.0.1:4173/src/voz-para-libras/ |
| Voz → Libras, reserva imediata | http://127.0.0.1:4173/src/voz-para-libras/?avatar=falha |
| Libras → Voz | http://127.0.0.1:4173/src/libras-para-voz/ |

Abra em uma aba normal do navegador. Não use `file://`. Desconectar Wi-Fi/internet não desliga o servidor em loopback; mantenha o terminal e o notebook ligados.

### E no celular?

Este comando está vinculado a `127.0.0.1`: ele **não publica o servidor na rede local**. No celular, `127.0.0.1` aponta para o próprio telefone. Para a apresentação móvel habitual, use a versão HTTPS publicada, com internet.

Uma apresentação móvel sem internet exige preparação adicional já testada, como encaminhar a porta **4173** por USB no Chrome/Android para o notebook, ou usar uma infraestrutura HTTPS local confiável. Não improvise certificados ou configuração de rede no palco. HTTP pelo IP do notebook não atende aos requisitos de câmera/microfone do aplicativo. O plano B mais simples é apresentar a cópia local no notebook ou a gravação no próprio celular.

### Ensaio offline

1. Antes de desligar a rede, confirme dependências e arquivos locais. Execute `npm run apresentar`.
2. Desconecte a internet do notebook, mantendo o servidor. Abra uma janela nova no endereço local para reduzir a dependência de cache. O modo “Offline” do DevTools pode bloquear também o servidor local e não é equivalente a perder só a internet.
3. Envie **bom dia** e **tudo bem?** pelos atalhos ou pela digitação. Confira o avatar local. Repita na URL `?avatar=falha` para conferir os MP4.
4. Inicie a câmera em Libras → Voz e teste os três gestos. Faça a frase e tente **Falar frase**; se a voz escolhida depender de rede, conserve o texto e use a contingência.
5. Abra a gravação completa pelo reprodutor local, com áudio. Ela é o último recurso se o servidor, WebGL, câmera ou navegador falhar.
6. Volte à rede somente se o roteiro ao vivo usar o microfone com reconhecimento remoto. Remova `avatar=falha` e recarregue para voltar do plano B ao avatar.

## Auditoria das dependências de internet

Conferência do código em **29/11/2026**. Foram revisados `src/`, scripts de preparação, HTML/CSS, o pacote MediaPipe instalado, os carregadores WASM e os binários Unity descomprimidos. URLs em documentação, licenças e mensagens de diagnóstico foram separadas de chamadas operacionais.

| Componente | Caminho / destino verificado | Exige internet durante o demo? | O que fazer sem ela |
| --- | --- | --- | --- |
| Página publicada | GitHub Pages, no link do repositório | Sim para abrir/recarregar; não há service worker/cache offline garantido | Usar servidor local ou gravação |
| HTML, JavaScript, CSS e fontes da interface | Build do Vite; fontes do sistema em `src/comum/estilos.css`, sem CDN de fontes | Não, com servidor local | Manter o terminal aberto |
| Reconhecimento de fala | `src/voz-para-libras/reconhecimento.js`: SpeechRecognition/webkitSpeechRecognition; serviço decidido pelo navegador, sem endpoint definido no app | Pode exigir. O app não ativa `processLocally` nem instala pacotes de reconhecimento offline | Usar digitação ou atalhos |
| Normalização e português → glosa | `normalizar.js` e `glosa.js`, JavaScript local | Não | O mesmo fluxo continua por texto/atalho |
| Player e animações VLibras do demo | `vlibras.js` carrega `public/vlibras/unity/`, chama `setBaseUrl` para `public/vlibras/sinais/` e `playNow` com a glosa | Não para as frases do demo com todos os recursos locais | Avatar pode continuar; se falhar, reserva automática. Para forçar a reserva sem esperar, `?avatar=falha` |
| Tradução remota de português pelo VLibras | Não há chamada a `translate(texto)` nem POST ao serviço de tradução neste fluxo | Não é usada nesta versão | A glosa didática é gerada localmente; não prometer tradução universal |
| Vídeos de reserva | `videos.js`, `frases.json`, `public/sinais/*.mp4`, com BASE_URL | Não | As dez frases mapeadas têm arquivos; ausente/fora do dicionário mostra “sinal ainda não disponível” |
| Câmera e pontos | getUserMedia e MediaPipe em `camera.js`/`maos.js` | Não para inferência local; ainda exige contexto seguro, permissão e hardware | Usar loopback no notebook; se falhar, gravação |
| Modelo e WASM | `public/mediapipe/hand_landmarker.task` e `public/mediapipe/wasm/`; pacote incorporado no build | Não durante o uso; nenhum modelo é buscado em CDN pela tela | Levar os arquivos completos |
| Base, KNN, estabilidade e frase | `gestos.json`, `gestos-config.json` pela própria origem; módulos locais | Não | Manter base/configuração local testada |
| Síntese de voz | `src/comum/contrato.js`: primeira voz pt-BR da lista do navegador/sistema | Depende da voz; pode ser serviço local ou remoto. O código não filtra por `localService` | Testar offline previamente; se não falar, texto visível + leitura/gravação |
| Telemetria do SDK MediaPipe | URL `https://odml.pa.googleapis.com/v1/log` em `vision_bundle.mjs` | Não é necessária à inferência. A tela da câmera bloqueia conexões externas por `connect-src 'self'` | Bloqueio não impede o rastreamento; aviso de CSP pode aparecer no console |
| Preparação dos modelos | `scripts/preparar-maos.mjs` baixa de `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task` | Só se executar a preparação; não é chamada por `apresentar` | Executar antecipadamente, se necessário. Modelo/WASM já acompanham o projeto |
| Instalação e publicação | Dependências do lockfile em `registry.npmjs.org`; GitHub/Actions para publicar | Sim para instalar/atualizar/publicar normalmente | Fazer antes; o script de apresentação usa dependências já instaladas |

O reconhecimento de fala pode usar um servidor; instalar uma voz de síntese em português não torna o reconhecimento offline. São APIs diferentes. [SpeechRecognition — MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition). A propriedade `localService` distingue vozes de síntese locais e remotas; o teste audível sem rede continua necessário neste projeto. [SpeechSynthesisVoice.localService — MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService).

### Endereços embutidos nos componentes de terceiros

O binário `public/vlibras/unity/playerweb.data.unityweb`, após descompressão Brotli, contém referências a:

- `https://dicionario2.vlibras.gov.br/2018.3.1/WEBGL/`;
- `http://sinais.vlibras.lavid.ufpb.br/2018.3.0/STANDALONE_LINUX/`;
- `https://vlibras.gov.br/config/img/gov_br_original.png` e `https://vlibras.gov.br/config/img/logo-lavid.png`.

São referências do componente distribuído, **não prova de que cada URL seja consultada no demo**. A integração define a base de sinais na própria origem antes de reproduzir. O teste com rede externa bloqueada confirmou a reprodução das duas frases; esse resultado não se estende a textos arbitrários ou futuras atualizações do player.

Também há URLs de licenças, esquemas e diagnóstico: `scripts.sil.org`, `ascendercorp.com`, `schemas.microsoft.com`, referências Emscripten/GitHub, Unicode, OpenGroup, IETF, Khronos, WebKit, MDN, OpenCV/TensorFlow e exemplos como `localhost/Invalid`, `server.com:4324`, `go/lsc_proto3_utf8` e `goto/weakfields`. Foram encontradas em textos/metadados dos runtimes, não como carregamento de CDN da interface. Links de documentação no README só são acessados ao abri-los. O endpoint operacional externo identificado no JavaScript do SDK é o de telemetria listado na tabela.

### O que acontece com o avatar sem internet?

**O player deste projeto recebe glosa pronta; não faz a tradução remota de português.** Para “bom dia” e “tudo bem?”, os sinais, o player e os MP4 estão locais. Portanto, internet ausente não deve, sozinha, provocar falha do avatar nem uma troca automática desnecessária.

Se o player/arquivo/animação falhar, a captura de erro existente em `avatar.js` transfere a frase e a fila para os MP4. O carregamento e a sinalização têm limites internos de **até 90 segundos por etapa** em `vlibras.js`; para não esperar no palco, mantenha aberta a aba de reserva:

**http://127.0.0.1:4173/src/voz-para-libras/?avatar=falha**

Esse é o plano B determinístico já existente, sem mudança nas telas ou novas regras de conectividade. Nem perda de reconhecimento de fala nem ausência de voz pt-BR implicam falha do player: nesses casos use a contingência específica.

## Verificação técnica desta entrega

Em 29/11/2026:

- `npm run apresentar` compilou e serviu a raiz em 127.0.0.1:4173, mesmo com uma base de Pages diferente no ambiente. Uma segunda execução encerrou com erro de porta ocupada, conforme esperado.
- Os **172 testes** existentes passaram.
- Em um contexto de navegador novo, bloqueando todas as URLs fora de 127.0.0.1:4173, o avatar local concluiu **bom dia** e **tudo bem?**, e os dois MP4 tocaram em `?avatar=falha`.
- Sem o parâmetro, uma falha real de disponibilidade de WebGL simulada no navegador acionou automaticamente o MP4 de **bom dia**, também com a rede externa bloqueada.
- Modelo, WASM e base carregaram localmente; o MediaPipe real reconheceu mão aberta a partir de uma captura de teste simulada. Nenhuma requisição externa foi observada nesse ensaio.

Esse ensaio técnico não testa o microfone físico, a qualidade linguística dos sinais, os três gestos com a pessoa que apresentará nem o áudio efetivo da voz instalada. Serviços internos de voz do navegador/sistema também não são comprovados pelo bloqueio de requisições HTTP da página. Complete os itens manuais acima no local da apresentação.

## Preparar a gravação de reserva


- [ ] Use o gravador de tela já disponível no sistema. Grave uma execução real deste roteiro com as duas frases e os três gestos, mostrando também a frase acumulada e a fala.
- [ ] Capture a narração e, se suportado pelo gravador, o áudio do sistema. Reproduza o arquivo para conferir o som; não presuma que ele foi gravado.
- [ ] Salve em MP4, por exemplo `apresentacao/demo-reserva.mp4`, no notebook. Esse caminho é uma sugestão de organização; o arquivo ainda precisa ser gravado, e não é criado por `npm run apresentar`.
- [ ] Guarde cópia em outra mídia/aparelho e confira que é um arquivo completo, não um link de nuvem ou arquivo “somente online”.
- [ ] Anote os tempos dos trechos Voz → Libras e Libras → Voz; deixe o reprodutor aberto e pausado.
- [ ] Teste o arquivo com a internet desligada e no projetor/caixa de som da apresentação.
- [ ] Se usá-lo, diga claramente que é uma gravação do ensaio. Não apresente a gravação como reconhecimento ao vivo.

## Plano B em ordem de uso

1. **Falhou só a fala de entrada:** cancelar a captura, usar **bom dia** / **tudo bem?** nos atalhos ou digitar a frase e clicar **Enviar frase**.
2. **Falhou o avatar:** abrir a aba local `?avatar=falha`; o aviso “usando vídeos de reserva” identifica a alternativa. Se um vídeo também faltar, não insistir: usar a gravação.
3. **Falhou só a saída de voz:** manter o texto e lê-lo ou mostrar o trecho gravado.
4. **Falhou câmera, reconhecimento dos gestos, rede do site ou ambiente:** uma tentativa breve de enquadramento ou troca para a cópia local; depois usar o trecho ou a gravação completa.
5. **Ao terminar:** parar a câmera e o microfone e encerrar o servidor com Ctrl+C.

Registre o resultado do ensaio: data __; aparelho __; navegador __; rede __; versão/commit __; frases aprovadas __; gestos aprovados __; voz offline ou dependente de rede __; gravação conferida __.

