# Créditos e licenças da entrega

Conferência em **30/11/2026**, baseada nos arquivos distribuídos e no lockfile desta cópia. Não foi escolhida uma licença nova para o código autoral do projeto. Este inventário distingue texto de licença lido, declaração de metadados e pontos ainda sem confirmação.

## Componentes principais e recursos

| Componente / crédito | Licença encontrada | Evidência e limite da confirmação |
| --- | --- | --- |
| Projeto VLibras, runtime do repositório spbgovbr-vlibras/vlibras-web-browsers, revisão d79ca86ad09109e77887537aa96cd485c89037e1 | GNU LGPL versão 3 | [LICENSE incluído](../public/vlibras/unity/LICENSE). O texto não permite concluir sozinho se a aplicação usa a variante SPDX “only” ou “or-later”. |
| MediaPipe / Google, @mediapipe/tasks-vision 1.2.3 | Apache-2.0, com aviso adicional para utilitários UTF | O package.json declara Apache-2.0, mas o pacote instalado não tem LICENSE próprio. [Cópia incluída em public](../public/mediapipe/LICENSE) contém Apache 2.0 e o aviso de Rob Pike, Ken Thompson / Lucent Technologies para os arquivos UTF indicados; preservar o texto completo. |
| Vite / VoidZero e contribuidores, 8.3.6 | MIT no núcleo | node_modules/vite/LICENSE.md; inclui licenças próprias dos componentes incorporados, listados abaixo. |
| Vitest / VoidZero e contribuidores, 5.1.0 | MIT no núcleo | node_modules/vitest/LICENSE.md; inclui licenças próprias dos componentes incorporados. |
| Rolldown / VoidZero e contribuidores, 1.2.16 | MIT no núcleo; dois avisos MIT de terceiros | node_modules/rolldown/LICENSE e THIRD-PARTY-LICENSE: atribuições ao Rollup (2017) e a Evan Wallace (2020). O segundo aviso não nomeia um pacote; não inferimos seu nome. Preservar os dois avisos. |
| Lightning CSS, 1.33.0 | MPL-2.0 | node_modules/lightningcss/LICENSE e licença da variante Windows instalada. |

## Pontos que precisam de confirmação específica

