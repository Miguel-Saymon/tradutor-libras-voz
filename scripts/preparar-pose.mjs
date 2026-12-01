// Execute uma vez com internet. O site usa apenas o arquivo local gerado.
// Baixa o modelo de pose do MediaPipe (corpo e rosto, usado pelos sinais com as duas mãos).
// O WASM é o mesmo das mãos (npm run preparar:maos).
import { mkdir, writeFile, rename } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const raiz = new URL('../', import.meta.url)
const destino = new URL('public/mediapipe/', raiz)
const modelo = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'
// SHA-256 registrado no primeiro download (30/11/2026, 5.777.746 bytes).
const esperado = '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a'

await mkdir(destino, { recursive: true })
const resposta = await fetch(modelo)
if (!resposta.ok) throw new Error(`Falha ao baixar modelo: HTTP ${resposta.status}`)
const dados = new Uint8Array(await resposta.arrayBuffer())
const hash = createHash('sha256').update(dados).digest('hex')
if (esperado && hash !== esperado) {
  throw new Error(`O modelo baixado (SHA-256 ${hash}) difere da versão validada. Confira a origem antes de substituir o arquivo local.`)
}
await writeFile(new URL('pose_landmarker_lite.task.tmp', destino), dados)
await rename(new URL('pose_landmarker_lite.task.tmp', destino), new URL('pose_landmarker_lite.task', destino))
console.log(`Modelo de pose (${dados.byteLength} bytes, SHA-256 ${hash}) em ${fileURLToPath(destino)}`)
