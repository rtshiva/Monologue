/// <reference lib="webworker" />
import { env, pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers';

// Strictly offline: never contact Hugging Face or external CDNs at runtime.
// Leave wasmPaths unset so Vite serves/bundles onnxruntime-web's local .mjs/.wasm directly.
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = '/models/';
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.numThreads = 1;
}

const MODEL_ID = 'Xenova/all-MiniLM-L6-v2';

type WorkerRequest =
  | { type: 'init'; requestId: number }
  | { type: 'embed'; requestId: number; text: string };

type WorkerResponse =
  | { type: 'status'; status: 'loading' | 'ready' | 'unavailable'; message?: string }
  | { type: 'result'; requestId: number; vector: number[] }
  | { type: 'error'; requestId: number; message: string };

let extractorPromise: Promise<FeatureExtractionPipeline> | null = null;

async function getExtractor(): Promise<FeatureExtractionPipeline> {
  if (!extractorPromise) {
    self.postMessage({ type: 'status', status: 'loading' } satisfies WorkerResponse);
    extractorPromise = (async () => {
      const pipe = await pipeline('feature-extraction', MODEL_ID, {
        dtype: 'q8',
      });
      self.postMessage({ type: 'status', status: 'ready' } satisfies WorkerResponse);
      return pipe;
    })();
  }
  return extractorPromise;
}

self.addEventListener('message', async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;

  if (msg.type === 'init') {
    try {
      await getExtractor();
    } catch (err) {
      extractorPromise = null;
      self.postMessage({
        type: 'status',
        status: 'unavailable',
        message: err instanceof Error ? err.message : String(err),
      } satisfies WorkerResponse);
    }
    return;
  }

  if (msg.type === 'embed') {
    try {
      const pipe = await getExtractor();
      const output = await pipe(msg.text, { pooling: 'mean', normalize: true });
      const data = Array.from(output.data as Float32Array);
      self.postMessage({
        type: 'result',
        requestId: msg.requestId,
        vector: data,
      } satisfies WorkerResponse);
    } catch (err) {
      self.postMessage({
        type: 'error',
        requestId: msg.requestId,
        message: err instanceof Error ? err.message : String(err),
      } satisfies WorkerResponse);
    }
  }
});
