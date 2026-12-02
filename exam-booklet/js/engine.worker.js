/**
 * Worker that prepares exam PDFs for printing (py/exam_print.py) with
 * Pyodide and pypdf. Python itself comes from the jsDelivr CDN; the PDF never
 * leaves the browser.
 */
const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';
const PYPDF = new URL('../vendor/pypdf/pypdf-5.9.0.zip', import.meta.url);
const SCRIPT = new URL('../py/exam_print.py', import.meta.url);
const INPUT = '/tmp/exam.pdf';
const OUTPUT = '/tmp/exam-print.pdf';

let engine;
let canDecrypt = false;

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.arrayBuffer();
}

async function start() {
  const { loadPyodide } = await import(`${PYODIDE}pyodide.mjs`);
  const [python, library, script] = await Promise.all([loadPyodide({ indexURL: PYODIDE }), download(PYPDF), download(SCRIPT)]);
  const packages = python.runPython('import site; site.getsitepackages()[0]');
  python.unpackArchive(library, 'zip', { extractDir: packages });
  python.FS.writeFile(`${packages}/exam_print.py`, new Uint8Array(script));
  python.pyimport('exam_print').destroy();
  return python;
}

function load() {
  engine ??= start().catch((error) => {
    engine = undefined; // try again on the next request
    throw error;
  });
  return engine;
}

/** Encrypted files need one more package; pypdf has to be imported again to see it. */
async function allowDecryption(python) {
  if (canDecrypt) return;
  const problems = [];
  await python.loadPackage(['cryptography'], { errorCallback: (message) => problems.push(message) });
  if (problems.length) throw new Error(problems.join('\n'));
  python.runPython(`
import sys
for name in [n for n in sys.modules if n == 'exam_print' or n.split('.')[0] == 'pypdf']:
    del sys.modules[name]
`);
  canDecrypt = true;
}

async function run(buffer, options) {
  const python = await load();
  const bytes = new Uint8Array(buffer);
  if (new TextDecoder('latin1').decode(bytes).includes('/Encrypt')) await allowDecryption(python);
  python.FS.writeFile(INPUT, bytes);
  const module = python.pyimport('exam_print');
  try {
    const info = JSON.parse(module.run(INPUT, OUTPUT, options ? JSON.stringify(options) : ''));
    const output = options && !info.error ? python.FS.readFile(OUTPUT) : null;
    return { info, output };
  } finally {
    module.destroy();
    for (const path of [INPUT, OUTPUT]) {
      if (python.FS.analyzePath(path).exists) python.FS.unlink(path);
    }
  }
}

// One request at a time: they share the two temporary files.
let queue = Promise.resolve();

self.addEventListener('message', ({ data: { id, pdf, options } }) => {
  queue = queue.then(async () => {
    try {
      if (!pdf) {
        await load();
        self.postMessage({ id });
        return;
      }
      const { info, output } = await run(pdf, options);
      self.postMessage({ id, info, output }, output ? [output.buffer] : []);
    } catch (error) {
      self.postMessage({ id, error: String(error?.message || error) });
    }
  });
});
