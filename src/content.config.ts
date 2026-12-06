import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * Frontmatter 规范
 *
 * 主推写法（常见博客习惯）：
 *   title / date / categories / tags / draft
 * 兼容写法（第二轮初版）：
 *   title / published / category / tags / draft
 *
 * 两者可以混用，构建时会先归一化成同一套字段再校验。
 */

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// 日期必须写成 YYYY-MM-DD。注意 JS 的日期解析很宽松，
// 2026-13-45 会被"滚动"成 2027 年，所以先按字符串格式严格卡一遍。
const dateValue = z.preprocess(
  (raw) => (typeof raw === 'string' && !ISO_DATE_PATTERN.test(raw) ? new Date(Number.NaN) : raw),
  z.coerce
    .date()
    .refine((value) => !Number.isNaN(value.valueOf()), '日期缺失或不合法，请使用 YYYY-MM-DD 格式'),
);

/**
 * 标签/分类支持三种写法：
 *   tags: [生活, 技术]
 *   tags: [生活，技术]   ← 全角逗号也拆开
 *   tags: 生活, 技术
 */
function toStringList(value: unknown): unknown {
  if (value === undefined || value === null) return [];

  if (typeof value === 'string') {
    return value
      .split(/[,，、]/)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  if (Array.isArray(value)) {
    return value.flatMap((item) =>
      typeof item === 'string'
        ? item
            .split(/[,，、]/)
            .map((part) => part.trim())
            .filter(Boolean)
        : [item],
    );
  }

  return value;
}

export const collections = {
  articles: defineCollection({
    loader: glob({ pattern: '**/index.md', base: './src/content/articles' }),
    schema: z.preprocess(
      (raw) => {
        if (typeof raw !== 'object' || raw === null) return raw;

        const data = { ...(raw as Record<string, unknown>) };
        const categories = toStringList(data.categories ?? data.category);
        const firstCategory =
          data.category ?? (Array.isArray(categories) ? (categories[0] as string | undefined) : undefined);

        return {
          ...data,
          published: data.published ?? data.date,
          categories: Array.isArray(categories) ? categories : data.categories,
          category: firstCategory,
          tags: toStringList(data.tags),
        };
      },
      z
        .object({
          title: z.string().trim().min(1, 'title 必须是非空字符串'),
          description: z.string().trim().default(''),
          published: dateValue,
          updated: dateValue.optional(),
          category: z.string().trim().min(1, 'category 必须是非空字符串').optional(),
          categories: z.array(z.string()).optional(),
          tags: z.array(z.string().trim().min(1, '标签不能是空字符串')).default([]),
          draft: z.boolean().default(false),
        })
        .superRefine((data, ctx) => {
          if (!data.draft && !data.category) {
            ctx.addIssue({
              code: 'custom',
              path: ['category'],
              message: '公开文章必须填写 categories（或 category）',
            });
          }

          if ((data.categories?.length ?? 0) > 1) {
            ctx.addIssue({
              code: 'custom',
              path: ['categories'],
              message: '一篇文章只能属于一个分类，categories 里请只写一个',
            });
          }

          if (new Set(data.tags).size !== data.tags.length) {
            ctx.addIssue({
              code: 'custom',
              path: ['tags'],
              message: '同一篇文章的 tags 不允许重复',
            });
          }
        }),
    ),
  }),
};
