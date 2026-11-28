// 本地自检: node check.mjs
// 1) 跑 main.ts 两次 (out 与 out-check), 两次输出必须字节一致;
// 2) out/ 里 app/index.html 能打开、三个文件都在、无外部请求;
// 3) screenshots/ 3-4 张 PNG; 4) dossier.json 能解析且与输出一致。
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const OUT = join(here, 'out');
const OUT2 = join(here, 'out-check');
let failures = 0;
function check(ok, label) {
  process.stdout.write(`${ok ? 'PASS' : 'FAIL'}  ${label}\n`);
  if (!ok) failures++;
}
function runMain(dir) {
  execFileSync('node', ['main.ts', '--output', dir], { cwd: here, stdio: 'pipe', env: { ...process.env, MAKEFUN_OUTPUT_DIR: dir } });
}
function tree(dir, base = '') {
  const out = [];
  for (const n of readdirSync(join(dir, base)).sort()) {
    const p = join(base, n);
    if (statSync(join(dir, p)).isDirectory()) out.push(...tree(dir, p));
    else out.push(p);
  }
  return out;
}

try { runMain(OUT); check(true, 'main.ts 第一次运行成功'); }
catch (e) { check(false, 'main.ts 第一次运行成功: ' + String(e.stderr || e.message)); }
try { runMain(OUT2); check(true, 'main.ts 第二次运行成功'); }
catch (e) { check(false, 'main.ts 第二次运行成功: ' + String(e.stderr || e.message)); }

if (existsSync(OUT) && existsSync(OUT2)) {
  const a = tree(OUT), b = tree(OUT2);
  check(JSON.stringify(a) === JSON.stringify(b), '两次输出文件清单一致 (' + a.length + ' 个文件)');
  let same = a.length === b.length;
  for (const f of a) {
    if (!existsSync(join(OUT2, f)) || !readFileSync(join(OUT, f)).equals(readFileSync(join(OUT2, f)))) { same = false; break; }
  }
  check(same, '两次输出字节一致 (确定性)');
}

for (const f of ['app/index.html', 'app/styles.css', 'app/app.js', 'dossier.json']) {
  check(existsSync(join(OUT, f)), 'out/' + f + ' 存在');
}
const html = existsSync(join(OUT, 'app/index.html')) ? readFileSync(join(OUT, 'app/index.html'), 'utf8') : '';
check(html.includes('<script src="app.js">') && html.includes('href="styles.css"'), 'index.html 只引用本地 styles.css / app.js');
for (const f of ['app/index.html', 'app/styles.css', 'app/app.js']) {
  const t = existsSync(join(OUT, f)) ? readFileSync(join(OUT, f), 'utf8') : '';
  check(!/(?:src|href)\s*=\s*["']https?:|url\(\s*["']?https?:|@import\s+["']https?:|fetch\(\s*["']https?:/.test(t), f + ' 无外部请求');
}
check(!/lorem ipsum|TODO|FIXME/i.test(html), 'index.html 无占位文本 (placeholder= 是表单提示属性, 不算占位)');
const js = existsSync(join(OUT, 'app/app.js')) ? readFileSync(join(OUT, 'app/app.js'), 'utf8') : '';
for (const needle of ['localStorage', '50/30/20', 'toLocaleString', 'getContext', 'exportCsv', 'importFile']) {
  check(js.includes(needle), 'app.js 包含 ' + needle);
}
const shots = existsSync(join(OUT, 'screenshots')) ? readdirSync(join(OUT, 'screenshots')) : [];
check(shots.length >= 3 && shots.length <= 4, 'screenshots/ 有 ' + shots.length + ' 张 (需 3-4 张)');
for (const s of shots) {
  const buf = readFileSync(join(OUT, 'screenshots', s));
  check(buf[0] === 0x89 && buf[1] === 0x50, 'screenshots/' + s + ' 是 PNG (' + (buf.length / 1024).toFixed(0) + ' KB)');
}
let dossierOk = false;
try {
  const d = JSON.parse(readFileSync(join(OUT, 'dossier.json'), 'utf8'));
  // kit 的 buildDossier() 写的真实形状: {schema, cover:0, text:"## Load...",
  // images:[{name, media_type, sha256, base64}]}; 截图清单即 images 的名字。
  dossierOk = d.schema === 'makefun/dossier/v1' && d.cover === 0 &&
    typeof d.text === 'string' && d.text.startsWith('## Load') &&
    Array.isArray(d.images) && d.images.length === shots.length &&
    d.images.map((im) => im.name).sort().join(',') === [...shots].sort().join(',');
} catch { dossierOk = false; }
check(dossierOk, 'dossier.json 可解析, schema/cover/text/images 与输出一致');
check(existsSync(join(here, 'LICENSE')), 'LICENSE 存在');
check(existsSync(join(here, 'README.md')), 'README.md 存在');

process.stdout.write(failures === 0 ? '\n全部通过。\n' : `\n${failures} 项未通过。\n`);
process.exit(failures === 0 ? 0 : 1);
