# Revisão final para a entrega

Data: 30/11/2026. Código revisado: `65bfcf8187492b8362cf01607c3e0d0cb10f6f91`.

## Parecer

Nenhum bloqueante de código foi reproduzido no roteiro principal: duas frases em Voz → Libras e três formas estáticas em Libras → Voz. Os testes automatizados e o build passaram. **O aceite completo ainda está pendente:** esta revisão não substitui microfone, câmera, precisão dos gestos, áudio e validação linguística nos aparelhos reais.

Não houve mudança de lógica, dependências, telas ou recursos. Este relatório é o único arquivo acrescentado ao repositório. Achados não bloqueantes foram mantidos, conforme o escopo da revisão. A tag proposta é `v1.0-entrega`; não foi criada.

## Problemas e pendências por gravidade

| Gravidade | Achado e evidência | Impacto / encaminhamento |
| --- | --- | --- |
| P0 — crítico | Nenhum segredo reconhecido pelos padrões pesquisados; nenhuma vulnerabilidade reportada pelo npm audit; nenhum bloqueante crítico reproduzido. | Não equivale a uma certificação de segurança. O audit não cobre o runtime Unity nem garante ausência de segredos de formatos desconhecidos. |
| P1 — pendência de aceite | A tabela de `docs/aceite-voz-para-libras.md` continua sem resultados; o README não registra revisão linguística. Não há resultados de avaliação nos aparelhos da apresentação fornecidos nesta revisão. | Antes de declarar o aceite, preencher as tentativas de voz/atalho com e sem reserva no notebook e celular; medir pelo menos 8/10 por gesto conhecido e as rejeições/transições. A captura automatizada usou uma foto e inferência real, não a câmera física nem três pessoas/poses reais. |
| P1 — plano B a confirmar | A gravação completa do demo não acompanha os arquivos versionados. Os MP4 de sinais existem, mas são outro recurso. | Confirmar/gravar a execução completa, reproduzir com som e sem internet e levar cópia. Não foi pesquisado o disco pessoal inteiro; a gravação pode existir fora do projeto. |
| P2 — documentação após o merge | `README.md:38` lista três páginas e `README.md:174` registra 172 testes/75 recursos. Agora o build inclui também `src/laboratorio-sinais/`, com 100 exemplos de movimento, e há 212 testes/77 recursos públicos. A limitação de formas estáticas continua correta para a tela principal, mas não descreve esse laboratório. | Distinguir as três páginas do roteiro da quarta página experimental em uma próxima atualização documental. Os números antigos são registros da revisão anterior, não o resultado desta. O laboratório não deve ser apresentado como parte já validada do roteiro. |
| P2 — descoberta do laboratório | `index.html` só oferece os dois cartões originais. A quarta página funciona por endereço direto e tem retorno ao início, mas não há link de entrada nela. | Não há link quebrado entre as três páginas principais. Se o laboratório fizer parte de outra demonstração, abrir diretamente `/tradutor-libras-voz/src/laboratorio-sinais/`. Não foi acrescentada navegação nesta revisão. |
| P2 — testes fora do deploy | `.github/workflows/deploy.yml` executa instalação e build, mas não Vitest. | Um push futuro pode publicar mesmo com testes falhando. Nesta versão, os 212 testes foram executados antes do parecer. Não foi alterado o workflow. |
| P2 — contingência lenta | `src/voz-para-libras/vlibras.js:33` e `:56` permitem até 90 segundos para carga e animação. | Não aguardar o timeout no palco. A aba já preparada com `?avatar=falha` funcionou e evita essa espera. Limitação já explicada no roteiro. |
| P2 — registros de materiais | Autoria/permissões dos materiais próprios e algumas licenças de componentes incorporados continuam explicitamente pendentes em `docs/creditos-licencas.md`. | Não atribuir uma licença por suposição. Os responsáveis precisam registrar essas informações; esta revisão não fornece autorização de terceiros. |
| P3 — console de terceiros | O ensaio local gerou avisos WebGL/MediaPipe e dois erros de CSP ao bloquear telemetria para `odml.pa.googleapis.com`. | O rastreamento continuou; nenhuma exceção JavaScript não tratada apareceu. Manter o bloqueio de telemetria. Não confundir esses registros com falha do reconhecimento. |
| P3 — tamanho evitável | O par `vision_wasm_module_internal.js/.wasm` está em public, mas a chamada atual `FilesetResolver.forVisionTasks(base)` escolhe a variante sem `_module`; o segundo argumento que selecionaria a outra variante não é passado. Só o WASM dessa variante ocupa 14.665.738 bytes. | Possível redução futura, após validar a remoção nas plataformas suportadas. Não apagar binários perto da apresentação por uma otimização não bloqueante. |

