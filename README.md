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

```markdown
---
title: "文章标题"
description: "一句话摘要"
published: 2026-12-06
updated: 2026-12-07      # 可选
category: "技术"          # 公开文章必填
tags:                    # 可选，可空
  - Python
  - 编程
draft: false             # 必填
---
```

| 字段 | 必填 | 说明 |
|---|---|---|
| title | 是 | 不能是空字符串 |
| description | 是 | 不能是空字符串 |
| published | 是 | `YYYY-MM-DD`，决定排序 |
| updated | 否 | `YYYY-MM-DD`，只用于展示，不影响排序 |
| category | 公开文章必填 | 一篇文章只有一个分类 |
| tags | 否 | 字符串数组，同一篇内不能重复 |
| draft | 是 | `true` 时完全不出现在站点上 |

字段不合法时构建会直接失败并指出是哪篇文章的哪个字段。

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

## 新增一篇文章

1. 新建目录 `src/content/articles/<英文短名>/`，目录名就是 URL。
2. 在里面写 `index.md`，按上面的 Frontmatter 规范填元数据。
3. 正文直接写 Markdown。
4. 提交并推送到 `main`。
5. 等 Cloudflare Pages 自动构建。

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
