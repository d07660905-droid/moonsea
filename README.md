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

构建产物在 `dist/`。

## 目录结构

```text
src/
├── content/
│   └── articles/          # 文章，每篇一个目录
│       └── first-post/
│           └── index.md
├── content.config.ts      # 文章字段定义
├── layouts/
│   ├── BaseLayout.astro   # HTML 外壳
│   └── ArticleLayout.astro
├── pages/
│   ├── index.astro        # 首页
│   └── articles/
│       └── [...slug].astro # 文章详情页
└── styles/
    └── global.css
```

## 新增一篇文章

1. 新建目录 `src/content/articles/<英文短名>/`。
2. 在里面新建 `index.md`，填入 Frontmatter：

   ```markdown
   ---
   title: "文章标题"
   description: "一句话摘要"
   published: 2026-12-06
   draft: false
   ---
   ```

3. 正文直接写 Markdown。
4. 提交并推送到 `main` 分支。
5. 等待 Cloudflare Pages 自动构建完成。

文章地址为 `/articles/<英文短名>/`，目录名即 URL。`draft: true` 的文章不会出现在首页，也不会生成页面。

## 部署

- 代码托管：GitHub
- 托管与构建：Cloudflare Pages（Git 集成，推送 `main` 自动部署）
- 构建命令：`npm run build`
- 输出目录：`dist`
