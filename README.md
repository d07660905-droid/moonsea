# 日落海

一个纯静态、文件驱动的个人博客。Markdown 写文章，Astro 在构建时生成完整 HTML，Cloudflare Pages 负责托管。

没有数据库，没有后端，没有管理后台。

## 本地开发

```powershell
npm install
npm run dev
```

## 本地构建

```powershell
npm run build
```

构建产物在 `dist/`。如果构建在 Windows 上莫名其妙崩溃（退出码 `0xC0000409`），删掉 `.astro` 和 `dist` 再构建一次即可。

## 目录结构

```text
src/
├── content/
│   └── articles/              # 文章，每篇一个目录
│       ├── first-post/
│       │   └── index.md
│       └── python-learning/
│           └── index.md
├── content.config.ts          # Frontmatter 字段定义与校验
├── lib/
│   └── posts.ts               # 统一的文章读取、排序、分类、标签逻辑
├── layouts/
│   ├── BaseLayout.astro
│   └── ArticleLayout.astro
├── pages/
│   ├── index.astro            # 首页
│   ├── 404.astro
│   ├── posts/
│   │   ├── index.astro        # /posts/ 文章总列表
│   │   └── [...slug].astro    # /posts/{slug}/
│   ├── categories/
│   │   ├── index.astro        # /categories/
│   │   └── [category].astro   # /categories/{category}/
│   └── tags/
│       ├── index.astro        # /tags/
│       └── [tag].astro        # /tags/{tag}/
└── styles/
    └── global.css
```

## Frontmatter 规范

推荐写法（常见博客习惯）：

```markdown
---
title: "第一次尝试md写作"
date: 2026-12-05
categories: [生活]
tags: [生活, 技术, 随笔]
draft: false
---
```

完整写法（和上面完全等价，字段更多一点）：

```markdown
---
title: "第一次尝试md写作"
description: "一句话摘要"
date: 2026-12-05
updated: 2026-12-06
categories: [生活]
tags: [生活, 技术, 随笔]
draft: false
---
```

也兼容第二轮的旧字段名：`published` 等价于 `date`，单数 `category: "生活"` 等价于 `categories: [生活]`。两种写法可以混用，构建时会先归一化再校验。

| 字段 | 等价写法 | 必填 | 说明 |
|---|---|---|---|
| title | — | 是 | 不能是空字符串 |
| date | published | 是 | `YYYY-MM-DD`，决定排序 |
| updated | — | 否 | `YYYY-MM-DD`，只用于展示，不影响排序 |
| categories | category | 公开文章必填 | 只能写一个分类 |
| tags | — | 否 | 字符串数组，可以留空 |
| description | — | 否 | 不写时用站点默认描述 |
| draft | — | 否 | 默认 `false`；`true` 时完全不出现在站点上 |

写标签时的几个细节：

- `tags: [生活, 技术]` 用英文逗号。
- `tags: [生活，技术]` 用中文逗号也能识别，会自动拆开。
- `tags: 生活, 技术` 写成一行也行。
- 同一篇里不允许出现重复标签。

字段不合法时构建会直接失败，并指出是哪篇文章的哪个字段。

## URL 规则

| 页面 | 地址 |
|---|---|
| 首页 | `/` |
| 文章总列表 | `/posts/` |
| 文章详情 | `/posts/{目录名}/` |
| 分类总览 | `/categories/` |
| 分类详情 | `/categories/{分类名}/` |
| 标签总览 | `/tags/` |
| 标签详情 | `/tags/{标签名}/` |

文章 URL 由 **目录名** 决定，改标题不会改变链接。

第一轮的 `/articles/{slug}/` 通过 `public/_redirects` 做 301 跳到 `/posts/{slug}/`。

## 写一篇新文章（VS Code）

日常只有三步：

1. **新建**：`Ctrl+Shift+P` → `Tasks: Run Task` → **新建文章**，输入目录名（英文小写、短横线，如 `my-first-post`）。
   或者在终端执行：`npm run new -- my-first-post`
2. **写**：打开 `src/content/articles/my-first-post/index.md`，改标题、分类、标签，写正文。
   新建的空 `.md` 里输入 `post` 再按 Tab，会自动补一段 Frontmatter。
3. **发布**：左侧「源代码管理」（`Ctrl+Shift+G`）→ 填提交信息 → 提交 → 同步更改。

推送后 1–2 分钟自动上线，地址是 `/posts/<目录名>/`。

想先在本地看效果：终端执行 `npm run dev`，打开 http://localhost:4321 ，改文件会实时刷新。

不装工具也行，手动建目录和文件，效果完全一样：

```
src/content/articles/<目录名>/index.md
```

## 图片

图片放在文章自己的目录里：

```text
src/content/articles/my-post/
├── index.md
└── images/
    ├── landscape.jpg
    └── cat.png
```

正文里用普通的 Markdown 语法引用，不需要额外组件：

```markdown
![风景照片](images/landscape.jpg)

[查看原图](images/landscape.jpg)
```

构建时会：

- 把图片优化成 WebP，文件名带内容哈希（不同文章的同名图片不会互相覆盖）。
- 自动补上 `width` / `height` / `loading="lazy"` / `decoding="async"`，保留 `alt`。
- 把「查看原图」这类链接改写成构建后的地址，并把原图复制进产物。
- 支持中文、空格文件名；链接里可以用 `%20` 或 `<测试 图片.png>` 这种写法。

**注意**：构建只转格式，不缩小尺寸。手机原图（比如 2730×4096、2MB）会原样进构建流程，最好先压缩：

```powershell
npm run img -- my-post          # 压缩该文章的图片：长边最多 1600px，JPEG 质量 82
npm run img -- my-post --dry    # 只看会压多少，不改文件
npm run img -- --all            # 处理全部文章
npm run img -- my-post --max=1200 --quality=75
```

压缩会直接覆盖原文件；想还原某张图用 `git checkout -- <文件路径>`。

图片链接指向不存在的文件时，构建会直接失败并指出是哪篇文章。

## 支持的 Markdown 语法

标题（一到六级）、段落、粗体、斜体、删除线、行内代码、围栏代码块（保留语言标记，Astro 自带高亮）、有序/无序/嵌套列表、引用、分割线、表格、任务列表、图片、链接。

标题会自动生成锚点 ID，中文标题可用，重复标题会自动加 `-1`、`-2` 后缀，可以直接写 `[跳到某节](#标题)`。

## 关于原始 HTML

文章正文里的原始 HTML（`<script>`、`<iframe>`、`<img onerror=...>` 等）会在构建时被丢弃，只有 Markdown 生成的结构会保留。这样文章内容不会注入脚本。需要特殊排版时请用 Markdown 语法。

## 草稿

`draft: true` 的文章：

- 不生成 HTML
- 不出现在首页、`/posts/`、任何分类页、任何标签页
- 直接从 URL 访问返回 404
- 它的分类和标签不会出现在总览里

## 部署

- 代码托管：GitHub
- 托管与构建：Cloudflare Pages（Git 集成，推送 `main` 自动部署）
- 构建命令：`npm run build`
- 输出目录：`dist`
- 站点地址：https://moon-sea.pages.dev
