import { wrap, Remote } from 'comlink'
import type { HeicWorkerApi } from '../workers/heic-worker'

// Worker 实例和 API
let worker: Worker | null = null
let workerApi: Remote<HeicWorkerApi> | null = null

// Share in-flight conversions. Each viewer owns its own short-lived object URL.
const pending = new Map<string, Promise<Blob>>()

/**
 * 初始化 Worker
 */
const initWorker = () => {
  if (workerApi) {
    return workerApi
  }

  // 创建 Worker 实例
  worker = new Worker(new URL('./heic-worker.js', import.meta.url), {
    type: 'module',
  })

  // 使用 Comlink 包装 Worker
  workerApi = wrap<HeicWorkerApi>(worker)

  return workerApi
}

export async function loadHEIC(heicUrl: string): Promise<Blob> {
  let conversion = pending.get(heicUrl)
  if (!conversion) {
    conversion = initWorker().convertHEICToBlob(heicUrl).finally(() => pending.delete(heicUrl))
    pending.set(heicUrl, conversion)
  }
  return conversion
}
