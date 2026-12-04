import { DrawingUtils, FilesetResolver, HandLandmarker, PoseLandmarker } from '@mediapipe/tasks-vision'

/*
 * Rastreador de mãos e corpo para os sinais com as duas mãos.
 *
 * Igual ao maos.js (modelos locais em public/mediapipe, GPU com volta para CPU,
 * um resultado por quadro novo do vídeo), mas roda também o modelo de pose
 * (pose_landmarker_lite.task) e desenha o tronco e o rosto atrás das mãos.
 *
 * criarRastreadorCorpo(video, canvas, { aoResultado, aoMedir, aoErro, pose? })
 *   aoResultado({ maos, pose }) a cada quadro novo (para lerCorpo de corpo.js);
 *     com a pose desligada, pose vem vazia ({ landmarks: [] })
 *   aoMedir({ fps, maos, corpo }) uma vez por segundo
 *   pose: começa com a pose ligada (padrão) ou desligada
 *   → { iniciar(), parar(), usarPose(ligada) }
 *   usarPose(true) carrega o modelo de pose na primeira vez (Promise); usarPose(false)
 *   para de rodar a pose sem descarregá-la. Assim a tela de Libras → Voz só paga
 *   pela pose quando alguém escolhe os sinais com movimento.
 */

// Só tronco, braços e rosto (pontos 0 a 16 da pose).
const CONEXOES_TRONCO = PoseLandmarker.POSE_CONNECTIONS.filter(({ start, end }) => start <= 16 && end <= 16)
const SEM_POSE = Object.freeze({ landmarks: [], worldLandmarks: [] })

export async function criarRastreadorCorpo(video, canvas, { aoMedir = () => {}, aoErro = () => {}, aoResultado = () => {}, pose: comPose = true } = {}) {
  const base = `${import.meta.env.BASE_URL}mediapipe/`
  const arquivos = await FilesetResolver.forVisionTasks(`${base}wasm`)
  async function criar(Tarefa, modelo, extra) {
    const opcoes = { baseOptions: { modelAssetPath: `${base}${modelo}`, delegate: 'GPU' }, runningMode: 'VIDEO', ...extra }
    try {
      return await Tarefa.createFromOptions(arquivos, opcoes)
    } catch {
      // Alguns aparelhos não oferecem um contexto WebGL compatível.
      return Tarefa.createFromOptions(arquivos, { ...opcoes, baseOptions: { ...opcoes.baseOptions, delegate: 'CPU' } })
    }
  }
  const criarPose = () => criar(PoseLandmarker, 'pose_landmarker_lite.task', { numPoses: 1 })
  const detectorMaos = await criar(HandLandmarker, 'hand_landmarker.task', { numHands: 2 })
  let detectorPose = null, poseLigada = comPose, criandoPose = null
  if (comPose) {
    try {
      detectorPose = await criarPose()
    } catch (erro) {
      detectorMaos.close()
      throw erro
    }
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) { detectorMaos.close(); detectorPose?.close(); throw new Error('Canvas indisponível neste navegador.') }
  const desenho = new DrawingUtils(ctx)
  let quadro = null, fechado = false, ultimoTempoVideo = -1
  let inicioMedicao = performance.now(), quadros = 0, totalMaos = 0, corpoVisivel = false

  function usarPose(ligada) {
    poseLigada = ligada
    if (!ligada || detectorPose || fechado) return Promise.resolve()
    criandoPose ??= criarPose()
      .then(detector => { if (fechado) detector.close(); else detectorPose = detector })
      .finally(() => { criandoPose = null })
    return criandoPose
  }

  function parar() {
    if (fechado) return
    fechado = true
    cancelAnimationFrame(quadro)
    detectorMaos.close()
    detectorPose?.close()
    desenho.close()
    if (quadro !== null) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      aoMedir({ fps: 0, maos: 0, corpo: false })
    }
  }

  function processar() {
    if (fechado) return
    try {
      const agora = performance.now()
      if (video.readyState >= 2 && video.videoWidth && video.currentTime !== ultimoTempoVideo) {
        ultimoTempoVideo = video.currentTime
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
        }
        const maos = detectorMaos.detectForVideo(video, agora)
        const pose = poseLigada && detectorPose ? detectorPose.detectForVideo(video, agora) : SEM_POSE
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        for (const pontos of pose.landmarks) {
          desenho.drawConnectors(pontos, CONEXOES_TRONCO, { color: '#dcebfb', lineWidth: 2 })
          desenho.drawLandmarks(pontos.slice(0, 17), { color: '#0b1f3a', fillColor: '#0b5fd8', radius: 3, lineWidth: 1 })
        }
        for (const pontos of maos.landmarks) {
          desenho.drawConnectors(pontos, HandLandmarker.HAND_CONNECTIONS, { color: '#9cc2f3', lineWidth: 3 })
          desenho.drawLandmarks(pontos, { color: '#0b1f3a', fillColor: '#ffc83d', radius: 4, lineWidth: 1 })
        }
        totalMaos = maos.landmarks.length
        corpoVisivel = pose.landmarks.length > 0
        aoResultado({ maos, pose })
        quadros += 1
      }
      if (agora - inicioMedicao >= 1000) {
        aoMedir({ fps: Math.round(quadros * 1000 / (agora - inicioMedicao)), maos: totalMaos, corpo: corpoVisivel })
        inicioMedicao = agora
        quadros = 0
      }
      quadro = requestAnimationFrame(processar)
    } catch (erro) {
      parar()
      aoErro(erro)
    }
  }

  return { iniciar() { if (!fechado && quadro === null) quadro = requestAnimationFrame(processar) }, parar, usarPose }
}
