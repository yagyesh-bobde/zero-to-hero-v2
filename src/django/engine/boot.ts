/** Everything needed to turn a bare Pyodide into the practice lab. Shared by the worker and the tests. */
import harness from './harness.py?raw';

const labFiles = import.meta.glob<string>('./lab/**/*.py', { query: '?raw', import: 'default', eager: true });

export const PYODIDE_VERSION = '0.27.7';
export const DJANGO_VERSION = '5.2.18';
export const DJANGO_ZIP = `/django/django-${DJANGO_VERSION}.zip`;

interface PyodideLike {
  FS: { mkdirTree(path: string): void; writeFile(path: string, data: string): void };
  unpackArchive(buffer: Uint8Array, format: string, options?: { extractDir?: string }): void;
  runPython(code: string): unknown;
}

/** After this, plain Python lessons can run. */
export function installPython(py: PyodideLike) {
  py.FS.mkdirTree('/lab');
  for (const [path, text] of Object.entries(labFiles)) {
    const target = path.replace('./lab', '/lab');
    py.FS.mkdirTree(target.slice(0, target.lastIndexOf('/')));
    py.FS.writeFile(target, text);
  }
  py.FS.writeFile('/lab/harness.py', harness);
  py.runPython("import sys; sys.path.insert(0, '/lab'); import harness");
}

/** After this, Django lessons can run too. */
export function installDjango(py: PyodideLike, zip: Uint8Array) {
  py.unpackArchive(zip, 'zip', { extractDir: '/lab' });
  py.runPython('harness.start_django()');
}

export function callLab(py: PyodideLike, fn: 'run' | 'browse', payload: unknown): unknown {
  const text = JSON.stringify(JSON.stringify(payload));
  return JSON.parse(String(py.runPython(`harness.${fn}(${text})`)));
}
