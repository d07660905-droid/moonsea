import fs from 'node:fs';
import path from 'node:path';

const slug = (process.argv[2] || '').trim();

if (!slug) {
  console.error('用法: npm run new -- <目录名>');
  console.error('例如: npm run new -- my-first-post');
  process.exit(1);
}

if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.error('目录名只能用英文小写字母、数字和短横线，例如 my-first-post');
  process.exit(1);
}

const dir = path.join('src', 'content', 'articles', slug);
const file = path.join(dir, 'index.md');

if (fs.existsSync(dir)) {
  console.error(`目录已存在：${dir}`);
  process.exit(1);
}

const now = new Date();
const date = [
  now.getFullYear(),
  String(now.getMonth() + 1).padStart(2, '0'),
  String(now.getDate()).padStart(2, '0'),
].join('-');

const template = `---
title: "给这篇文章起个标题"
date: ${date}
categories: [思考]
tags: [随笔]
draft: false
---

从这一行开始写正文。
`;

fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(file, template, 'utf8');

console.log(`已创建：${file}`);
console.log('');
console.log('接下来：');
console.log('  1. 改掉 title / categories / tags，写正文');
console.log('  2. 想先不发布就写 draft: true');
console.log(`  3. 发布后的地址：/posts/${slug}/`);
