// Capturas reales del build local con Chrome Headless y un perfil temporal aislado.
// Node 22+, sin dependencias adicionales. CHROME_BIN permite indicar otro Chromium.
import { createServer } from 'node:http';
import { readFile, mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const docs = path.join(root, 'docs');
const output = path.join(root, 'notas/capturas');
await mkdir(output, { recursive: true });
const server = createServer(async (req, res) => {
  try {
    const relative = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\/calculadora2025\//, '');
    const filename = path.resolve(docs, relative || 'index.html');
    if (!filename.startsWith(docs + path.sep)) { res.writeHead(403).end(); return; }
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.svg': 'image/svg+xml' };
    res.setHeader('Content-Type', types[path.extname(filename)] ?? 'application/octet-stream');
    res.end(await readFile(filename));
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const profile = await mkdtemp(path.join(tmpdir(), 'calculadora-preview-'));
const chrome = spawn(process.env.CHROME_BIN ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--no-first-run', '--disable-gpu', '--remote-debugging-port=0',
  `--user-data-dir=${profile}`, 'about:blank'
], { windowsHide: true, stdio: 'ignore' });
let socket;
try {
  // Chrome puede relanzarse sin privilegios y perder stderr; el puerto queda escrito en el perfil.
  let endpoint;
  for (let attempt = 0; attempt < 200 && !endpoint; attempt++) {
    const active = await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '');
    const [port, route] = active.trim().split(/\r?\n/);
    if (port && route) endpoint = `ws://127.0.0.1:${port}${route}`;
    else await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (!endpoint) throw new Error('Chrome no inició en 20 segundos');
  socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (pending.has(message.id)) {
      const { resolve, reject, timer } = pending.get(message.id);
      clearTimeout(timer); pending.delete(message.id);
      message.error ? reject(new Error(message.error.message)) : resolve(message.result);
    }
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const requestId = ++id;
    const timer = setTimeout(() => { pending.delete(requestId); reject(new Error(`Timeout: ${method}`)); }, 20000);
    pending.set(requestId, { resolve, reject, timer });
    socket.send(JSON.stringify({ id: requestId, method, params, sessionId }));
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);
  const evaluate = async expression => {
    const value = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (value.exceptionDetails) throw new Error(value.exceptionDetails.text);
    return value.result.value;
  };
  const waitFor = async expression => {
    for (let attempt = 0; attempt < 80; attempt++) {
      if (await evaluate(expression)) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error(`No se cumplió: ${expression}`);
  };
  const capture = async name => {
    const { data } = await call('Page.captureScreenshot', { format: 'png' });
    await writeFile(path.join(output, name), Buffer.from(data, 'base64'));
  };
  await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await call('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/calculadora2025/` });
  await waitFor('document.querySelectorAll(".btn-preset").length > 1');
  await evaluate('document.fonts.ready.then(() => true)');
  await capture('calculadora-inicio.png');
  await evaluate('document.querySelectorAll(".btn-preset")[1].click()');
  await waitFor('document.querySelector("#paso-resultado") !== null');
  await new Promise(resolve => setTimeout(resolve, 800));
  await evaluate('window.scrollTo({top: document.querySelector("#paso-formulario").getBoundingClientRect().top + window.scrollY - 85, behavior: "instant"})');
  await capture('calculadora-resultado.png');
  const result = await evaluate('document.querySelector(".res-num").textContent.trim()');
  if (!result.includes('3.810,51')) throw new Error(`Resultado inesperado: ${result}`);
  await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await new Promise(resolve => setTimeout(resolve, 300));
  await evaluate('window.scrollTo({top: document.querySelector("#paso-resultado").getBoundingClientRect().top + window.scrollY - 85, behavior: "instant"})');
  await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))');
  await new Promise(resolve => setTimeout(resolve, 300));
  await capture('calculadora-movil.png');
  const overflow = await evaluate('document.documentElement.scrollWidth > window.innerWidth');
  if (overflow) throw new Error('La vista móvil tiene desbordamiento horizontal');
  console.log(`Capturas guardadas en notas/capturas. Resultado trifásico: ${result} W. Móvil sin desbordamiento.`);
} finally {
  // Cierra también el proceso relanzado, aunque haya fallado una captura.
  if (socket?.readyState === WebSocket.OPEN) {
    await new Promise(resolve => { socket.onclose = resolve; socket.send(JSON.stringify({ id: 0, method: 'Browser.close' })); setTimeout(resolve, 5000); });
  }
  chrome.kill();
  server.close();
}
