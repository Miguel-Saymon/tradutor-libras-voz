# Aceite — Voz → Libras

Objetivo: verificar texto → glosa → sinalização com o avatar normal e com a reserva forçada. Não altera as regras didáticas da glosa nem o reconhecimento de voz.

## Preparação e endereços

**Áreas separadas:** a glosa didática agora aparece em Organização → Voz e sinalização, após entrar com `admin`. Para conferir as três camadas deste aceite, use `?area=organizacao` no endereço normal e `?area=organizacao&avatar=falha` no de reserva. Primeiro entre pela página de organização; as instruções de retorno após login não conservam parâmetros extras de simulação. A visualização pública continua usando o mesmo fluxo, apenas sem mostrar a glosa. Confira também seus atalhos e vídeos sem `area=organizacao`.

1. Use esta versão do projeto. No notebook, execute `npm install` (se necessário) e `npm run dev`; abra o endereço exibido pelo Vite e entre em **Voz → Libras**.
2. Sem base personalizada, os endereços locais são:
   - Normal: `http://localhost:5173/src/voz-para-libras/`
   - Falha simulada: `http://localhost:5173/src/voz-para-libras/?avatar=falha`
3. No celular, abra **a versão atualizada publicada em HTTPS**, permita o microfone e mantenha a internet disponível para o serviço de reconhecimento. HTTP pelo IP da rede não é adequado para este aceite. Preserve o prefixo do repositório: por exemplo, `/tradutor-libras-voz/src/voz-para-libras/?avatar=falha`.
4. Se a URL já tiver outros parâmetros, acrescente `&avatar=falha` antes de eventual `#fragmento`. Somente o valor exato `falha` força a reserva. Remova o parâmetro **e recarregue** para voltar ao avatar; a reserva permanece ativa durante a sessão após uma falha real ou simulada.
5. Para conferir o build no prefixo do Pages, no PowerShell: `$env:VITE_BASE_PATH='/tradutor-libras-voz/'`, depois `npm run build` e `npm run preview`. Abra o endereço exibido pelo preview com esse prefixo.
6. Anote aparelho, navegador, data e versão testada. Acesse diretamente no navegador, sem a prévia embutida do VS Code.

## Resultado esperado

| Frase de entrada | Texto final normalizado | Glosa na tela | Reserva |
| --- | --- | --- | --- |
| bom dia | bom dia | BOM-DIA | bom-dia.mp4 |
| tudo bem? | tudo bem | TUDO-BEM | tudo-bem.mp4 |

A remoção do ponto de interrogação do texto normalizado é esperada. O formato enviado ao player permanece o existente: `BOM DIA` e `TUDO_BEM [INTERROGAÇÃO]`.

- **N (normal, sem parâmetro):** o avatar 3D deve concluir o sinal. Se ocorrer reserva por falha real, marque falha na coluna do avatar, mesmo que o vídeo funcione.
- **R (reserva, com `?avatar=falha`):** não deve iniciar Unity/WebGL; deve aparecer **“usando vídeos de reserva”**, e o MP4 correspondente deve tocar até o final. O espaço vazio do avatar fica oculto.
- Se o navegador impedir a reprodução automática, use o controle de reprodução do vídeo e anote a intervenção. Os vídeos são silenciosos e têm controles.
- Para cada tentativa, confira visualmente a sinalização completa; preferencialmente peça a uma pessoa que saiba Libras para validar. Arquivo existente, glosa exibida ou botão habilitado não comprovam correção linguística.

## Como preencher

Cada linha abaixo é um **par de execuções**, uma N e uma R. Faça 10 tentativas de cada frase por entrada e aparelho: **80 pares / 160 execuções ao todo**. Nenhum resultado está preenchido antecipadamente.