- **Modelo hand_landmarker.task:** existe uma cópia da Apache 2.0 na pasta MediaPipe, mas não há ficha de licença específica do modelo neste repositório. Não inferimos automaticamente a licença dos pesos pela licença do SDK. Conferir a distribuição/ficha do [modelo oficial](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) e os avisos do projeto MediaPipe.
- **Avatar, animações e runtime Unity/WebGL:** há a LGPL v3 do componente VLibras, mas não foram encontrados avisos separados que esclareçam todos os direitos dos modelos 3D, sinais e partes do motor Unity. Conferir os responsáveis e os avisos da [revisão de origem](https://github.com/spbgovbr-vlibras/vlibras-web-browsers/tree/d79ca86ad09109e77887537aa96cd485c89037e1/public/unity). O pacote local contém a LGPL; não localizamos uma cópia separada da GPL v3 que seu texto incorpora por referência.
- **MediaPipe sem LICENSE no pacote npm:** a declaração Apache-2.0 foi conferida no package.json; para comparar a cópia mantida em public, consultar o [LICENSE do projeto MediaPipe](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE) e a versão do fornecedor correspondente ao pacote.
- **Binding nativo do Rolldown:** a variante Windows instalada declara MIT, mas não traz LICENSE separado. Conferir node_modules/rolldown/LICENSE, THIRD-PARTY-LICENSE e o [repositório do Rolldown](https://github.com/rolldown/rolldown) para os avisos aplicáveis ao binário.
- **Vídeos MP4 e base de gestos fornecidos pelo usuário:** não há licença ou autorização de redistribuição registrada nos arquivos. Não atribuímos MIT, Apache ou LGPL a eles. Registrar autoria, autorização de uso de imagem/distribuição e condições antes de redistribuir a terceiros.
- **Código autoral do aplicativo:** não foi encontrado LICENSE na raiz nem licença declarada no package.json. As licenças das dependências não definem automaticamente a licença do projeto. Cabe aos responsáveis defini-la.
- **Pacotes opcionais de outras plataformas:** não estão instalados neste Windows. Sua licença foi transcrita do lockfile, não confirmada por um arquivo local; conferir o pacote da mesma versão na plataforma de destino.

Licença de software, termos de serviço e validação linguística são assuntos diferentes. Os arquivos locais de licença não esclarecem todos os termos de serviço nem comprovam validação linguística; esses pontos não foram inferidos.

## Pacotes npm instalados

Cada arquivo LICENSE/LICENCE listado foi lido. A licença principal foi confrontada com o texto; avisos compostos permanecem nos originais. Os caminhos são relativos à raiz do projeto e ficam disponíveis após npm ci. node_modules não é publicado no GitHub Pages.

| Pacote | Versão | Licença principal | Evidência |
| --- | --- | --- | --- |
| @jridgewell/resolve-uri | 3.1.2 | MIT | `node_modules/@jridgewell/resolve-uri/LICENSE` |
| @jridgewell/sourcemap-codec | 1.6.0 | MIT | `node_modules/@jridgewell/sourcemap-codec/LICENSE` |
| @jridgewell/trace-mapping | 0.3.31 | MIT | `node_modules/@jridgewell/trace-mapping/LICENSE` |
| @mediapipe/tasks-vision | 1.2.3 | Apache-2.0 | Sem arquivo LICENSE no pacote; declaração em `node_modules/@mediapipe/tasks-vision/package.json`; cópia Apache-2.0 com aviso adicional em `public/mediapipe/LICENSE` |
| @oxc-project/types | 0.156.0 | MIT | `node_modules/@oxc-project/types/LICENSE` |
| @rolldown/binding-win32-x64-msvc | 1.2.16 | MIT | Sem arquivo LICENSE no pacote; declaração em `node_modules/@rolldown/binding-win32-x64-msvc/package.json` |
| @rolldown/pluginutils | 1.0.1 | MIT | `node_modules/@rolldown/pluginutils/LICENSE` |
| @types/chai | 5.2.3 | MIT | `node_modules/@types/chai/LICENSE` |
| @types/deep-eql | 4.0.2 | MIT | `node_modules/@types/deep-eql/LICENSE` |
| @types/estree | 1.0.10 | MIT | `node_modules/@types/estree/LICENSE` |
| @vitest/mocker | 5.1.0 | MIT | `node_modules/@vitest/mocker/LICENSE` |
| @vitest/spy | 5.1.0 | MIT | `node_modules/@vitest/spy/LICENSE` |
| assertion-error | 2.0.1 | MIT | `node_modules/assertion-error/LICENSE` |
| chai | 6.3.0 | MIT | `node_modules/chai/LICENSE` |
| detect-libc | 2.1.2 | Apache-2.0 | `node_modules/detect-libc/LICENSE` |
| es-module-lexer | 2.3.2 | MIT | `node_modules/es-module-lexer/LICENSE` |
| estree-walker | 3.0.3 | MIT | `node_modules/estree-walker/LICENSE` |
| expect-type | 1.4.0 | Apache-2.0 | `node_modules/expect-type/LICENSE` |
| fdir | 6.5.0 | MIT | `node_modules/fdir/LICENSE` |
| lightningcss | 1.33.0 | MPL-2.0 | `node_modules/lightningcss/LICENSE` |
| lightningcss-win32-x64-msvc | 1.33.0 | MPL-2.0 | `node_modules/lightningcss-win32-x64-msvc/LICENSE` |
| magic-string | 1.4.5 | MIT | `node_modules/magic-string/LICENSE` |
| nanoid | 3.3.20 | MIT | `node_modules/nanoid/LICENSE` |
| obug | 3.0.0 | MIT | `node_modules/obug/LICENSE` |
| picocolors | 1.1.1 | ISC | `node_modules/picocolors/LICENSE` |
| picomatch | 4.0.7 | MIT | `node_modules/picomatch/LICENSE` |
| postcss | 8.5.32 | MIT | `node_modules/postcss/LICENSE` |
| rolldown | 1.2.16 | MIT | `node_modules/rolldown/LICENSE`; `node_modules/rolldown/THIRD-PARTY-LICENSE` |
| source-map-js | 1.2.2 | BSD-3-Clause | `node_modules/source-map-js/LICENSE` |
| std-env | 4.3.0 | MIT | `node_modules/std-env/LICENCE` |
| tinybench | 6.2.3 | MIT | `node_modules/tinybench/LICENSE` |
| tinyexec | 1.3.1 | MIT | `node_modules/tinyexec/LICENSE` |
| tinyglobby | 0.2.17 | MIT | `node_modules/tinyglobby/LICENSE` |
| vite | 8.3.6 | MIT | `node_modules/vite/LICENSE.md` |
| vitest | 5.1.0 | MIT | `node_modules/vitest/LICENSE.md` |
| why-is-node-running | 3.2.1 | MIT | `node_modules/why-is-node-running/LICENSE` |

## Pacotes opcionais do lockfile não instalados aqui

| Pacote | Versão | Licença declarada | Evidência |
| --- | --- | --- | --- |
| @rolldown/binding-android-arm-eabi | 1.2.16 | MIT | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| @rolldown/binding-android-arm64 | 1.2.16 | MIT | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| @rolldown/binding-darwin-arm64 | 1.2.16 | MIT | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| @rolldown/binding-darwin-x64 | 1.2.16 | MIT | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| @rolldown/binding-freebsd-x64 | 1.2.16 | MIT | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| @rolldown/binding-linux-arm-gnueabihf | 1.2.16 | MIT | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| @rolldown/binding-linux-arm64-gnu | 1.2.16 | MIT | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| @rolldown/binding-linux-arm64-musl | 1.2.16 | MIT | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| @rolldown/binding-linux-ppc64-gnu | 1.2.16 | MIT | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| @rolldown/binding-linux-s390x-gnu | 1.2.16 | MIT | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| @rolldown/binding-linux-x64-gnu | 1.2.16 | MIT | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| @rolldown/binding-linux-x64-musl | 1.2.16 | MIT | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| @rolldown/binding-openharmony-arm64 | 1.2.16 | MIT | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| @rolldown/binding-win32-arm64-msvc | 1.2.16 | MIT | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| fsevents | 2.3.3 | MIT | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| lightningcss-android-arm64 | 1.33.0 | MPL-2.0 | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| lightningcss-darwin-arm64 | 1.33.0 | MPL-2.0 | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| lightningcss-darwin-x64 | 1.33.0 | MPL-2.0 | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| lightningcss-freebsd-x64 | 1.33.0 | MPL-2.0 | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| lightningcss-linux-arm-gnueabihf | 1.33.0 | MPL-2.0 | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| lightningcss-linux-arm64-gnu | 1.33.0 | MPL-2.0 | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| lightningcss-linux-arm64-musl | 1.33.0 | MPL-2.0 | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| lightningcss-linux-x64-gnu | 1.33.0 | MPL-2.0 | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| lightningcss-linux-x64-musl | 1.33.0 | MPL-2.0 | Opcional não instalado nesta máquina; declaração em `package-lock.json` |
| lightningcss-win32-arm64-msvc | 1.33.0 | MPL-2.0 | Opcional não instalado nesta máquina; declaração em `package-lock.json` |

## Componentes incorporados pelo Vite e pelo Vitest

Transcrição dos nomes e campos License dos blocos de node_modules/vite/LICENSE.md e node_modules/vitest/LICENSE.md. As versões individuais não são informadas nesses blocos; não foram inferidas. Grupos com a mesma licença permanecem juntos. Consulte os textos completos para os avisos de autoria.

| Pacote que incorpora | Componentes | Licença(s) no bloco |
| --- | --- | --- |
| vite | @jridgewell/gen-mapping, @jridgewell/remapping, @jridgewell/sourcemap-codec, @jridgewell/trace-mapping | MIT |
| vite | @jridgewell/resolve-uri | MIT |
| vite | @polka/compression | MIT |
| vite | @polka/url | MIT |
| vite | @rollup/plugin-alias, @rollup/plugin-dynamic-import-vars, @rollup/pluginutils | MIT |
| vite | @vitest/utils | MIT |
| vite | @voidzero-dev/vite-task-client | MIT |
| vite | anymatch | ISC |
| vite | artichokie | MIT |
| vite | binary-extensions | MIT |
| vite | braces, fill-range, is-number | MIT |
| vite | bundle-name, default-browser, default-browser-id, define-lazy-prop, is-docker, is-inside-container, is-wsl, open, run-applescript, wsl-utils | MIT |
| vite | cac | MIT |
| vite | chokidar | MIT |
| vite | connect | MIT |
| vite | convert-source-map | MIT |
| vite | cors | MIT |
| vite | cssesc | MIT |
| vite | dotenv-expand | BSD-2-Clause |
| vite | ee-first | MIT |
| vite | encodeurl | MIT |
| vite | entities | BSD-2-Clause |
| vite | es-module-lexer | MIT |
| vite | escape-html | MIT |
| vite | estree-walker | MIT |
| vite | etag | MIT |
| vite | finalhandler | MIT |
| vite | follow-redirects | MIT |
| vite | fresh-import | MIT |
| vite | generic-names | MIT |
| vite | glob-parent | ISC |
| vite | host-validation-middleware | MIT |
| vite | http-proxy-3 | MIT |
| vite | icss-utils | ISC |
| vite | is-binary-path | MIT |
| vite | is-extglob | MIT |
| vite | is-glob | MIT |
| vite | is-reference | MIT |
| vite | js-tokens | MIT |
| vite | launch-editor, launch-editor-middleware | MIT |
| vite | lilconfig | MIT |
| vite | loader-utils | MIT |
| vite | lodash.camelcase | MIT |
| vite | magic-string | MIT |
| vite | mlly, ufo | MIT |
| vite | mrmime | MIT |
| vite | normalize-path | MIT |
| vite | object-assign | MIT |
| vite | obug | MIT |
| vite | on-finished | MIT |
| vite | parse5 | MIT |
| vite | parseurl | MIT |
| vite | periscopic | MIT |
| vite | picocolors | ISC |
| vite | postcss-import | MIT |
| vite | postcss-load-config | MIT |
| vite | postcss-modules | MIT |
| vite | postcss-modules-extract-imports | ISC |
| vite | postcss-modules-local-by-default | MIT |
| vite | postcss-modules-scope | ISC |
| vite | postcss-modules-values | ISC |
| vite | postcss-selector-parser | MIT |
| vite | postcss-value-parser | MIT |
| vite | readdirp | MIT |
| vite | resolve.exports, totalist | MIT |
| vite | shell-quote | MIT |
| vite | sirv | MIT |
| vite | statuses | MIT |
| vite | std-env | MIT |
| vite | string-hash | CC0-1.0 |
| vite | strip-literal | MIT |
| vite | tinyexec | MIT |
| vite | to-regex-range | MIT |
| vite | unpipe | MIT |
| vite | util-deprecate | MIT |
| vite | utils-merge | MIT |
| vite | vary | MIT |
| vite | ws | MIT |
| vite | zimmerframe | MIT |
| vitest | @antfu/install-pkg | MIT |
| vitest | @bomb.sh/tab | MIT |
| vitest | @jridgewell/resolve-uri | MIT |
| vitest | @jridgewell/sourcemap-codec | MIT |
| vitest | @jridgewell/trace-mapping | MIT |
| vitest | @sinonjs/commons | BSD-3-Clause |
| vitest | @sinonjs/fake-timers | BSD-3-Clause |
| vitest | acorn | MIT |
| vitest | acorn-walk | MIT |
| vitest | birpc | MIT |
| vitest | cac | MIT |
| vitest | convert-source-map | MIT |
| vitest | diff-sequences | MIT |
| vitest | flatted | ISC |
| vitest | js-tokens | MIT |
| vitest | kleur | MIT |
| vitest | local-pkg | MIT |
| vitest | mime | MIT |
| vitest | mlly | MIT |
| vitest | natural-compare | MIT |
| vitest | package-manager-detector | MIT |
| vitest | pathe | MIT |
| vitest | prompts | MIT |
| vitest | quansync | MIT |
| vitest | react-is | MIT |
| vitest | sisteransi | MIT |
| vitest | strip-literal | MIT |
| vitest | tinyhighlight | MIT |
| vitest | tinyrainbow | MIT |
| vitest | type-detect | MIT |
| vitest | ufo | MIT |
| vitest | ws | MIT |

## Registro dos materiais próprios

| Material | Autor/responsável | Permissão/licença e escopo | Data |
| --- | --- | --- | --- |
| MP4 de reserva | A preencher | A confirmar | A preencher |
| Base de exemplos de formas de mão | A preencher | A confirmar | A preencher |
| Código autoral do aplicativo | A preencher | A definir | A preencher |

Este inventário não substitui os arquivos de licença e seus avisos. Não remove nem altera as licenças existentes.
