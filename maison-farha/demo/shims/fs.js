// No file system in the browser: directories are virtual, uploads are refused before reaching here.
export function mkdirSync() {}
export function writeFileSync() {
  throw new Error('no file system in the demo');
}
export default { mkdirSync, writeFileSync };
