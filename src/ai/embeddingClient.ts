export type AiStatus = 'idle' | 'loading' | 'ready' | 'unavailable';

export const EMBEDDING_MODEL_ID = 'Xenova/all-MiniLM-L6-v2';

type PendingRequest = {
  resolve: (vector: number[]) => void;
  reject: (err: Error) => void;
};

type StatusListener = (status: AiStatus, message?: string) => void;

class EmbeddingClient {
  private worker: Worker | null = null;
  private status: AiStatus = 'idle';
  private statusMessage: string | undefined;
  private nextRequestId = 1;
  private pending = new Map<number, PendingRequest>();
  private listeners = new Set<StatusListener>();

  getStatus(): { status: AiStatus; message?: string } {
    return { status: this.status, message: this.statusMessage };
  }

  subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status, this.statusMessage);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setStatus(status: AiStatus, message?: string) {
    this.status = status;
    this.statusMessage = message;
    for (const listener of this.listeners) {
      listener(status, message);
    }
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    const worker = new Worker(
      new URL('../workers/ai.worker.ts', import.meta.url),
      { type: 'module' }
    );

    worker.addEventListener('message', (event: MessageEvent) => {
      const data = event.data;
      if (data?.type === 'status') {
        this.setStatus(data.status, data.message);
        return;
      }
      if (data?.type === 'result') {
        const req = this.pending.get(data.requestId);
        if (req) {
          this.pending.delete(data.requestId);
          req.resolve(data.vector);
        }
        return;
      }
      if (data?.type === 'error') {
        const req = this.pending.get(data.requestId);
        if (req) {
          this.pending.delete(data.requestId);
          req.reject(new Error(data.message || 'Embedding failed'));
        }
      }
    });

    worker.addEventListener('error', (err) => {
      this.setStatus('unavailable', err.message || 'AI worker failed');
      for (const [, req] of this.pending) {
        req.reject(new Error('AI worker unavailable'));
      }
      this.pending.clear();
    });

    this.worker = worker;
    return worker;
  }

  init(): void {
    if (this.status === 'loading' || this.status === 'ready') return;
    try {
      const worker = this.ensureWorker();
      worker.postMessage({ type: 'init', requestId: 0 });
    } catch (err) {
      this.setStatus(
        'unavailable',
        err instanceof Error ? err.message : 'Worker init failed'
      );
    }
  }

  async embed(text: string): Promise<number[]> {
    const trimmed = text.trim();
    if (!trimmed) throw new Error('Cannot embed empty text');
    if (this.status === 'unavailable') {
      throw new Error(this.statusMessage || 'Offline AI model unavailable');
    }

    const worker = this.ensureWorker();
    const requestId = this.nextRequestId++;
    return new Promise<number[]>((resolve, reject) => {
      this.pending.set(requestId, { resolve, reject });
      worker.postMessage({ type: 'embed', requestId, text: trimmed });
    });
  }
}

export const embeddingClient = new EmbeddingClient();

/**
 * Cosine similarity between two normalized or unnormalized numeric vectors.
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}
