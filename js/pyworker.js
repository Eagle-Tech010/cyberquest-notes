// Runs Python (Pyodide) off the main thread, so an infinite loop can be stopped.
const BASE = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
let loading;

async function load() {
  importScripts(BASE + 'pyodide.js');
  const py = await loadPyodide({ indexURL: BASE });
  py.setStdout({ batched: (text) => postMessage({ type: 'out', text }) });
  py.setStderr({ batched: (text) => postMessage({ type: 'out', text }) });
  return py;
}

onmessage = async ({ data }) => {
  let py;
  try { py = await (loading ||= load()); }
  catch { loading = null; postMessage({ type: 'load-failed' }); return; }
  postMessage({ type: 'ready' });
  const globals = py.toPy({ __name__: '__main__' });
  try {
    await py.runPythonAsync(data.code, { globals });
    if (data.check) {
      try { await py.runPythonAsync(data.check, { globals }); }
      catch (e) {
        // The last line of the traceback holds the assert message or the error.
        postMessage({ type: 'hint', text: e.message.trim().split('\n').pop().replace(/^AssertionError:? ?/, '') });
        return;
      }
    }
    postMessage({ type: 'done' });
  } catch (e) {
    postMessage({ type: 'error', text: e.message });
  } finally {
    globals.destroy();
  }
};
