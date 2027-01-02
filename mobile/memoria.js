// Lo poquito que la app recuerda por su cuenta, sin la página: los colores del último libro, para el subrayado con que abre. Un archivo del teléfono; no sale de él.
import { File, Paths } from 'expo-file-system';

const archivo = () => new File(Paths.document, 'triggui.json');
export function recuerda() { try { const f = archivo(); return (f.exists && JSON.parse(f.textSync())) || {}; } catch { return {}; } }
export function guarda(x) { try { const f = archivo(), va = JSON.stringify({ ...recuerda(), ...x }); if (!f.exists) f.create(); f.write(va); } catch { /* la próxima */ } }