1. Na página normal, execute as 10 tentativas de uma combinação. Para voz, clique **Falar**, diga somente a frase e encerre a captura se necessário. Para atalho, clique no botão da frase. Não substitua tentativa de voz por digitação.
2. Aguarde o sinal terminar antes de iniciar a próxima tentativa. Marque **S** (sucesso) ou **F** (falha) em texto N, glosa N e avatar N. Registre inclusive falhas, travamentos e reconhecimentos incorretos.
3. Recarregue a página com `?avatar=falha`, repita as 10 tentativas e preencha texto R, glosa R e vídeo R. Na coluna N / R, por exemplo, `S / F` indica normal correto e reserva incorreta.
4. Repita para a outra frase, para a outra entrada e no outro aparelho. No celular, a tabela pode exigir rolagem horizontal.
5. Aceite de cada combinação: **10/10 execuções corretas em N e 10/10 em R**, sem perder repetições ou travar a fila. Uma execução correta exige texto, glosa e sinalização corretos. Registre problemas antes de repetir uma rodada; não descarte erros para completar dez acertos.
6. O aceite físico de microfone, navegador móvel e qualidade dos sinais precisa ser executado nos aparelhos. Testes automatizados com eventos de voz simulados não substituem esta tabela.

## Cobertura dos vídeos de reserva

Conferência dos arquivos locais em 29/11/2026. As dez entradas de `src/voz-para-libras/frases.json` têm MP4 em `public/sinais/`.

| Frase normalizada | Arquivo | Situação |
| --- | --- | --- |
| oi | oi.mp4 | Presente |
| bom dia | bom-dia.mp4 | Presente |
| boa tarde | boa-tarde.mp4 | Presente |
| boa noite | boa-noite.mp4 | Presente |
| tudo bem | tudo-bem.mp4 | Presente |
| obrigado | obrigado.mp4 | Presente |
| por favor | por-favor.mp4 | Presente |
| tchau | tchau.mp4 | Presente |
| sim | sim.mp4 | Presente |
| não | não.mp4 | Presente |

**Frases do dicionário sem vídeo: nenhuma nesta versão.** A existência do arquivo não certifica a sinalização em Libras.

A reserva mantém expressões juntas e só reproduz entradas inteiramente cobertas pelo dicionário. Por exemplo, “bom dia Maria” é exibida como **“sinal ainda não disponível”**, sem tradução parcial. Isso não limita o texto aceito pelo avatar no modo normal.

## Testes adicionais da reserva

| Verificação | Procedimento | Esperado | Resultado |
| --- | --- | --- | --- |
| Fora do dicionário | Em R, digite “bom dia Maria” e envie | “sinal ainda não disponível”; sem vídeo parcial | __ |
| MP4 ausente | Em R, bloqueie a requisição `*/sinais/bom-dia.mp4` pelo DevTools, desative cache e recarregue; envie “bom dia” | “sinal ainda não disponível”, sem mensagem técnica de erro | __ |
| Recuperação | Remova o bloqueio, recarregue R e envie “bom dia” | Vídeo reproduz normalmente | __ |
| Próxima frase após falha | Com somente bom-dia.mp4 bloqueado, envie “bom dia” e depois “tudo bem?” | Aviso amigável para a primeira e reprodução da segunda | __ |
| Repetir | Depois de concluir um vídeo em R, clique Repetir | Repete a frase inteira | __ |
| Voltar ao avatar | Remova `avatar=falha` da URL e recarregue | Avatar 3D volta a ser o padrão | __ |

Não apague nem renomeie os arquivos para simular ausência: o bloqueio de requisições do navegador é suficiente. O parâmetro é próprio da tela **Voz → Libras**, não da página inicial.

## Registro das tentativas

### Notebook · Voz (microfone) · “bom dia”

| Tentativa | Texto correto N / R | Glosa correta N / R | Avatar sinalizou (N) | Vídeo de reserva funcionou (R) | Observações |
| ---: | --- | --- | --- | --- | --- |
| 1 | __ / __ | __ / __ | __ | __ | __ |
| 2 | __ / __ | __ / __ | __ | __ | __ |
| 3 | __ / __ | __ / __ | __ | __ | __ |
| 4 | __ / __ | __ / __ | __ | __ | __ |
| 5 | __ / __ | __ / __ | __ | __ | __ |
| 6 | __ / __ | __ / __ | __ | __ | __ |
| 7 | __ / __ | __ / __ | __ | __ | __ |
| 8 | __ / __ | __ / __ | __ | __ | __ |
| 9 | __ / __ | __ / __ | __ | __ | __ |
| 10 | __ / __ | __ / __ | __ | __ | __ |

