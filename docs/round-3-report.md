# 日落海 · 第三轮开发报告

> 主题：Markdown 完整内容解析与静态资源系统
> 日期：2026-12-06
> 站点：https://moon-sea.pages.dev
> 仓库：https://github.com/d07660905-droid/moonsea
> 提交：`480c3db`（功能）· `3f5d9ae`（依赖声明）

---

## 一、本轮目标与结论

目标：在文章目录里放 `index.md` 和 `images/`，用常见 Markdown 语法写文章，推送后自动构建出图片、链接、代码、表格都正常的静态页面。

结论：**链路已打通并通过线上验收。** 本地构建 30 个页面，270 个站内引用全部指向真实文件；线上 9 个图片地址全部 200 且 Content-Type 正确；文章页 0 个 `<script>`。

---

## 二、开始前的环境检查

| 项目 | 结果 |
|---|---|
| 仓库 / 分支 | `d07660905-droid/moonsea`，`main` |
| Astro 版本 | 7.4.14 |
| Markdown 处理器 | Sätteri 0.11.7（Astro 7 默认，Rust 实现） |
| 内容集合 | `glob` 加载器，`src/content/articles/**/index.md` |
| 文章 URL | `/posts/{slug}/` |
| 图片资源 | 本轮之前完全没有进入构建流程 |
| 部署 | GitHub → Cloudflare Pages，推送 `main` 自动部署 |

---

## 三、修改清单

### 新增

| 文件 | 用途 |
|---|---|
| `src/lib/article-markdown.mjs` | 构建期核心模块：正文安全过滤、图片链接改写、文章原图复制 |
| `src/content/articles/markdown-feature-test/index.md` | 验收文章，覆盖全部 Markdown 能力 |
| `src/content/articles/markdown-feature-test/images/` | 5 张测试图：JPG、PNG、WebP、中文带空格名、同名 `cover.png` |
| `src/content/articles/first-post/images/cover.png` | 与上面同名的第二张图，用于验证隔离 |

### 修改

| 文件 | 改动 |
|---|---|
| `astro.config.mjs` | 接入 `satteri({ hastPlugins })` 与图片复制集成 |
| `src/styles/global.css` | 图片居中不超宽、图注、表格横向滚动、任务列表、四五级标题、锚点滚动留白 |
| `src/content/articles/first-post/index.md` | 增加图片引用，验证同名隔离 |
| `README.md` | 补充图片写法、支持语法、原始 HTML 规则 |
| `package.json` / `package-lock.json` | 显式声明 `@astrojs/markdown-satteri` |

---

## 四、技术实现

### 4.1 Markdown 解析

沿用 Astro 7 默认的 Sätteri 处理器，没有换回 unified，也没有引入任何 Markdown 框架。

Astro 7 的插件机制发生了变化：`markdown.rehypePlugins` 属于旧管线，需要额外安装 `@astrojs/markdown-remark` 才会启用。为了不换掉整条渲染管线，改用官方推荐的写法：

```js
markdown: {
  processor: satteri({ hastPlugins: [articleContentPlugin] }),
}
```

### 4.2 图片路径解析

`![alt](images/x.jpg)` 由 Astro 原生处理：

- 相对路径按文章文件所在目录解析
- 输出 WebP，文件名带内容哈希
- 自动补 `width` / `height` / `loading="lazy"` / `decoding="async"`
- 保留 `alt`

同名文件不会互相覆盖，因为哈希来自文件内容。

### 4.3 图片进入构建产物

两条路并行：

1. **优化图**：由 Astro 写入 `dist/_astro/`，文章 HTML 直接引用。
2. **原图**：由 `astro:build:done` 钩子把 `src/content/articles/<slug>/images/` 复制到 `dist/posts/<slug>/images/`，供「查看原图」使用。

复制时会检查该文章是否真的生成了页面，草稿的图片不会被复制。

### 4.4 链接处理

