// Chess Academy neural voice for the website: Piper voices running in a background thread
// (onnxruntime-web + the piper phonemizer), so speech never blocks the board.
// Messages in:  {id, type:'say', voice, text}  |  {id, type:'load', voice}
// Messages out: {id, ok:true, wav:ArrayBuffer} | {id, ok:false, error} | {type:'progress', voice, loaded, total}
import * as ort from 'onnxruntime-web/wasm';
import { createPiperPhonemize } from './node_modules/@mintplex-labs/piper-tts-web/dist/piper-o91UDS6e.js';

const BASE = new URL('./', self.location.href).href;
const HF = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/';
// Each coach's voice. lengthScale < 1 speaks faster; a little more noise makes the delivery livelier.
const VOICES = {
  ryan: { path: 'ryan/medium/en_US-ryan-medium', lengthScale: 1.0, noiseScale: 0.667, noiseW: 0.8 },
  bryce: { path: 'bryce/medium/en_US-bryce-medium', lengthScale: 0.86, noiseScale: 0.75, noiseW: 0.9 },
};
ort.env.wasm.wasmPaths = BASE;
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;

const sessions = {};
async function cached(url, onProgress) {
  const cache = await caches.open('ca-voices-v1');
  const hit = await cache.match(url);
  if (hit) return hit.arrayBuffer();
  const res = await fetch(url);
  if (!res.ok) throw new Error('Voice download failed (' + res.status + ')');
  const total = +res.headers.get('content-length') || 0, reader = res.body.getReader(), parts = [];
  let loaded = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); loaded += value.length; onProgress && onProgress(loaded, total) }
  const blob = new Blob(parts);
  await cache.put(url, new Response(blob));
  return blob.arrayBuffer();
}
function load(voice) {
  if (!VOICES[voice]) voice = 'ryan';
  if (!sessions[voice]) sessions[voice] = (async () => {
    const v = VOICES[voice];
    const cfg = JSON.parse(new TextDecoder().decode(await cached(HF + v.path + '.onnx.json')));
    const model = await cached(HF + v.path + '.onnx', (loaded, total) => postMessage({ type: 'progress', voice, loaded, total }));
    const session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
    return { cfg, session, v };
  })().catch(e => { delete sessions[voice]; throw e });
  return sessions[voice];
}
function phonemize(text, espeakVoice) {
  return new Promise((resolve, reject) => {
    createPiperPhonemize({
      print: d => { try { resolve(JSON.parse(d).phoneme_ids) } catch (e) { reject(e) } },
      printErr: m => reject(new Error(m)),
      locateFile: u => BASE + (u.endsWith('.wasm') ? 'piper_phonemize.wasm' : u.endsWith('.data') ? 'piper_phonemize.data' : u),
    }).then(m => m.callMain(['-l', espeakVoice, '--input', JSON.stringify([{ text }]), '--espeak_data', '/espeak-ng-data'])).catch(reject);
  });
}
// Split into sentences so long lines start sooner and stay natural.
function sentences(t) { return (t.match(/[^.!?]+[.!?]*\s*/g) || [t]).map(s => s.trim()).filter(Boolean) }
async function synth(voice, text) {
  const { cfg, session, v } = await load(voice);
  const sr = cfg.audio.sample_rate, pcm = [];
  for (const s of sentences(text)) {
    const ids = await phonemize(s, cfg.espeak.voice);
    const feeds = {
      input: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
      input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
      scales: new ort.Tensor('float32', Float32Array.from([v.noiseScale, v.lengthScale, v.noiseW]), [3]),
    };
    if (cfg.num_speakers > 1) feeds.sid = new ort.Tensor('int64', BigInt64Array.from([0n]), [1]);
    const out = await session.run(feeds);
    pcm.push(out.output.data, new Float32Array(Math.round(sr * 0.12)));// short natural pause between sentences
  }
  return wav(pcm, sr);
}
function wav(parts, sr) {
  const n = parts.reduce((a, p) => a + p.length, 0), buf = new ArrayBuffer(44 + n * 2), d = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)) };
  w(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 2, true);
  let o = 44; for (const p of parts) for (let i = 0; i < p.length; i++, o += 2) d.setInt16(o, Math.max(-1, Math.min(1, p[i])) * 0x7fff, true);
  return buf;
}
let queue = Promise.resolve();
self.onmessage = e => {
  const { id, type, voice, text } = e.data;
  queue = queue.then(async () => {
    try {
      if (type === 'load') { await load(voice); postMessage({ id, ok: true }); return }
      const buf = await synth(voice, text);
      postMessage({ id, ok: true, wav: buf }, [buf]);
    } catch (err) { postMessage({ id, ok: false, error: String(err && err.message || err) }) }
  });
};