Resultado: normal __/10; reserva __/10. Aparelho/modelo: __. Sistema/navegador/versão: __. Data e versão/commit testado: __.

### Notebook · Voz (microfone) · “tudo bem?”

| Tentativa | Texto correto N / R | Glosa correta N / R | Avatar sinalizou (N) | Vídeo de reserva funcionou (R) | Observações |
| ---: | --- | --- | --- | --- | --- |
| 1 | __ / __ | __ / __ | __ | __ | __ |
| 2 | __ / __ | __ / __ | __ | __ | __ |
| 3 | __ / __ | __ / __ | __ | __ | __ |
| 4 | __ / __ | __ / __ | __ | __ | __ |
| 5 | __ / __ | __ / __ | __ | __ | __ |
| 6 | __ / __ | __ / __ | __ | __ | __ |
| 7 | __ / __ | __ / __ | __ | __ | __ |
| 8 | __ / __ | __ / __ | __ | __ | __ |
| 9 | __ / __ | __ / __ | __ | __ | __ |
| 10 | __ / __ | __ / __ | __ | __ | __ |

Resultado: normal __/10; reserva __/10. Aparelho/modelo: __. Sistema/navegador/versão: __. Data e versão/commit testado: __.

### Notebook · Botão de atalho · “bom dia”

| Tentativa | Texto correto N / R | Glosa correta N / R | Avatar sinalizou (N) | Vídeo de reserva funcionou (R) | Observações |
| ---: | --- | --- | --- | --- | --- |
| 1 | __ / __ | __ / __ | __ | __ | __ |
| 2 | __ / __ | __ / __ | __ | __ | __ |
| 3 | __ / __ | __ / __ | __ | __ | __ |
| 4 | __ / __ | __ / __ | __ | __ | __ |
| 5 | __ / __ | __ / __ | __ | __ | __ |
| 6 | __ / __ | __ / __ | __ | __ | __ |
| 7 | __ / __ | __ / __ | __ | __ | __ |
| 8 | __ / __ | __ / __ | __ | __ | __ |
| 9 | __ / __ | __ / __ | __ | __ | __ |
| 10 | __ / __ | __ / __ | __ | __ | __ |

Resultado: normal __/10; reserva __/10. Aparelho/modelo: __. Sistema/navegador/versão: __. Data e versão/commit testado: __.

### Notebook · Botão de atalho · “tudo bem?”

| Tentativa | Texto correto N / R | Glosa correta N / R | Avatar sinalizou (N) | Vídeo de reserva funcionou (R) | Observações |
| ---: | --- | --- | --- | --- | --- |
| 1 | __ / __ | __ / __ | __ | __ | __ |
| 2 | __ / __ | __ / __ | __ | __ | __ |
| 3 | __ / __ | __ / __ | __ | __ | __ |
| 4 | __ / __ | __ / __ | __ | __ | __ |
| 5 | __ / __ | __ / __ | __ | __ | __ |
| 6 | __ / __ | __ / __ | __ | __ | __ |
| 7 | __ / __ | __ / __ | __ | __ | __ |
| 8 | __ / __ | __ / __ | __ | __ | __ |
| 9 | __ / __ | __ / __ | __ | __ | __ |
| 10 | __ / __ | __ / __ | __ | __ | __ |

Resultado: normal __/10; reserva __/10. Aparelho/modelo: __. Sistema/navegador/versão: __. Data e versão/commit testado: __.

### Celular · Voz (microfone) · “bom dia”

| Tentativa | Texto correto N / R | Glosa correta N / R | Avatar sinalizou (N) | Vídeo de reserva funcionou (R) | Observações |
| ---: | --- | --- | --- | --- | --- |
| 1 | __ / __ | __ / __ | __ | __ | __ |
| 2 | __ / __ | __ / __ | __ | __ | __ |
| 3 | __ / __ | __ / __ | __ | __ | __ |
| 4 | __ / __ | __ / __ | __ | __ | __ |
| 5 | __ / __ | __ / __ | __ | __ | __ |
| 6 | __ / __ | __ / __ | __ | __ | __ |
| 7 | __ / __ | __ / __ | __ | __ | __ |
| 8 | __ / __ | __ / __ | __ | __ | __ |
| 9 | __ / __ | __ / __ | __ | __ | __ |
| 10 | __ / __ | __ / __ | __ | __ | __ |

