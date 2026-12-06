import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// 每篇文章一个目录：src/content/articles/<slug>/index.md
// 目录名即 slug，也是文章 URL /posts/<slug>/ 的最后一段。
// 日期必须写成 YYYY-MM-DD，或由 YAML 解析成合法 Date。
// 注意：JS 的日期解析很宽松，2026-13-45 会被"滚动"成 2027 年，
// 所以这里先按字符串格式严格卡一遍，再校验解析结果是否合法。
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const dateValue = z.preprocess(
  (raw) => (typeof raw === 'string' && !ISO_DATE_PATTERN.test(raw) ? new Date(Number.NaN) : raw),
  z.coerce
    .date()
    .refine((value) => !Number.isNaN(value.valueOf()), '日期不合法，请使用 YYYY-MM-DD 格式'),
);

const articles = defineCollection({
  loader: glob({ pattern: '**/index.md', base: './src/content/articles' }),
  schema: z
    .object({
      title: z.string().trim().min(1, 'title 必须是非空字符串'),
      description: z.string().trim().min(1, 'description 必须是非空字符串'),
      published: dateValue,
      updated: dateValue.optional(),
      category: z.string().trim().min(1, 'category 必须是非空字符串').optional(),
      tags: z.array(z.string().trim().min(1, '标签不能是空字符串')).default([]),
      draft: z.boolean(),
    })
    // 公开文章必须有分类；草稿可以暂时不写分类。
    .refine((data) => data.draft || Boolean(data.category && data.category.length > 0), {
      message: '公开文章（draft: false）必须填写 category',
      path: ['category'],
    })
    // 同一篇文章内不允许出现重复标签。
    .refine((data) => new Set(data.tags).size === data.tags.length, {
      message: '同一篇文章的 tags 不允许重复',
      path: ['tags'],
    }),
});

export const collections = { articles };
