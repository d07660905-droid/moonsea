---
title: "Markdown 完整功能测试"
date: 2026-12-12
categories: [测试]
tags: [Markdown, 图片, 测试]
draft: false
---

这是一篇用来验收的测试文章，覆盖本轮需要支持的全部 Markdown 能力。

## 标题层级

### 三级标题

#### 四级标题

##### 五级标题

###### 六级标题

## 段落与强调

这是第一段，包含**粗体文字**、*斜体文字*、~~删除线文字~~ 和 `行内代码`。

这是第二段。中文与 English mixed 混排时，行距和标点也要正常，不能把整篇文章压成一段。

## 列表

无序列表：

- 第一项
- 第二项
  - 嵌套项 A
  - 嵌套项 B
- 第三项

有序列表：

1. 第一步
2. 第二步
   1. 子步骤一
   2. 子步骤二
3. 第三步

## 引用与分割线

> 这是一段引用文字。
>
> 引用可以有多段。

---

## 代码块

```python
def greet(name: str) -> str:
    """一个足够宽的行，用来测试代码块横向滚动不会撑破页面。"""
    return f"Hello, {name}! 这一行故意写得很长很长，用来验证 long code 的横向滚动行为。"
```

## 表格

| 名称 | 说明 |
|---|---|
| Python | 编程语言 |
| Astro | 静态网站框架 |

## 任务列表

- [ ] 尚未完成
- [x] 已经完成

## 图片

JPG：

![JPG 风景照片](images/test-landscape.jpg)

PNG：

![PNG 猫咪](images/test-cat.png)

WebP：

![WebP 图片](images/test-image.webp)

文件名带中文和空格（用百分号编码）：

![中文空格文件名](images/%E6%B5%8B%E8%AF%95%20%E5%9B%BE%E7%89%87.png)

和 first-post 同名的 `cover.png`：

![同名图片 A](images/cover.png)

外部图片：

![外部图片](https://placehold.co/600x400.png)

## 链接

外部链接（带查询参数和锚点）：

[Astro 官网](https://astro.build/?from=moonsea&page=1#install)

站内文章链接：

[回到第一篇文章](/posts/first-post/)

图片文件链接：

[查看原图](images/test-landscape.jpg)

## 锚点

[跳转到「列表」](#列表)

## 重复标题

## 重复标题

## 中文标题

[跳转到中文标题](#中文标题)