Resultado: normal __/10; reserva __/10. Aparelho/modelo: __. Sistema/navegador/versão: __. Data e versão/commit testado: __.

### Celular · Voz (microfone) · “tudo bem?”

| Tentativa | Texto correto N / R | Glosa correta N / R | Avatar sinalizou (N) | Vídeo de reserva funcionou (R) | Observações |
| ---: | --- | --- | --- | --- | --- |
| 1 | __ / __ | __ / __ | __ | __ | __ |
| 2 | __ / __ | __ / __ | __ | __ | __ |
| 3 | __ / __ | __ / __ | __ | __ | __ |
| 4 | __ / __ | __ / __ | __ | __ | __ |
| 5 | __ / __ | __ / __ | __ | __ | __ |
| 6 | __ / __ | __ / __ | __ | __ | __ |
| 7 | __ / __ | __ / __ | __ | __ | __ |
| 8 | __ / __ | __ / __ | __ | __ | __ |
| 9 | __ / __ | __ / __ | __ | __ | __ |
| 10 | __ / __ | __ / __ | __ | __ | __ |

Resultado: normal __/10; reserva __/10. Aparelho/modelo: __. Sistema/navegador/versão: __. Data e versão/commit testado: __.

### Celular · Botão de atalho · “bom dia”

| Tentativa | Texto correto N / R | Glosa correta N / R | Avatar sinalizou (N) | Vídeo de reserva funcionou (R) | Observações |
| ---: | --- | --- | --- | --- | --- |
| 1 | __ / __ | __ / __ | __ | __ | __ |
| 2 | __ / __ | __ / __ | __ | __ | __ |
| 3 | __ / __ | __ / __ | __ | __ | __ |
| 4 | __ / __ | __ / __ | __ | __ | __ |
| 5 | __ / __ | __ / __ | __ | __ | __ |
| 6 | __ / __ | __ / __ | __ | __ | __ |
| 7 | __ / __ | __ / __ | __ | __ | __ |
| 8 | __ / __ | __ / __ | __ | __ | __ |
| 9 | __ / __ | __ / __ | __ | __ | __ |
| 10 | __ / __ | __ / __ | __ | __ | __ |

Resultado: normal __/10; reserva __/10. Aparelho/modelo: __. Sistema/navegador/versão: __. Data e versão/commit testado: __.

### Celular · Botão de atalho · “tudo bem?”

| Tentativa | Texto correto N / R | Glosa correta N / R | Avatar sinalizou (N) | Vídeo de reserva funcionou (R) | Observações |
| ---: | --- | --- | --- | --- | --- |
| 1 | __ / __ | __ / __ | __ | __ | __ |
| 2 | __ / __ | __ / __ | __ | __ | __ |
| 3 | __ / __ | __ / __ | __ | __ | __ |
| 4 | __ / __ | __ / __ | __ | __ | __ |
| 5 | __ / __ | __ / __ | __ | __ | __ |
| 6 | __ / __ | __ / __ | __ | __ | __ |
| 7 | __ / __ | __ / __ | __ | __ | __ |
| 8 | __ / __ | __ / __ | __ | __ | __ |
| 9 | __ / __ | __ / __ | __ | __ | __ |
| 10 | __ / __ | __ / __ | __ | __ | __ |

Resultado: normal __/10; reserva __/10. Aparelho/modelo: __. Sistema/navegador/versão: __. Data e versão/commit testado: __.

## Verificação automatizada

Execute `npm test` e `npm run build`. Os testes cobrem a fila, repetição, falha real e simulada, aviso de reserva, frase não coberta, erro de MP4 e presença dos dez arquivos MP4. Glosa e reconhecimento de voz mantêm seus testes existentes.

