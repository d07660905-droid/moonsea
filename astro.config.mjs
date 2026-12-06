// @ts-check
import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { articleContentPlugin, copyArticleImages } from './src/lib/article-markdown.mjs';

// 日落海：纯静态构建，生成完整 HTML，不使用任何 SSR 适配器。
export default defineConfig({
  site: 'https://moon-sea.pages.dev',
  output: 'static',
  build: {
    format: 'directory',
  },
  trailingSlash: 'always',
  markdown: {
    processor: satteri({
      // 过滤正文里的原始 HTML，并把相对图片链接改写成构建后地址
      hastPlugins: [articleContentPlugin],
    }),
  },
  integrations: [copyArticleImages()],
});
