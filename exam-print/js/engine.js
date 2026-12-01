/** Page side of the exam print engine (engine.worker.js). */

/** The first use downloads Python, so slow connections get a generous limit. */
const TIMEOUT_MS = 120_000;

let worker;
let sequence = 0;
const waiting = new Map();

function stop(reason) {
  worker?.terminate();
  worker = undefined;
  for (const { reject } of waiting.values()) reject(new Error(reason));
  waiting.clear();
}

function start() {
  if (worker) return worker;
  worker = new Worker(new URL('./engine.worker.js', import.meta.url), { type: 'module' });
  worker.addEventListener('message', ({ data }) => {
    const request = waiting.get(data.id);
    if (!request) return;
    waiting.delete(data.id);
    if (data.error) request.reject(new Error(data.error));
    else request.resolve(data);
  });
  worker.addEventListener('error', (event) => stop(event.message || 'the PDF tool could not start'));
  return worker;
}

function ask(message) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => stop('the PDF tool took too long'), TIMEOUT_MS);
    waiting.set(id, {
      resolve: (value) => (clearTimeout(timer), resolve(value)),
      reject: (error) => (clearTimeout(timer), reject(error)),
    });
    try {
      start().postMessage({ id, ...message });
    } catch (error) {
      waiting.delete(id);
      clearTimeout(timer);
      reject(error);
    }
  });
}

let warming;

/** Download and start Python ahead of the upload. A failure shows up later. */
export function warmExamEngine() {
  warming ??= ask({}).catch(() => {
    warming = undefined;
  });
}

/** @returns {Promise<{pages: number, resized?: boolean, error?: string}>} what the file holds, or why it is refused */
export async function inspectExam(pdf) {
  return (await ask({ pdf })).info;
}

/**
 * @param {ArrayBuffer} pdf the original file
 * @param {object} options see build() in exam_print.py
 * @returns {Promise<{pdf: Uint8Array, layout: [number, boolean][][]}>} the prepared PDF and,
 *   for each of its pages, the exam pages on it and whether they are upside down
 */
export async function buildExam(pdf, options) {
  const { info, output } = await ask({ pdf, options });
  if (info.error) throw new Error(info.error);
  return { pdf: output, layout: info.layout };
}