## Testes e build de produção

- `npm test`: **212 testes em 23 arquivos passaram**.
- `npm run build` com `VITE_BASE_PATH=/tradutor-libras-voz/`: passou e gerou as quatro páginas.
- `git diff --check`: sem problemas de whitespace nas alterações.
- `npm audit --json`: **0 vulnerabilidades reportadas**.
- As três dependências diretas têm uso: MediaPipe na inferência, Vite no build/preview e Vitest nos testes. Não foi identificada dependência direta sem uso.
- `maos-sinteticas.js`, `sequenciaDoTrecho` e `energiaDoTrecho` têm consumidores nos testes; não são lixo a remover. Não foi identificado módulo autoral inteiro sem consumidor no levantamento de imports. A análise estática não é prova de cobertura de todos os ramos.

## Navegação, recursos e console

No Chromium automatizado, foram abertas as quatro páginas em **1366×768** e **390×844**, com o prefixo `/tradutor-libras-voz/`. Não houve overflow horizontal. Os cartões de entrada e os links de retorno foram clicados; o prefixo foi preservado. Os links relativos entre README e documentos também apontam para arquivos existentes. Viewport móvel não equivale a testar um celular físico.

Os **77 arquivos de public** foram comparados byte a byte com dist e estavam idênticos. Os dez MP4 tiveram metadados, dimensões e avanço de reprodução confirmados; os dois do roteiro também tocaram até o fim. Frase fora do dicionário mostrou “sinal ainda não disponível”. Ao provocar um 404 em bom-dia.mp4, o app mostrou o mesmo aviso sem exceção; esse erro HTTP de console foi deliberadamente injetado pelo teste.

O ensaio com avatar e MediaPipe não produziu `pageerror`. O console não ficou inteiramente vazio: houve avisos de desempenho WebGL com renderização por software, avisos internos de projeção/checagem OpenGL do MediaPipe e bloqueio de telemetria pela CSP. A inferência e a sinalização terminaram apesar deles.

