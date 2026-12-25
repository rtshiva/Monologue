import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MODEL_DIR = path.join(ROOT, 'public', 'models', 'Xenova', 'all-MiniLM-L6-v2');
const MAX_TOTAL_BYTES = 100 * 1024 * 1024; // Strict 100 MB ceiling

const MODEL_BASE_URL =
  'https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/main';

const MODEL_FILES = [
  'config.json',
  'tokenizer.json',
  'tokenizer_config.json',
  'special_tokens_map.json',
  'onnx/model_quantized.onnx',
];

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function formatMB(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function downloadFile(url, destPath) {
  if (fs.existsSync(destPath)) {
    const existing = fs.readFileSync(destPath);
    console.log(`  [cached] ${path.relative(ROOT, destPath)} (${formatMB(existing.length)})`);
    return existing.length;
  }

  console.log(`  [fetch]  ${url}`);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to download ${url}: HTTP ${res.status}`);
  }
  const arrayBuf = await res.arrayBuffer();
  const buf = Buffer.from(arrayBuf);
  ensureDir(path.dirname(destPath));
  fs.writeFileSync(destPath, buf);
  console.log(`  [saved]  ${path.relative(ROOT, destPath)} (${formatMB(buf.length)}, sha256:${sha256(buf).slice(0, 12)}…)`);
  return buf.length;
}

async function main() {
  console.log('Preparing Monologue v3 offline AI model pack (target < 100 MB)...\n');
  let totalBytes = 0;

  console.log('Fetching quantized Xenova/all-MiniLM-L6-v2 model files:');
  ensureDir(MODEL_DIR);
  for (const file of MODEL_FILES) {
    totalBytes += await downloadFile(
      `${MODEL_BASE_URL}/${file}`,
      path.join(MODEL_DIR, file)
    );
  }

  console.log(`\nTotal model pack size: ${formatMB(totalBytes)}`);
  if (totalBytes > MAX_TOTAL_BYTES) {
    throw new Error(
      `Offline AI pack (${formatMB(totalBytes)}) exceeds the 100 MB limit!`
    );
  }
  console.log('Offline AI model pack ready (ORT WASM is bundled by Vite from node_modules).');
}

main().catch((err) => {
  console.error('fetch-models failed:', err);
  process.exit(1);
});
