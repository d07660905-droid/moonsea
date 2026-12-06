import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * 文章 Markdown 的两个构建期处理：
 *   1. articleContentPlugin —— 丢弃正文里的原始 HTML，并把指向本地图片的 <a> 链接改写成构建后地址
 *   2. copyArticleImages   —— 把已发布文章的 images/ 原图复制进 dist，供"查看原图"使用
 *
 * <img> 的相对路径由 Astro 自己处理（优化成 webp 并带内容哈希），这里不重复接管。
 */

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|avif|svg)$/i;

// 正文里出现这些标签一律删除（正常 Markdown 不会产生它们，属于兜底）
const DANGEROUS_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'form',
  'base',
  'link',
  'meta',
]);

function isRelativeImageLink(href) {
  if (typeof href !== 'string') return false;

  const value = href.trim();
  if (value === '') return false;

  // 带协议的（http:、mailto:、data:）、协议相对（//）、站内绝对路径、纯锚点都跳过
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value)) return false;
  if (value.startsWith('/') || value.startsWith('#')) return false;

  return IMAGE_EXT.test(value.split('#')[0].split('?')[0]);
}

export const articleContentPlugin = {
  name: 'moonsea-article-content',

  /**
   * Markdown 里的原始 HTML 在 HAST 里是 raw 节点。
   * 本项目不做任意 HTML 嵌入，直接丢弃，避免脚本、事件处理器混进正文。
   */
  raw(node, ctx) {
    ctx.removeNode(node);
  },

  element: {
    filter: ['a', ...DANGEROUS_TAGS],

    visit(node, ctx) {
      if (DANGEROUS_TAGS.has(node.tagName)) {
        ctx.removeNode(node);
        return;
      }

      const href = node.properties?.href;
      if (!isRelativeImageLink(href)) return;
      if (!ctx.fileURL) return;

      const articleDir = path.dirname(fileURLToPath(ctx.fileURL));
      const slug = path.basename(articleDir);

      const clean = String(href).split('#')[0].split('?')[0];

      let decoded;
      try {
        decoded = decodeURIComponent(clean);
      } catch {
        throw new Error(`[文章 ${slug}] 图片链接无法解码：${href}`);
      }

      const sourcePath = path.resolve(articleDir, decoded);
      const relative = path.relative(articleDir, sourcePath);

      if (relative.startsWith('..')) {
        throw new Error(`[文章 ${slug}] 图片链接指向文章目录之外：${href}`);
      }
      if (!fs.existsSync(sourcePath)) {
        throw new Error(`[文章 ${slug}] 图片链接指向的文件不存在：${href}`);
      }

      const urlPath = relative.split(path.sep).map(encodeURIComponent).join('/');
      ctx.setProperty(node, 'href', `/posts/${slug}/${urlPath}`);
    },
  },
};

/** 递归复制目录。
 * 不用 fs.cpSync：在 Windows + 中文/空格文件名下会让 Node 直接崩溃（0xC0000409）。 */
function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });

  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(from, to);
    } else if (entry.isFile()) {
      fs.copyFileSync(from, to);
    }
  }
}

/** 构建完成后，把已发布文章的 images/ 原图复制到 dist/posts/<slug>/images/ */
export function copyArticleImages() {
  return {
    name: 'moonsea-copy-article-images',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const articlesRoot = path.resolve('src/content/articles');

        if (!fs.existsSync(articlesRoot)) return;

        let copied = 0;

        for (const entry of fs.readdirSync(articlesRoot, { withFileTypes: true })) {
          if (!entry.isDirectory()) continue;

          const imagesDir = path.join(articlesRoot, entry.name, 'images');
          if (!fs.existsSync(imagesDir)) continue;

          // 草稿不生成页面，它的图片也不复制
          if (!fs.existsSync(path.join(outDir, 'posts', entry.name, 'index.html'))) continue;

          copyDir(imagesDir, path.join(outDir, 'posts', entry.name, 'images'));
          copied += 1;
        }

        if (copied > 0) {
          logger.info(`已复制 ${copied} 篇文章的原始图片到 dist`);
        }
      },
    },
  };
}
