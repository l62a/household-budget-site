// 小家账本 · 家庭预算站 — make.fun 参赛入口 (Node 22, 仅标准库)。
//
// 本站是 app/ 里的静态文件, 浏览器在 app/index.html 打开 (原生 JS/CSS,
// 无构建步骤, 无外部请求)。本程序把它交上去: 把 app/ 与 screenshots/
// 从本文件旁边复制到 /output, 再写 /output/dossier.json, 即评委读的摘要
// (截图、首屏加载的文件与字节、源码), 用的是随附的 make.fun 库。
// vendor/makefun-frontend.ts 原样不动: 评分器要求 dossier.json 与它自己
// 那份写出的字节完全一致。
//
// 本地用 MAKEFUN_OUTPUT_DIR 代替 /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// 评分器自己的 caps (reference/gate.json): 只有 text_max_bytes 影响字节;
// 其余只是拒掉评分器会拒的条目 (超过 4 张截图或单张超 256 KiB;
// app/ 里超过 993 个文件与目录或 16 MiB: app/ 与 /output 自身的
// 1000 条目上限一起算, 另加 screenshots/ 与 dossier.json)。
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, app_max_files: 993, app_max_bytes: 16777216 }),
);
