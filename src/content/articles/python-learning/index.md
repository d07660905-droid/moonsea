---
title: "Python 学习记录（测试文章）"
description: "一篇用来验证分类、标签和排序的测试文章。"
published: 2026-12-07
updated: 2026-12-09
category: "技术"
tags:
  - Python
  - 编程
  - 学习
draft: false
---

# Python 学习记录（测试文章）

这是一篇测试文章，用来验证多文章系统是否正常工作。

它属于「技术」分类，带有 Python、编程、学习 三个标签。它的发布时间比其它文章新，所以应该排在文章列表的最前面。

## 内容

正文本身没有太多信息量，测试的目的是确认：

- 元数据能被正确读取
- 分类页和标签页能索引到这篇文章
- 文章详情页的链接和排序都正确

```python
def hello(name: str) -> None:
    print(f"Hello, {name}")


hello("日落海")
```

## 关于排序

这篇文章的 `updated` 比 `published` 晚，但排列位置只由 `published` 决定，修改时间不影响它在列表里的顺序。

> 测试文章，内容随时可能被替换。
