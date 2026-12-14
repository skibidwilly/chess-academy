const { app, BrowserWindow, shell, Menu, protocol, net, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');

// The app's files are served from app://local/ so the Stockfish worker and its .wasm load like on a website.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);

if (!app.requestSingleInstanceLock()) app.quit();

const ROOT = path.join(__dirname, 'app');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain' };

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1300,
    height: 860,
    minWidth: 400,
    minHeight: 300,
    title: 'Chess Academy',
    backgroundColor: '#ffffff',
    icon: path.join(ROOT, 'icon.png'),
    show: false,
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, preload: path.join(__dirname, 'preload.js') }
  });
  Menu.setApplicationMenu(null);
  win.loadURL('app://local/index.html');
  win.once('ready-to-show', () => win.show());

  const external = url => /^https?:/i.test(url);
  win.webContents.setWindowOpenHandler(({ url }) => { if (external(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (external(url)) { e.preventDefault(); shell.openExternal(url); } });

  // F11 full screen, Ctrl+R reload, F12 developer tools.
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (input.key === 'F12') { win.webContents.toggleDevTools(); e.preventDefault(); }
    if (input.control && input.key.toLowerCase() === 'r') { win.reload(); e.preventDefault(); }
  });
}

// ---- Coach voice: Piper neural text-to-speech, kept running so the voice model loads only once ----
const VENDOR = app.isPackaged ? process.resourcesPath : path.join(__dirname, 'vendor');
// Each coach has their own voice: Sam is Ryan (calm, natural pace), Blitz is Bryce (quicker and livelier).
const VOICE_CFG = {
  ryan: { file: 'en_US-ryan-medium.onnx', args: ['--length_scale', '1.0', '--noise_scale', '0.62', '--noise_w', '0.8', '--sentence_silence', '0.18'] },
  bryce: { file: 'en_US-bryce-medium.onnx', args: ['--length_scale', '0.86', '--noise_scale', '0.75', '--noise_w', '0.9', '--sentence_silence', '0.12'] },
};
const ttsByVoice = {};
function startPiper(voice) {
  const cfg = VOICE_CFG[voice] || VOICE_CFG.ryan;
  const exe = path.join(VENDOR, 'piper', 'piper.exe'), model = path.join(VENDOR, 'voices', cfg.file);
  if (!fs.existsSync(exe) || !fs.existsSync(model)) return null;
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chess-academy-voice-'));
  const p = spawn(exe, ['--model', model, '--output_dir', outDir, ...cfg.args], { cwd: path.dirname(exe), windowsHide: true });
  const waiters = []; let buf = '';
  p.stdout.on('data', d => { buf += d.toString(); let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (line && waiters.length) waiters.shift()(line); } });
  p.stderr.on('data', () => {});
  p.on('exit', () => { delete ttsByVoice[voice]; waiters.splice(0).forEach(w => w(null)); });
  p.on('error', () => { delete ttsByVoice[voice]; waiters.splice(0).forEach(w => w(null)); });
  return { outDir, kill: () => p.kill(), say: text => new Promise(res => { waiters.push(res); p.stdin.write(text + '\n'); }) };
}
ipcMain.handle('tts:say', async (_e, text, voice) => {
  text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 700);
  voice = VOICE_CFG[voice] ? voice : 'ryan';
  if (!text) return null;
  if (!ttsByVoice[voice]) ttsByVoice[voice] = startPiper(voice);
  const tts = ttsByVoice[voice];
  if (!tts) return null;
  const file = await tts.say(text);
  if (!file) return null;
  try { const data = fs.readFileSync(file); fs.unlink(file, () => {}); return data; } catch { return null; }
});
// ---- Data safety: automatic backups of the player's progress, restore, and file import/export ----
const backupDir = () => { const d = path.join(app.getPath('userData'), 'backups'); fs.mkdirSync(d, { recursive: true }); return d; };
let lastBackupHash = '';
ipcMain.handle('data:backup', (_e, json, reason) => {
  try {
    const text = String(json || '');
    if (text.length < 2) return { ok: false };
    JSON.parse(text); // never write a corrupt backup
    const hash = require('crypto').createHash('sha1').update(text).digest('hex');
    if (hash === lastBackupHash && reason !== 'manual') return { ok: true, skipped: true };
    lastBackupHash = hash;
    const d = new Date(), pad = n => String(n).padStart(2, '0');
    const name = `chess-academy-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.json`;
    fs.writeFileSync(path.join(backupDir(), name), text);
    const all = fs.readdirSync(backupDir()).filter(f => /^chess-academy-.*\.json$/.test(f)).sort();
    for (const f of all.slice(0, Math.max(0, all.length - 25))) fs.unlinkSync(path.join(backupDir(), f));
    return { ok: true, name };
  } catch (err) { return { ok: false, error: String(err) }; }
});
ipcMain.handle('data:list', () => {
  try { return fs.readdirSync(backupDir()).filter(f => /^chess-academy-.*\.json$/.test(f)).sort().reverse().map(f => { const st = fs.statSync(path.join(backupDir(), f)); return { name: f, size: st.size, time: st.mtimeMs }; }); }
  catch { return []; }
});
ipcMain.handle('data:read', (_e, name) => {
  if (!/^chess-academy-[\d-]+\.json$/.test(String(name))) return null;
  try { return fs.readFileSync(path.join(backupDir(), name), 'utf8'); } catch { return null; }
});
ipcMain.handle('file:save', async (_e, defaultName, text, kind) => {
  const filters = kind === 'pgn' ? [{ name: 'Chess games (PGN)', extensions: ['pgn'] }] : [{ name: 'Chess Academy data', extensions: ['json'] }];
  const r = await dialog.showSaveDialog(win, { defaultPath: String(defaultName || 'export'), filters });
  if (r.canceled || !r.filePath) return { ok: false };
  fs.writeFileSync(r.filePath, String(text)); return { ok: true, path: r.filePath };
});
ipcMain.handle('file:open', async (_e, kind) => {
  const filters = kind === 'pgn' ? [{ name: 'Chess games (PGN)', extensions: ['pgn', 'txt'] }] : [{ name: 'Chess Academy data', extensions: ['json'] }];
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters });
  if (r.canceled || !r.filePaths.length) return null;
  const st = fs.statSync(r.filePaths[0]); if (st.size > 50 * 1024 * 1024) return { error: 'File is larger than 50 MB.' };
  return { name: path.basename(r.filePaths[0]), text: fs.readFileSync(r.filePaths[0], 'utf8') };
});
// ---- Chess.com public API (read-only, no login). Only these api.chess.com paths are allowed. ----
const CHESSCOM_PATH = /^\/pub\/player\/[A-Za-z0-9_-]{2,40}(\/stats|\/games\/archives|\/games\/\d{4}\/\d{2})?$/;
ipcMain.handle('chesscom:get', async (_e, p) => {
  if (!CHESSCOM_PATH.test(String(p))) return { ok: false, status: 400, error: 'Not allowed' };
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await net.fetch('https://api.chess.com' + p, { headers: { 'User-Agent': 'ChessAcademy/1.3 (personal desktop chess trainer)', 'Accept': 'application/json' } });
      if (res.status === 429) { await new Promise(r => setTimeout(r, 1500 * (attempt + 1))); continue; }
      if (!res.ok) return { ok: false, status: res.status };
      return { ok: true, status: res.status, json: await res.json() };
    } catch (err) { if (attempt === 2) return { ok: false, status: 0, error: String(err.message || err) }; await new Promise(r => setTimeout(r, 1000)); }
  }
  return { ok: false, status: 429, error: 'Chess.com is rate limiting requests. Try again in a minute.' };
});
ipcMain.handle('app:info', () => ({ version: app.getVersion(), userData: app.getPath('userData'), backups: backupDir() }));

app.on('will-quit', () => { for (const t of Object.values(ttsByVoice)) { if (!t) continue; t.kill(); try { fs.rmSync(t.outDir, { recursive: true, force: true }); } catch {} } });

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  protocol.handle('app', async req => {
    const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '');
    const file = path.normalize(path.join(ROOT, rel));
    if (!file.startsWith(ROOT + path.sep)) return new Response('Not found', { status: 404 });
    const res = await net.fetch(pathToFileURL(file).toString());
    if (!res.ok) return res;
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    return new Response(res.body, { status: 200, headers: { 'content-type': type } });
  });
  createWindow();
});
app.on('window-all-closed', () => app.quit());
