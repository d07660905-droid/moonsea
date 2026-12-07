import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'articles'>;

const ZH = 'zh-Hans-CN';

/**
 * 分类名和标签名会直接成为 URL 的一段，出现路径分隔符会导致路由冲突，
 * 宁可在构建阶段直接失败，也不要静默覆盖。
 */
function assertUrlSegment(kind: string, value: string): void {
  if (value.includes('/') || value.includes('\\')) {
    throw new Error(
      `${kind}「${value}」包含路径分隔符 "/" 或 "\\"，会与其他页面产生路由冲突，请修改 Frontmatter。`,
    );
  }
  if (value === '.' || value === '..') {
    throw new Error(`${kind}「${value}」不是合法的 URL 段，请修改 Frontmatter。`);
  }
}

/* ———— URL ———— */

export function postUrl(slug: string): string {
  return `/posts/${slug}/`;
}

export function categoryUrl(name: string): string {
  return `/categories/${name}/`;
}

export function tagUrl(name: string): string {
  return `/tags/${name}/`;
}

/* ———— 日期 ———— */

/** 2026-12-06 */
export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** 12-06 */
export function formatMonthDay(date: Date): string {
  return isoDate(date).slice(5);
}

const ENGLISH_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** 界面用英文日期：Dec 6, 2026 */
export function formatEnglishDate(date: Date): string {
  const [year, month, day] = isoDate(date).split('-').map(Number);
  return `${ENGLISH_MONTHS[month - 1]} ${day}, ${year}`;
}

/** 按发布时间取年份，统一用 UTC，避免构建机器时区影响分组。 */
export function postYear(date: Date): number {
  return date.getUTCFullYear();
}

/* ———— 排序 ———— */

/**
 * 按 published 倒序；发布时间相同时用 slug 做稳定次级排序。
 * 排序与 updated 无关，修改 updated 不会改变文章位置。
 */
function byPublishedDesc(a: Post, b: Post): number {
  const diff = b.data.published.getTime() - a.data.published.getTime();
  if (diff !== 0) return diff;
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;
  return 0;
}

/* ———— 读取 ———— */

/** 读取全部公开文章（草稿在构建阶段就被排除），并按发布时间倒序排列。 */
export async function getPublishedPosts(): Promise<Post[]> {
  const posts = await getCollection('articles', ({ data }) => data.draft === false);

  const seen = new Set<string>();
  for (const post of posts) {
    if (seen.has(post.id)) {
      throw new Error(`文章 slug 重复：${post.id}`);
    }
    seen.add(post.id);
  }

  return [...posts].sort(byPublishedDesc);
}

/** 按年份分组，年份从新到旧。 */
export function groupByYear(posts: Post[]): { year: number; posts: Post[] }[] {
  const buckets = new Map<number, Post[]>();

  for (const post of posts) {
    const year = postYear(post.data.published);
    const bucket = buckets.get(year);
    if (bucket) {
      bucket.push(post);
    } else {
      buckets.set(year, [post]);
    }
  }

  return [...buckets.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, items]) => ({ year, posts: items }));
}

/* ———— 分类 / 标签索引 ———— */

export interface Term {
  name: string;
  count: number;
}

/** 只统计公开文章，分类不会重复出现。 */
export function collectCategories(posts: Post[]): Term[] {
  const counts = new Map<string, number>();

  for (const post of posts) {
    const category = post.data.category;
    if (!category) continue;
    assertUrlSegment('分类', category);
    counts.set(category, (counts.get(category) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name, ZH));
}

/** 只统计公开文章，标签不会重复出现。 */
export function collectTags(posts: Post[]): Term[] {
  const counts = new Map<string, number>();

  for (const post of posts) {
    for (const tag of post.data.tags) {
      assertUrlSegment('标签', tag);
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name, ZH));
}

export function postsInCategory(posts: Post[], category: string): Post[] {
  return posts.filter((post) => post.data.category === category);
}

export function postsWithTag(posts: Post[], tag: string): Post[] {
  return posts.filter((post) => post.data.tags.includes(tag));
}

/* ———— 目录 ———— */

export interface TocEntry {
  depth: 2 | 3;
  slug: string;
  text: string;
}

/** 锚点里的中文等字符需要编码，和 Markdown 生成的链接保持一致。 */
export function encodeAnchor(slug: string): string {
  return encodeURIComponent(slug);
}

/**
 * 只取正文里的二级、三级标题。锚点 ID 由 Markdown 渲染器生成，
 * 这里直接复用，不另建一套规则。
 */
export function buildToc(headings: { depth: number; slug: string; text: string }[]): TocEntry[] {
  return headings
    .filter((heading) => heading.depth === 2 || heading.depth === 3)
    .map((heading) => ({
      depth: heading.depth as 2 | 3,
      slug: heading.slug,
      text: heading.text,
    }));
}

/* ———— 相关文章 ———— */

/**
 * 只用 Frontmatter 里已有的信息打分：
 *   相同 Tag 每个 +2，分类相同 +1。
 * 分数高的在前；同分按发布时间倒序，再按 slug 稳定排序。
 */
export function relatedPosts(posts: Post[], current: Post, limit = 4): Post[] {
  const currentTags = new Set(current.data.tags);
  const currentCategory = current.data.category;

  return posts
    .filter((post) => post.id !== current.id)
    .map((post) => {
      let score = 0;

      for (const tag of post.data.tags) {
        if (currentTags.has(tag)) score += 2;
      }
      if (currentCategory && post.data.category === currentCategory) {
        score += 1;
      }

      return { post, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || byPublishedDesc(a.post, b.post))
    .slice(0, limit)
    .map((item) => item.post);
}
