import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

/*
 * 压缩文章目录里的图片。
 *
 *   npm run img -- <目录名>            直接压缩
 *   npm run img -- <目录名> --dry      只预览，不改文件
 *   npm run img -- --all               处理全部文章
 *   npm run img -- <目录名> --max=1600 --quality=82
 *
 * sharp 是 Astro 自带的依赖，不需要单独安装。
 */

const args = process.argv.slice(2);
const dryRun = args.includes('--dry');
const all = args.includes('--all');
const maxArg = args.find((a) => a.startsWith('--max='));
const qualityArg = args.find((a) => a.startsWith('--quality='));
const MAX_SIDE = maxArg ? Number(maxArg.split('=')[1]) : 1600;
const QUALITY = qualityArg ? Number(qualityArg.split('=')[1]) : 82;
const SKIP_BELOW_BYTES = 400 * 1024;
const MIN_SAVING_RATIO = 0.9;

const slug = args.find((a) => !a.startsWith('--'));

if (!slug && !all) {
  console.error('用法:');
  console.error('  npm run img -- <文章目录名>          压缩该文章的图片');
  console.error('  npm run img -- <文章目录名> --dry    只预览');
  console.error('  npm run img -- --all                 处理全部文章');
  process.exit(1);
}

const root = path.resolve('src', 'content', 'articles');

function articleDirs() {
  if (all) {
    return fs
      .readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => path.join(root, entry.name));
  }

  const dir = path.join(root, slug);
  if (!fs.existsSync(dir)) {
    console.error(`找不到文章目录：${dir}`);
    process.exit(1);
  }
  return [dir];
}

const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function formatKB(bytes) {
  return `${(bytes / 1024).toFixed(0)}KB`;
}

async function compressFile(file) {
  const before = fs.statSync(file).size;
  const ext = path.extname(file).toLowerCase();

  // 先把原文件读进内存：Windows 下 sharp 会一直占着源文件句柄，
  // 直接覆盖原路径会失败（UNKNOWN error）。
  const input = fs.readFileSync(file);

  const meta = await sharp(input).metadata();
  const longest = Math.max(meta.width || 0, meta.height || 0);

  if (longest <= MAX_SIDE && before <= SKIP_BELOW_BYTES) {
    return { file, status: 'skip', reason: '已经够小', before, after: before, longest };
  }

  let pipeline = sharp(input).rotate();

  if (longest > MAX_SIDE) {
    pipeline = pipeline.resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true });
  }

  if (ext === '.png') {
    pipeline = pipeline.png({ compressionLevel: 9, palette: true });
  } else if (ext === '.webp') {
    pipeline = pipeline.webp({ quality: QUALITY });
  } else {
    pipeline = pipeline.jpeg({ quality: QUALITY, mozjpeg: true });
  }

  const buffer = await pipeline.toBuffer();

  if (buffer.length >= before * MIN_SAVING_RATIO) {
    return { file, status: 'skip', reason: '压缩收益太小', before, after: before, longest };
  }

  if (!dryRun) {
    fs.writeFileSync(file, buffer);
  }

  return { file, status: dryRun ? 'preview' : 'done', before, after: buffer.length, longest };
}

const results = [];

for (const dir of articleDirs()) {
  const imagesDir = path.join(dir, 'images');
  if (!fs.existsSync(imagesDir)) continue;

  const files = fs
    .readdirSync(imagesDir)
    .filter((name) => IMAGE_EXT.has(path.extname(name).toLowerCase()))
    .map((name) => path.join(imagesDir, name));

  for (const file of files) {
    try {
      results.push({ ...(await compressFile(file)), article: path.basename(dir) });
    } catch (error) {
      results.push({ file, status: 'error', reason: String(error.message || error), before: 0, after: 0, article: path.basename(dir) });
    }
  }
}

if (results.length === 0) {
  console.log('没有找到需要处理的图片。');
  process.exit(0);
}

let beforeTotal = 0;
let afterTotal = 0;

for (const row of results) {
  const rel = path.relative(process.cwd(), row.file);
  if (row.status === 'error') {
    console.log(`✗ ${rel}\n  ${row.reason}`);
    continue;
  }
  if (row.status === 'skip') {
    console.log(`· ${rel}  ${formatKB(row.before)}  （跳过：${row.reason}）`);
    beforeTotal += row.before;
    afterTotal += row.before;
    continue;
  }

  beforeTotal += row.before;
  afterTotal += row.after;
  const mark = row.status === 'preview' ? '预览' : '已压缩';
  console.log(
    `✓ ${rel}  ${formatKB(row.before)} → ${formatKB(row.after)}  （${mark}，长边 ${row.longest}px）`,
  );
}

console.log('');
console.log(`合计：${formatKB(beforeTotal)} → ${formatKB(afterTotal)}`);

if (dryRun) {
  console.log('这是预览，没有改动任何文件。去掉 --dry 才会真的压缩。');
} else {
  console.log('想还原某张图：git checkout -- <文件路径>');
}
