// @ts-check
import { defineConfig } from 'astro/config';

// 日落海：纯静态构建，生成完整 HTML，不使用任何 SSR 适配器。
export default defineConfig({
  site: 'https://moon-sea.pages.dev',
  output: 'static',
  build: {
    format: 'directory',
  },
  trailingSlash: 'always',
});