| 类型 | 行为 |
|---|---|
| 外部链接 | 原样保留，查询参数与锚点都不动 |
| 站内链接 | 原样保留 |
| 指向本地图片的相对链接 | 改写成 `/posts/<slug>/images/...`；目标文件不存在时**构建直接失败** |

### 4.5 标题锚点

Sätteri 默认生成标题 id，中文正常，重复标题自动加 `-1`、`-2` 后缀。纯静态 HTML，不需要 JavaScript。

### 4.6 HTML 安全

Sätteri 里原始 HTML 是 HAST 的 `raw` 节点。本轮策略：**正文里的 raw 节点一律丢弃**，同时对 `script` / `style` / `iframe` / `object` / `embed` / `form` / `base` / `link` / `meta` 做兜底移除。

实测结果（构造了专门的攻击样本）：

| 注入内容 | 结果 |
|---|---|
| `<script>alert()</script>` | 完全移除 |
| `<img src=x onerror=...>` | 完全移除 |
| `<a href="javascript:...">` | 标签移除，保留文字 |
| `<style>body{display:none}</style>` | 完全移除 |
| `<iframe src=...>` | 完全移除 |

Markdown 自身产生的表格、任务列表、代码块、图片不受影响。

---

## 五、测试结果

| 测试项目 | 结果 | 证据 |
|---|---|---|
| Markdown 常见语法 | 通过 | 1–6 级标题、段落、粗体、斜体、删除线、行内代码、代码块、有序/无序/嵌套列表、引用、分割线全部生成正确元素 |
| JPG 图片 | 通过 | 1200×800 → `/_astro/test-landscape.DewS9h-Q_1dqFk6.webp` |
| PNG 图片 | 通过 | 600×600 → `/_astro/test-cat.CAMqKIl6_Z24qicm.webp` |
| WebP 图片 | 通过 | 800×600 → `/_astro/test-image.Bq_yoijw_Z2wRuzT.webp` |
| 中文空格文件名 | 通过 | `测试 图片.png` → `%E6%B5%8B%E8%AF%95%20...webp`，原图链接同样 200 |
| 同名图片隔离 | 通过 | 两篇 `cover.png` 产出 `cover.Bk3Y2mQs` 与 `cover.Dm-Y9OYM` |
| 外部链接 | 通过 | `?from=moonsea&page=1#install` 完整保留 |
| 站内链接 | 通过 | `/posts/first-post/` 返回 200 |
| 图片文件链接 | 通过 | `/posts/markdown-feature-test/images/test-landscape.jpg` 返回 200 image/jpeg |
| 标题锚点 | 通过 | 17 个带 id 标题；`重复标题` / `重复标题-1`；`#列表`、`#中文标题` 可用 |
| 代码块 | 通过 | `<pre>` 保留语言标记，`overflow-x: auto` |
| 表格 | 通过 | `<table>` 正确生成，容器横向滚动 |
| 任务列表 | 通过 | `<input type="checkbox" disabled>`，阅读时不可修改 |
| 移动端显示 | 部分验证 | CSS 已适配（单列、图片不超宽、表格与代码横向滚动），未做真机截图 |
| 关闭 JavaScript | 通过 | 文章页 `<script>` 数量为 0 |
| 第二轮功能回归 | 通过 | 排序、分类、标签、草稿 404、`/posts/`、旧地址 301 全部正常 |
| 本地构建 | 通过 | 30 个页面；270 个内部 `src`/`href` 引用 0 缺失 |
| Cloudflare 线上部署 | 通过 | 推送后自动构建上线，页面与图片均可访问 |

---

## 六、线上验证

