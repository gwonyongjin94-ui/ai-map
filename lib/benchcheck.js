// Score freshness: does Epoch AI have test scores that public/data/benchmarks.js doesn't show yet?
//
// Epoch re-publishes its zip every few hours, mostly without changing a score, so a new file alone
// says nothing. When the file did change (ETag), tools/benchmarks/build.py --check builds from it
// without writing anything and reports what would be different on screen: new models, new scores,
// corrected scores. benchmarks.js itself is only ever refreshed by hand (README "성능 비교 데이터 갱신").
//
// Runs as a step of the data watch (watch.js), and once more whenever benchmarks.js has changed.
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const https = require('https');
const crypto = require('crypto');
const { execFile } = require('child_process');

const ROOT = path.join(__dirname, '..');
const DATA_FILE = path.join(ROOT, 'public', 'data', 'benchmarks.js');
const BUILD_SCRIPT = path.join(ROOT, 'tools', 'benchmarks', 'build.py');
const STATE_FILE = path.join(ROOT, 'data', 'bench-check.json');
const ZIP_URL = 'https://epoch.ai/data/benchmark_data.zip'; // 2.5 MB; also in build.py
const MAX_ZIP_BYTES = 40 * 1024 * 1024;
const TIMEOUT_MS = 60 * 1000;
const RETRY_MS = 10 * 60 * 1000; // between checks started by a page view
const REFRESH_COMMAND = `cd "${ROOT}" && python3 tools/benchmarks/build.py --refresh`;

// checkedAt: last successful check · result: what --check said · dataHash: the benchmarks.js it was
// compared with · etag: the zip it was compared with · error: why the last attempt failed, if it did
let state = {};
try {
  state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
} catch {
  // never checked
}
let running = null;
let lastAttempt = { at: 0, dataHash: null };

function saveState() {
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  const tmp = `${STATE_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, STATE_FILE);
}

const dataHash = () => crypto.createHash('sha1').update(fs.readFileSync(DATA_FILE)).digest('hex');

// → { notModified: true } or { etag, body }
function download(etag) {
  return new Promise((resolve, reject) => {
    const headers = { 'User-Agent': 'AIMap/0.2 (local data watch)' };
    if (etag) headers['If-None-Match'] = etag;
    const req = https.get(ZIP_URL, { headers }, (res) => {
      if (res.statusCode === 304) {
        res.resume();
        return resolve({ notModified: true });
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`Epoch AI가 자료를 주지 않았어요 (HTTP ${res.statusCode})`));
      }
      const chunks = [];
      let size = 0;
      res.on('data', (chunk) => {
        size += chunk.length;
        if (size > MAX_ZIP_BYTES) return req.destroy(new Error('파일이 너무 커요'));
        chunks.push(chunk);
      });
      res.on('end', () => resolve({ etag: res.headers.etag || null, body: Buffer.concat(chunks) }));
      res.on('error', reject);
    });
    const timer = setTimeout(() => req.destroy(new Error('시간 초과')), TIMEOUT_MS);
    req.on('close', () => clearTimeout(timer));
    req.on('error', (err) => reject(new Error(`Epoch AI에서 자료를 받지 못했어요 (${err.message})`)));
  });
}

function compare(zip) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aimap-bench-'));
  const file = path.join(dir, 'benchmark_data.zip');
  fs.writeFileSync(file, zip);
  return new Promise((resolve, reject) => {
    const options = { timeout: TIMEOUT_MS, maxBuffer: 16 * 1024 * 1024 };
    execFile('python3', ['-I', BUILD_SCRIPT, '--check', file], options, (err, stdout, stderr) => {
      if (err && err.code === 'ENOENT') return reject(new Error('python3가 없어 새 점수를 비교하지 못했어요'));
      if (err) {
        const reason = String(stderr).trim().split('\n').pop() || err.message;
        return reject(new Error(`Epoch 파일을 읽지 못했어요. 파일 형식이 바뀌었을 수 있어요 (${reason.slice(0, 200)})`));
      }
      try {
        resolve(JSON.parse(stdout));
      } catch {
        reject(new Error('비교 결과를 읽지 못했어요'));
      }
    });
  }).finally(() => fs.rmSync(dir, { recursive: true, force: true }));
}

const isCurrent = (hash) => Boolean(state.result) && state.dataHash === hash;

function check() {
  if (running) return running;
  running = (async () => {
    const hash = dataHash();
    lastAttempt = { at: Date.now(), dataHash: hash };
    try {
      const got = await download(isCurrent(hash) ? state.etag : null);
      if (got.notModified) state = { ...state, checkedAt: Date.now(), error: null };
      else state = { checkedAt: Date.now(), etag: got.etag, dataHash: hash, result: await compare(got.body), error: null };
    } catch (err) {
      state = { ...state, error: { at: Date.now(), message: err.message } };
      throw err;
    } finally {
      saveState();
    }
    return summary(state.result);
  })().finally(() => {
    running = null;
  });
  return running;
}

const isBehind = (r) => r.newModels.length + r.newScores.length + r.changedScores.length > 0;

function summary(r) {
  if (!isBehind(r)) return '새로 나온 점수가 없어요';
  const parts = [
    r.newModels.length && `새 모델 ${r.newModels.length}개`,
    r.newScores.length && `새 점수 ${r.newScores.length}개`,
    r.changedScores.length && `고쳐진 점수 ${r.changedScores.length}개`,
  ];
  return `${parts.filter(Boolean).join(' · ')}가 나왔어요`;
}

// What the pages show. `behind` is null while it isn't known: never checked, or benchmarks.js was
// refreshed since the last check — then a check starts now, so the notice clears by itself.
function getStatus() {
  const hash = dataHash();
  const known = isCurrent(hash);
  if (!known && !running && (lastAttempt.dataHash !== hash || Date.now() - lastAttempt.at > RETRY_MS)) {
    check().catch((err) => console.warn(`[bench] ${err.message}`));
  }
  const r = known ? state.result : null;
  return {
    checking: Boolean(running),
    behind: r ? isBehind(r) : null,
    checkedAt: r ? state.checkedAt : null,
    dataAsOf: r ? r.builtAsOf : null,
    summary: r ? summary(r) : null,
    newModels: r ? r.newModels : [],
    newScores: r ? r.newScores : [],
    changedScores: r ? r.changedScores : [],
    testNames: r ? r.testNames : {},
    failed: Boolean(state.error),
  };
}

// The same, plus what only the admin page needs.
const getAdminStatus = () => ({ ...getStatus(), error: state.error || null, command: REFRESH_COMMAND });

module.exports = { check, getStatus, getAdminStatus };
