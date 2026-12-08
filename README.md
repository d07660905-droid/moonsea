# 日落海 · 项目手册

一个纯静态、文件驱动的个人博客。Markdown 写文章，Astro 在构建时生成完整 HTML，Cloudflare Pages 托管。

没有数据库、没有后端、没有管理后台、没有 CMS。

线上地址：<https://moon-sea.pages.dev>
仓库地址：<https://github.com/d07660905-droid/moonsea>

> 这份 README 是给"未来的自己/未来的 AI 会话"看的操作手册。上下文丢失或换人接手时，从这里恢复全部关键信息：环境、约定、命令、坑。

---

## 目录

1. [一分钟了解](#一分钟了解)
2. [这台机器的环境](#这台机器的环境)
3. [技术栈](#技术栈)
4. [项目结构](#项目结构)
5. [内容系统](#内容系统)
6. [页面与布局](#页面与布局)
7. [日常操作](#日常操作)
8. [构建与部署](#构建与部署)
9. [已知的坑](#已知的坑)
10. [怎么自测](#怎么自测)
11. [设计决策记录](#设计决策记录)
12. [当前状态](#当前状态)

---

## 一分钟了解

- 文章 = `src/content/articles/<目录名>/index.md`，目录名就是 URL。
- 推送 `main` → Cloudflare Pages 自动构建 `dist/` → 上线，约 1–2 分钟。
- 站点全部是构建期生成的静态 HTML；仅主题切换用了两段内联脚本，没有其他运行时依赖。
- 改文章内容永远不会碰代码；改代码时不要动依赖（见[已知的坑](#已知的坑)）。

---

## 这台机器的环境

这是为了在上下文丢失后仍能继续工作而记录的细节，**换机器时整节作废**。

| 项目 | 值 |
|---|---|
| 项目目录 | `D:\dp工作区2\静态博客` |
| Node | `D:\地狱把妹王\node.exe`（v24.11.1） |
| npm | `D:\地狱把妹王\npm.cmd`（11.6.2） |
| Git | 便携版 `D:\dp工作区2\tools\PortableGit\cmd\git.exe`（2.56.1） |
| GitHub CLI | 便携版 `D:\dp工作区2\tools\gh\bin\gh.exe`（2.106.1） |
| 用户 PATH | 已包含上面两个 tools 目录 |
| 代理 | `http://127.0.0.1:12450`（github.com 直连被重置，必须走它） |

仓库级 git 配置（写在 `.git/config`，不随仓库分发）：

```text
http.proxy          = http://127.0.0.1:12450
credential.helper   = !"D:/dp工作区2/tools/gh/bin/gh.exe" auth git-credential
user.name           = d07660905-droid
```

注意：

- `npm` 用 `.cmd` 入口；`.ps1` 入口在本机会因为命名管道权限报错。
- Astro preview 只监听 IPv6 回环，访问用 `http://localhost:4321`（不要写 `127.0.0.1`）。
- Windows 下无头 Chrome 的 `--window-size` 有最小宽度（设 390 实际得到 504），测移动端必须用 CDP 的 `Emulation.setDeviceMetricsOverride`。

---

## 技术栈

| 层 | 选择 | 说明 |
|---|---|---|
| 框架 | Astro 7.4.14 | `output: 'static'`，无 SSR 适配器 |
| Markdown | Sätteri（Astro 7 默认处理器） | 插件通过 `@astrojs/markdown-satteri` 注入 |
| 样式 | 原生 CSS（`src/styles/global.css`） | 无框架、无预处理器 |
| 交互 | 原生 JS（仅主题切换） | 每页 2 段内联脚本，无框架、无外部请求 |
| 内容 | Astro Content Collections | `glob` 加载器 |
| 部署 | Cloudflare Pages（Git 集成） | 免费计划 |

**没有**：React/Vue、Worker、D1、KV、R2、数据库、API、登录、统计。

---

## 项目结构

```text
静态博客/
├── src/
│   ├── content/
│   │   └── articles/                 # 文章，一篇一个目录
│   │       └── <slug>/
│   │           ├── index.md
│   │           └── images/           # 可选，文章配图
│   ├── content.config.ts             # Frontmatter schema 与校验
│   ├── lib/
│   │   ├── posts.ts                  # 数据层：排序、分类、标签、目录、相关文章
│   │   └── themes.ts                 # 八套配色的 id、标签、色块颜色
│   │   └── article-markdown.mjs      # 构建期插件：HTML 过滤、图片链接改写、原图复制
│   ├── components/
│   │   └── ArticleToc.astro          # 目录列表
│   ├── layouts/
│   │   ├── BaseLayout.astro          # HTML 外壳、导航、页脚
│   │   └── ArticleLayout.astro       # 文章页：面包屑、正文、目录、上下篇、相关
│   ├── pages/
│   │   ├── index.astro               # 首页
│   │   ├── 404.astro
│   │   ├── posts/index.astro         # 文章列表
│   │   ├── posts/[...slug].astro     # 文章详情
│   │   ├── categories/index.astro
│   │   ├── categories/[category].astro
│   │   ├── tags/index.astro
│   │   └── tags/[tag].astro
│   └── styles/global.css
├── public/
│   ├── favicon.svg
│   └── _redirects                    # 旧地址 301
├── scripts/
│   ├── new-post.mjs                  # npm run new
│   └── compress-images.mjs           # npm run img
├── docs/                             # 各轮截图与报告
├── .vscode/                          # 新建文章任务 + Frontmatter 片段
├── astro.config.mjs
├── package.json
└── README.md
```

---

## 内容系统

### 文章目录与 URL

```text
src/content/articles/
├── first-post/index.md          → /posts/first-post/
├── python-learning/index.md     → /posts/python-learning/
└── ...
```

- 目录名 = slug = URL 最后一段，**改标题不会改变链接**。
- 目录名建议英文小写 + 短横线。
- 第一轮的 `/articles/*` 通过 `public/_redirects` 301 到 `/posts/*`。

### Frontmatter 规范

推荐写法：

```markdown
---
title: "文章标题"
date: 2026-12-08
categories: [思考]
tags: [随笔, 写作]
draft: false
---
```

完整写法（字段更全，与上面等价）：

```markdown
---
title: "文章标题"
description: "一句话摘要"
date: 2026-12-08
updated: 2026-12-09
categories: [思考]
tags: [随笔, 写作]
draft: false
---
```

| 字段 | 等价写法 | 必填 | 说明 |
|---|---|---|---|
| title | — | 是 | 非空 |
| date | `published` | 是 | `YYYY-MM-DD`，决定排序 |
| updated | — | 否 | 只展示，不影响排序 |
| categories | `category` | 公开文章必填 | 只能一个；写多个会构建失败 |
| tags | — | 否 | 数组；中英文逗号、顿号都会自动拆分；同篇不能重复 |
| description | — | 否 | 不写就用站点默认描述 |
| draft | — | 否 | 默认 `false`；`true` 完全不公开 |

校验由 `src/content.config.ts` 完成，出错直接构建失败并指出文章和字段。

已知边界：YAML 会把 `2026-13-45` 这种非法日期"滚动"成合法日期（2027-02-14），schema 层拦不住。填完日期自己看一眼。

### 草稿

`draft: true` 的文章：不生成 HTML、不进首页/列表/分类/标签、直接访问 404、它的分类和标签也不出现。

### 图片

放在文章目录下：

```text
src/content/articles/my-post/
├── index.md
└── images/
    └── photo.jpg
```

正文用普通 Markdown：

```markdown
![照片说明](images/photo.jpg)

[查看原图](images/photo.jpg)
```

构建时会发生什么（`src/lib/article-markdown.mjs` + Astro 内置图片管线）：

- `<img>` 相对路径由 Astro 处理：转 WebP、文件名带内容哈希、自动补 `width/height/loading="lazy"/decoding="async"`、保留 `alt`。
- **不缩小尺寸**，只转格式。手机原图请先压缩。
- 原图会被复制到 `dist/posts/<slug>/images/`，供"查看原图"使用。
- 指向本地图片的相对 `<a>` 链接会被改写；目标文件不存在时构建失败。
- 中文、空格文件名可用（URL 里是 `%20` / `%E6%B5%8B`）。

压缩命令：

```powershell
npm run img -- my-post            # 长边压到 1600px，JPEG 质量 82，直接覆盖
npm run img -- my-post --dry      # 只预览
npm run img -- --all              # 全部文章
npm run img -- my-post --max=1200 --quality=75
```

### Markdown 支持范围

标题 1–6 级、段落、粗体、斜体、删除线、行内代码、围栏代码块（Shiki 高亮）、有序/无序/嵌套列表、引用、分割线、表格、任务列表、图片、链接。

标题自动生成锚点 ID，中文可用，重复标题加 `-1`/`-2`。

代码块的语言标记要写真实语言（`js`、`bash`、`python`、`text`）。写错会退化成 `plaintext` 并在构建日志里警告 `[Shiki] The language "..." doesn't exist`。

### 原始 HTML 策略

正文里的原始 HTML 一律丢弃（`script`、`style`、`iframe`、`object`、`embed`、`form`、`base`、`link`、`meta` 兜底移除）。只有 Markdown 生成的结构会保留。

后果：无法在文章里写 `<br>`、`<div>`、`<a target="_blank">`。需要特殊排版就用 Markdown。

---

## 页面与布局

### 页面清单

| 页面 | 地址 | 文件 |
|---|---|---|
| 首页 | `/` | `pages/index.astro` |
| 文章列表 | `/posts/` | `pages/posts/index.astro` |
| 文章详情 | `/posts/{目录名}/` | `pages/posts/[...slug].astro` |
| 分类总览 | `/categories/` | `pages/categories/index.astro` |
| 分类详情 | `/categories/{分类名}/` | `pages/categories/[category].astro` |
| 标签总览 | `/tags/` | `pages/tags/index.astro` |
| 标签详情 | `/tags/{标签名}/` | `pages/tags/[tag].astro` |
| 404 | 任意未知路径 | `pages/404.astro` |

### 导航与页脚

- 全宽横跨页面：品牌在左，`Posts / Categories / Tags` 在右，不跟随正文容器。
- 高度 82px，左右留白 32px（小屏收窄）。
- 品牌 24px / 字重 600；导航链接 16px / 字重 500，带 4px 8px 内边距，链接间距 20px（文字间 36px）。
- 当前栏目的链接用强调色（`aria-current="page"`）。
- 页脚：`日落海 · A blog written in Markdown`，896px 容器居中。

### 配色与日夜切换

八套配色，由顶栏右上角按钮切换：

| 模式 | 配色 | 背景 | 文字 | 菜单顺序 |
|---|---|---|---|---|
| 日间 | 白6（默认） | `#efece6` | `#444444` | 1 |
| 日间 | 白5 | `#f7f7f7` | `#222222` | 2 |
| 日间 | 白4 | `#edf1ed` | `#374151` | 3 |
| 日间 | 白3 | `#fffef8` | `#89c2ff` | 4 |
| 日间 | 白1 | `#f5f5f5` | `#f8b5d0` | 5 |
| 夜间 | 夜2（默认） | `#201f1e` | `#e8e4dd` | 1 |
| 夜间 | 夜3 | `#242424` | `#eeeeee` | 2 |
| 夜间 | 夜1 | `#1a1a1a` | `#e5e5e5` | 3 |

- 每套配色在 `global.css` 里有一个 `[data-theme="…"]` 块，定义 `--bg`、`--text`、`--text-muted`、`--accent`、`--rule`、`--code-bg` 六个变量。
- 除背景和正文色外，其余四个由这两色按固定比例混合得到（次要文字 42%、分隔线 86%、代码底 94%，朝背景方向；`--accent` 与正文同色）。
- `:root` 默认值就是白6，脚本不可用时页面仍是白6日间模式。
- 切换按钮：日间显示月亮，夜间显示太阳（图标表示可以切换到的那一边）。
- 点击逻辑是两步：**菜单收起时点一次 = 只展开当前模式的菜单**，不切模式、不改颜色；**菜单已展开时再点 = 才真正切换模式**，图标随之变化，菜单继续展开为新模式的列表。
- 选中某个色块后菜单自动收起；点空白处、点导航、按 Escape 也只收起菜单，不切模式。
- 两种模式各自记住上次选择：日间选白3、切到夜间再切回来，仍是白3（没选过则用默认的白6／夜2）。
- 状态存在 `localStorage` 的 `moonsea:theme` 键里：`{ theme, day, night }`。
- `src/layouts/BaseLayout.astro` 的 `<head>` 里有一段内联脚本，在首屏渲染前恢复主题，避免刷新时闪一下默认色。这是全站唯一的 JS 之一，删掉会导致刷新闪白。
- 色块颜色在 `src/lib/themes.ts` 里与 `global.css` 的 `--text` 重复定义了一次，改配色时两处要一起改。

### 文章页布局

```text
┌──────────────────────────────────────────────┐
│ 导航（全宽）                                  │
├──────────────────────────────────────────────┤
│        ┌────────┐   ┌──────────────────┐     │
│        │ 目录   │   │ 面包屑            │     │
│        │ 256px  │   │ 标题              │     │
│        │        │   │ 正文 864px        │     │
│        └────────┘   └──────────────────┘     │
└──────────────────────────────────────────────┘
```

关键数值（来自参考站 blog.sorair.top 的实测）：

| 项目 | 值 |
|---|---|
| 正文最大宽度 | `54rem` = **864px**，`margin-inline: auto` 相对视口居中 |
| 正文字号 / 行高 | 16px / 28px（约每行 54 个汉字） |
| 目录宽度 | `16rem` = **256px**，绝对定位在正文左侧 |
| 目录与正文间距 | **16px** |
| 目录内边距 | 左右 16px，链接再缩进 1.4rem |
| 目录显示断点 | `min-width: 90rem`（1440px）；更窄时整个目录不渲染 |
| 目录起始高度 | 与文章标题（H1）同高（`padding-top: 3.3rem`） |
| 目录滚动吸附 | `top: 24px`，`.toc-inner` 内部可滚动，`max-height: calc(100vh - 3rem)` |
| 普通页面容器 | `56rem`（896px）+ 16px 内边距 = 864px 内容；文章页不限制，正文自己居中 |
| 滚动条 | `scrollbar-gutter: stable` |

目录只收 **H2 和 H3**，且**至少 2 条**才显示。正文的 `#`（H1）不进目录——页面标题已经是 H1 了。

### 文章底部

- **面包屑**：`Home / Posts / 文章标题`，前两级可点。
- **上下篇**：`← Prev`（发布时间更新的一篇）/ `Next →`（更早的一篇），边界不渲染。
- **相关文章**：`Related`。评分 = 相同 tag 每个 +2、分类相同 +1；排除自己和草稿；按分数降序，同分按发布时间倒序；最多 4 篇；0 分不显示。

### 链接策略

全站所有链接都在当前页打开，没有 `target="_blank"`。外链、站内链接、图片链接、目录锚点一致。

---

## 日常操作

### 写一篇文章

```powershell
npm run new -- my-post        # 建目录 + 填好 Frontmatter（日期自动）
npm run dev                   # 本地预览 http://localhost:4321
npm run img -- my-post        # 有图片时先压缩
git add . && git commit -m "新增文章：xxx" && git push
```

VS Code 里等价操作：`Ctrl+Shift+P` → `Tasks: Run Task` → **新建文章** → 输入目录名；写完在「源代码管理」里提交并同步。

### 发布

推送到 `main` 即触发 Cloudflare Pages 自动构建部署，约 1–2 分钟。不推送、不手动上传、不改配置。

---

## 构建与部署

### 本地

```powershell
npm run build     # 产物在 dist/
npm run preview   # 预览 dist（只监听 IPv6，用 localhost 访问）
```

Windows 下如果构建以 `0xC0000409` 崩溃：删掉 `.astro` 和 `dist` 再构建一次。

### Cloudflare Pages

| 配置 | 值 |
|---|---|
| 项目名 | `moon-sea` |
| 域名 | `https://moon-sea.pages.dev` |
| 生产分支 | `main` |
| 构建命令 | `npm run build` |
| 输出目录 | `dist` |
| Node | `22.23.4`（构建环境） |
| npm | `10.9.9`（构建环境，注意和本机 11.x 的差异） |
| 计划 | 免费 |

部署失败时**线上保持上一个成功版本**，不会白屏。查原因去 Cloudflare 控制台 → Workers & Pages → moon-sea → Deployments → 看最新一条的构建日志。

---

## 已知的坑

### 1. npm 10 / 11 锁文件不兼容（最重要的坑）

本机 npm 11 生成的 `package-lock.json`，Cloudflare 的 npm 10 + Linux 会拒绝：

```text
npm error `npm ci` can only install packages when your package.json and package-lock.json are in sync.
npm error Missing: @emnapi/core@1.11.3 from lock file
```

**规律：不要动 `package.json` 的依赖，不要重新生成 `package-lock.json`。** 写文章、加脚本（不改 dependencies）都不受影响。

万不得已要改依赖时，先在本机用 npm 10 验证：

```powershell
npm exec --yes npm@10.9.9 -- ci --dry-run
```

### 2. Windows 构建偶发 `0xC0000409`

`.astro` 缓存过期时，构建可能在收尾阶段崩溃。删 `.astro` 和 `dist` 重建即可。Cloudflare 每次都是干净构建，不受影响。

### 3. `fs.cpSync` 复制中文名文件会崩进程

`article-markdown.mjs` 里复制原图用的是手写递归（`readdirSync` + `copyFileSync`），不是 `fs.cpSync`。不要改回去。

### 4. sharp 占着源文件句柄

`compress-images.mjs` 先把图片读进内存再处理，不能直接 `sharp(路径)` 后再覆盖原文件，否则 Windows 上报 `UNKNOWN: unknown error, open`。

### 5. git push 的 TLS 抖动

`github.com` 直连被重置，必须走代理。偶发 `schannel: failed to receive handshake`，直接重试一两次即可（本会话最多重试过 3 次）。

### 6. 文档类提交无法从外部验证部署

只改 README/截图时构建输出不变，没法用"新资源 404→200"判断是否部署成功。代码/样式提交可以：新哈希的 CSS 文件从 404 变 200 就说明部署成功。

### 7. 沙箱文件权限（这台机器特有）

工作区曾因 Windows ACL 缺少 `WRITE_OWNER` 导致沙箱无法写入，需要用诊断脚本修复后才能继续。

---

## 怎么自测

### 构建 + 链接检查

```powershell
npm run build
```

然后扫描 `dist/**/*.html`，把每个 `src`/`href` 里以 `/` 开头的地址按 URL 解码，检查 `dist` 下是否存在对应文件（目录则看 `index.html`）。当前基线：**32 个页面、294 个引用、0 缺失**。

### 布局测量（进阶）

用无头 Chrome + CDP：

1. 启动 `<chrome> --headless=new --remote-debugging-port=<port> --user-data-dir=<临时目录>`
2. `Emulation.setDeviceMetricsOverride` 设宽度（**不要用 `--window-size` 测移动端**，Windows 有最小宽度）
3. `Runtime.evaluate` 读 `getBoundingClientRect()`，检查正文中心与视口中心是否重合、目录是否与正文重叠、`scrollWidth` 是否大于 `innerWidth`

本地预览只监听 IPv6，页面地址用 `http://localhost:<port>`。远程站点需要给 Chrome 加 `--proxy-server=http://127.0.0.1:12450`。

---

## 设计决策记录

| 决策 | 原因 |
|---|---|
| 全部静态、无后端 | 打开就是完整 HTML，不依赖 API，几十年后还能维护 |
| 文章 URL 用目录名 | 改标题不影响链接 |
| 正文 864px / 16px | 实测参考站 blog.sorair.top，约 54 字一行，视觉接近 |
| 目录绝对定位 | 不参与正文的宽度计算，正文才能严格居中 |
| 目录 1440px 才出现 | 正文 864 + 目录 256 + 间距 16 在小屏放不下，宁可隐藏也不挤压正文 |
| 目录只收 H2/H3 | 页面标题已是 H1，正文 H1 会重复、层级混乱 |
| 原始 HTML 全部丢弃 | 防止文章内容注入脚本，本站不需要 HTML 嵌入 |
| 所有链接同页打开 | 符合 Markdown 默认行为，移动端不产生一堆标签页 |
| 图片跟文章同目录 | 文章和资源一起搬、一起删，不依赖图床 |

---

## 当前状态

已完成并上线：

- Markdown → GitHub → Astro → Cloudflare Pages 全链路
- 多文章、分类、标签、草稿过滤、时间排序
- Markdown 完整解析、文章内图片、原始 HTML 安全过滤
- 文章目录（左置、纵向位置对齐参考站）、Prev/Next、相关文章、面包屑
- 英文界面、全宽导航、移动端无目录
- 写文章脚手架（`npm run new`）、图片压缩（`npm run img`）

已知未完成：

- **真机验证**：只做过桌面浏览器的设备模拟（CDP），没有 iPhone/Android 实机测试。
- 参考站的部分视觉细节未对齐（正文 H2 字号与间距、代码块圆角与复制按钮、行内链接配色）。
- 站内多数文章仍是测试内容，需要替换成真实文章。

不在范围（明确不做）：RSS、Sitemap、深色模式、搜索、评论、图片灯箱、后台管理、数据库。