| 项目 | 地址 | 结果 |
|---|---|---|
| 测试文章 | https://moon-sea.pages.dev/posts/markdown-feature-test/ | 200，0 个 script |
| 优化图（JPG 源） | https://moon-sea.pages.dev/_astro/test-landscape.DewS9h-Q_1dqFk6.webp | 200 image/webp |
| 优化图（中文名） | https://moon-sea.pages.dev/_astro/%E6%B5%8B%E8%AF%95%20%E5%9B%BE%E7%89%87.BBLirDtN_ZRqkJJ.webp | 200 image/webp |
| 原图 | https://moon-sea.pages.dev/posts/markdown-feature-test/images/test-landscape.jpg | 200 image/jpeg |
| 中文名原图 | https://moon-sea.pages.dev/posts/markdown-feature-test/images/%E6%B5%8B%E8%AF%95%20%E5%9B%BE%E7%89%87.png | 200 image/png |
| 文章列表 | https://moon-sea.pages.dev/posts/ | 200 |
| 分类总览 | https://moon-sea.pages.dev/categories/ | 200 |
| 标签总览 | https://moon-sea.pages.dev/tags/ | 200 |
| 草稿 | /posts/draft-post/ | 404 |
| 未知路径 | /zzz/ | 404 |
| 旧地址 | /articles/first-post/ | 301 → /posts/first-post/ |

---

## 七、依赖变化

没有新增包。

`@astrojs/markdown-satteri` 本来就是 Astro 的直接依赖（`^0.4.10`），因为本项目在配置里直接 `import` 它，所以把它显式写进了 `package.json`，避免将来依赖树调整导致构建失败。

---

## 八、过程中遇到的问题

### 8.1 `fs.cpSync` 让构建进程崩溃

复制原图最初用的是 `fs.cpSync(..., { recursive: true })`，本机构建稳定以 `0xC0000409`（STATUS_STACK_BUFFER_OVERRUN）崩溃，且发生在复制那一步。改成手写递归（`readdirSync` + `mkdirSync` + `copyFileSync`）后正常。触发条件与 Node 24 + 中文/空格文件名相关。

### 8.2 Astro 7 更换了 Markdown 处理器

`markdown.rehypePlugins` 不再开箱即用，报错提示需要安装 `@astrojs/markdown-remark`。为避免整条管线被替换，改用 Sätteri 自带的 hast 插件机制。

### 8.3 Windows 本地构建偶发崩溃

`.astro` 缓存过期时，构建可能在收尾阶段以 `0xC0000409` 退出。删除 `.astro` 和 `dist` 后重新构建即可。Cloudflare 每次都是干净构建，不受影响。已写入 README。

---

## 九、风险与遗留

1. **移动端没有真机验证**：只验证了 CSS 规则与宽度约束，建议在手机上打开测试文章确认。
2. **原始 HTML 一律丢弃**：写在 `.md` 里的 `<br>`、`<div>` 也不会显示。这是安全取舍；也意味着想加 `target="_blank"` 之类属性必须走插件，不能在文章里手写 HTML。
3. **外部图片不做优化**：只处理本地图片，这是 Astro 默认行为。
4. **最后一次提交无法从外部区分**：依赖声明那次提交产出与前一版一致，站点内容已验证正确，但无法从外部判断线上跑的是哪一次构建。

---

## 十、附：两个后续问题的结论

### 10.1 链接开新页还是同页

没有统一习惯：

- 全部同页：GitHub Markdown、GOV.UK、多数纯阅读博客
- 站内同页 + 站外新页：多数技术博客与文档站
- 全部新页：少数教程站，移动端体验较差

WCAG 的立场是不要无提示开新标签页。当前项目**全部同页**，与 Markdown 默认行为一致。

如需改为「站外新页」，在 `articleContentPlugin` 的 `a` 访问器里加约 10 行即可，全站文章的站外链接自动生效。

### 10.2 目录跳转

就是锚点。标题 id 已经具备，`[跳到某节](#标题)` 现在就能用。

- 静态目录：把 `render(entry)` 返回的 `headings` 渲染成列表 + `position: sticky`，约 30 行，纯 HTML/CSS。
- 滚动高亮当前小节：需要 `IntersectionObserver`，约 30 行 JS，非必需。

建议与「外链策略 + 侧栏排版」一起放到下一轮做。

---

## 十一、下一轮边界

本轮到此结束，不自动进入第四轮。
