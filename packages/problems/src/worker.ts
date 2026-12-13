import { math } from './index';
import type { GenerateOptions, PracticeSetOptions } from './core/types';
interface BaseRequest { id: string | number; includeProblems?: boolean }
type Request =
  | (BaseRequest & { type: 'generateBatch'; options: GenerateOptions; count: number })
  | (BaseRequest & { type: 'generatePracticeSet'; options: PracticeSetOptions });
const scope = globalThis as unknown as { onmessage: ((e: MessageEvent<Request>) => void) | null; postMessage(message: unknown): void };
scope.onmessage = async ({ data }) => {
  try {
    if (!data || !['generateBatch', 'generatePracticeSet'].includes(data.type) || !['string', 'number'].includes(typeof data.id)) throw new Error('Unknown worker request.');
    const start = performance.now();
    const settings = { chunkSize: 1000, onProgress: (completed: number, total: number) => scope.postMessage({ id: data.id, type: 'progress', completed, total }) };
    const problems = data.type === 'generateBatch'
      ? await math.generateBatch(data.options, data.count, settings)
      : await math.generatePracticeSet(data.options, settings);
    scope.postMessage({ id: data.id, type: 'result', count: problems.length, problems: data.includeProblems === false ? [] : problems, elapsedMs: performance.now() - start });
  } catch (error) { scope.postMessage({ id: data?.id, type: 'error', message: error instanceof Error ? error.message : 'Generation failed.' }); }
};