O [deploy do commit revisado](https://github.com/Miguel-Saymon/tradutor-libras-voz/actions/runs/46358077904) está concluído com sucesso. As quatro páginas, JSON do laboratório, modelo MediaPipe, dados Unity e os dois vídeos do roteiro responderam HTTP 200 no site publicado. Isso verifica publicação e disponibilidade, não o hardware do visitante.

## Segurança e volume

Foram inventariados 150 arquivos versionados e pesquisados 202 blobs históricos de texto elegíveis nas referências locais/remotas, em checkout não raso. A busca procurou cabeçalhos de chave privada, formatos comuns de tokens GitHub/AWS/Google/Slack, credenciais em URLs e atribuições suspeitas. Nenhuma ocorrência foi encontrada; nenhum valor secreto foi impresso. Binários e blobs acima de 10 MB não passaram por esse detector textual. Segredos de formatos desconhecidos podem escapar a esse levantamento.

Não há `.env`, chave privada ou arquivo de credenciais reconhecido entre os nomes versionados. `node_modules/` e `dist/` estão ignorados. Não foi encontrada duplicação byte a byte entre arquivos grandes pesquisados.

- Recursos públicos: **82.279.727 bytes**, aproximadamente 82,28 MB decimais.
- Build local de apresentação: **82.534.781 bytes**, aproximadamente 82,53 MB; o prefixo do Pages muda ligeiramente os bytes do HTML/JS.
- Maior arquivo: `playerweb.data.unityweb`, **16.992.528 bytes**.
- Os arquivos permanecem abaixo dos limites de 100 MB por arquivo e 1 GB para o site adotados na entrega.
- `sinais-exemplos.json`: 5.913.159 bytes, 100 exemplos (25 por classe); `gestos.json`: 947 exemplos. São bases usadas, não imagens de câmera.
- Os maiores arquivos são runtimes, modelo, bases e vídeos. A variante WASM não selecionada é a oportunidade de redução identificada; não foi removida.

## Internet durante a apresentação

Foi repetida a inspeção de URLs no código, carregadores, pacote MediaPipe e dados Unity descomprimidos. O resultado permanece compatível com a auditoria do checklist.

| Recurso | Situação verificada |
| --- | --- |
| Interface, CSS, bibliotecas e fontes | Build local; fontes do sistema; sem CDN da interface. |
| MediaPipe, modelo e WASM | Servidos da própria origem. Inferência real funcionou com captura simulada e conexões externas bloqueadas. |
| Avatar e animações das duas frases | Locais; ambas concluíram sem conexão externa. A glosa é gerada no aplicativo e enviada a `playNow`; não há serviço remoto de tradução nesta implementação. |
| Vídeos e bases JSON | Locais e presentes. O laboratório também carregou seus JSON e referência de vídeo sem conexão externa. |
| Falha de WebGL | A simulação de indisponibilidade de WebGL, sem parâmetro de URL, levou à reprodução automática do MP4. |
| Reconhecimento de voz | Pode depender do serviço do navegador. Não foi comprovado offline por este teste; usar digitação/atalhos se necessário. |
| Síntese de voz | Pode ser local ou remota. O app não prioriza `localService`; precisa de teste audível com a rede desligada. No navegador automatizado sem voz pt-BR, a mensagem e a desabilitação do botão foram corretas. |
| Site publicado | Precisa de acesso à rede para abrir/recarregar; não há garantia por service worker. A alternativa é o servidor local já preparado. |
| Instalação/preparação/publicação | npm, download de modelo e GitHub exigem rede quando executados. Não executar instalação durante a apresentação. |
| Telemetria MediaPipe | Tentativa bloqueada pela CSP; não foi liberada nem necessária à inferência. |

O bloqueio de URLs do navegador de teste não controla serviços internos de voz do sistema. Não foi declarada validação de fala offline. A falta de internet, isoladamente, não precisa ativar MP4: o avatar do demo também usa recursos locais.

## Checklist pré-apresentação executada

| Item do checklist existente | Resultado desta revisão |
| --- | --- |
| Commit integrado, link HTTPS, prefixo e recursos publicados | Conferidos; deploy aprovado e respostas HTTP 200. |
| Dependências instaladas, teste e build | Conferidos. |
| `npm run apresentar`, porta fixa e base local | Executado com VITE_BASE_PATH de Pages no ambiente; abriu corretamente em `http://127.0.0.1:4173/`. Tentativa de ocupar a mesma porta falhou, sem migrar para outra porta. |
| Ensaio local com internet externa bloqueada | Avatar, duas reservas completas e MediaPipe passaram em contexto novo. |
| Reserva por URL e por falha real simulada do player | Ambas passaram. |
| Layout, entrada por atalhos/digitação e links | Conferidos em navegador automatizado, nos dois tamanhos de viewport. |
| Base persistida | JSON carregado dos arquivos locais, sem depender de dados em memória de sessão anterior. |
| Permissões físicas, microfone, câmera, FPS real, luz e fundo | **Pendente no aparelho/local da apresentação.** A câmera deste ensaio foi simulada. |
| Dez tentativas por frase/entrada/aparelho; 8/10 nos gestos; transições/desconhecidos | **Pendente de medição e registro com pessoas reais.** Não preencher tabelas com resultados sintéticos. |
| Volume, voz pt-BR audível, voz offline, projetor/HDMI/Bluetooth | **Pendente no equipamento final.** |
| Wi-Fi/portal/VPN da apresentação, celular em HTTPS | **Pendente no local e no celular real.** |
| Gravação completa, áudio e cópia de segurança | **Pendente de confirmação pelo responsável.** |
| Carregador, bateria, cabos, suspensão, notificações e cronômetro | **Pendente antes da apresentação.** |
| Abas preparadas, avatar aquecido, modo Usar, frase limpa e câmera parada | Procedimento disponível; repetir imediatamente antes de começar. Sessões abertas por esta revisão não substituem essa preparação. |

## Congelamento proposto

Propor **`v1.0-entrega`** após registrar o aceite físico e conferir a gravação de reserva. Se este relatório for incluído em um novo commit, a tag deve apontar para esse commit de documentação, cujo código é o mesmo `65bfcf8` revisado. Sugestão de commit: `docs: registra revisao final e pendencias de aceite`.

Não foi criado commit, tag ou push nesta revisão. O relatório registra pendências em vez de inventar resultados. Sem novas mudanças de código, não é necessário reexecutar toda a auditoria para registrar os resultados manuais; mudanças de lógica ou de bases exigem repetir as verificações afetadas.
