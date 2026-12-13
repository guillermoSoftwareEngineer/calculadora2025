// Conserva los temas existentes y añade los cuatro temas del proyecto.
// Usa GH_TOKEN o las credenciales configuradas para este repositorio en Git.
import { spawnSync } from 'node:child_process';

let token = process.env.GH_TOKEN;
if (!token) {
  const result = spawnSync('git', ['credential', 'fill'], {
    input: 'protocol=https\nhost=github.com\npath=guillermoSoftwareEngineer/calculadora2025.git\n\n',
    encoding: 'utf8', windowsHide: true,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' }
  });
  token = result.stdout?.split(/\r?\n/).find(line => line.startsWith('password='))?.slice(9);
}
if (!token) throw new Error('No hay autenticación de GitHub disponible. Configurar GH_TOKEN o iniciar sesión con Git.');
const api = 'https://api.github.com/repos/guillermoSoftwareEngineer/calculadora2025';
const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'calculadora-project-tools' };
async function request(suffix, options = {}) {
  const response = await fetch(api + suffix, { ...options, headers: { ...headers, ...options.headers } });
  if (!response.ok) throw new Error(`GitHub ${suffix}: HTTP ${response.status}`);
  return response.json();
}
const existing = await request('/topics');
const names = [...new Set([...existing.names, 'angular', 'typescript', 'electrical-engineering', 'calculator'])];
await request('/topics', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ names }) });
console.log('Temas de GitHub:', (await request('/topics')).names.join(', '));
try {
  const pages = await request('/pages');
  console.log('Pages:', JSON.stringify({ status: pages.status, build_type: pages.build_type, source: pages.source, url: pages.html_url }));
} catch (error) { console.log(error.message); }
