---
title: "为 Druid 文档做贡献"
sidebar_label: "为 Druid 文档做贡献"
---

<!--
  ~ Licensed to the Apache Software Foundation (ASF) under one
  ~ or more contributor license agreements.  See the NOTICE file
  ~ distributed with this work for additional information
  ~ regarding copyright ownership.  The ASF licenses this file
  ~ to you under the Apache License, Version 2.0 (the
  ~ "License"); you may not use this file except in compliance
  ~ with the License.  You may obtain a copy of the License at
  ~
  ~   http://www.apache.org/licenses/LICENSE-2.0
  ~
  ~ Unless required by applicable law or agreed to in writing,
  ~ software distributed under the License is distributed on an
  ~ "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
  ~ KIND, either express or implied.  See the License for the
  ~ specific language governing permissions and limitations
  ~ under the License.
  -->

# 为 Druid 文档做贡献

Apache&circledR; Druid 是一个[社区主导的项目](https://druid.apache.org/community/)。我们非常欢迎大家为文档做贡献，无论是小的修正还是大型的新功能文档。

Druid 文档贡献者可以：

* 改进现有内容
* 创建新内容

## 入门 {#getting-started}

Druid 文档贡献者可以提交关于文档的 issue，也可以通过拉取请求（PR）提交变更。

开源的 Druid 文档位于以下地址：
https://druid.apache.org/docs/latest/design/index.html

如果需要更新 Druid 文档，请按照以下说明，在 Druid 代码仓库中找到并更新对应文档。

## Druid 代码仓库分支 {#druid-repo-branches}

Druid 团队在 `master` 分支上开展工作，并为发布版本创建分支，例如 `26.0.0`。

有关为 Apache Druid 做贡献的说明，请参阅 [`CONTRIBUTING.md`](https://github.com/apache/incubator-druid/blob/master/CONTRIBUTING.md)。

## 开始之前 {#before-you-begin}

首次为 Druid 文档做贡献之前，你必须完成以下步骤：

1. Fork [Druid 代码仓库](https://github.com/apache/druid)。你的 fork 将作为 `origin` 远程仓库。
2. 克隆你的 fork：

   ```bash
   git clone git@github.com:GITHUB_USERNAME/druid.git
   ```

   将 `GITHUB_USERNAME` 替换为你的 GitHub 用户名。
3. 在克隆 fork 的目录中，将 `apache/druid` 设置为远程 `upstream` 仓库：

   ```bash
   git remote add upstream https://github.com/apache/druid.git
   ```

4. 确认你的 fork 显示为 origin 仓库，`apache/druid` 显示为 upstream 仓库：

   ```bash
   git remote -v
   ```

5. 验证你已在 GitHub 中配置了电子邮件地址：

   ```bash
   git config user.email
   ```

   如果需要设置电子邮件地址，请参阅 [GitHub 说明](https://docs.github.com/en/github-ae@latest/account-and-profile/setting-up-and-managing-your-github-user-account/managing-email-preferences/setting-your-commit-email-address#setting-your-commit-email-address-in-git)。

6. 安装 Docusaurus，以便在本地构建站点。在 `website` 目录中运行 `npm install` 或 `yarn install`。

## 贡献 {#contributing}

在贡献之前，请确保你本地的 `master` 分支与 Apache 上游分支保持最新且同步。这有助于避免合并冲突。在你 fork 的 `master` 分支上运行以下命令：

```bash
git fetch origin
git fetch upstream
```

然后运行以下命令之一：

```bash
git rebase upstream/master
# or
git merge upstream/master
```

现在你的分支已是最新的，可以开始修改了。

1. 创建你的工作分支：

   ```bash
   git checkout -b MY-BRANCH
   ```

   请为 `MY-BRANCH` 指定功能分支的名称。

2. 找到你想修改的文件。文档的所有源文件都以 Markdown 编写，位于 `docs` 目录中。页面的 URL 包含源文件所在的子目录。例如，位于 `https://druid.apache.org/docs/latest/tutorials/tutorial-msq-extern.html` 的基于 SQL 的摄取教程，其源文件位于 `tutorials` 子目录中。

   如果要添加新页面，请在相应的子目录中创建新的 Markdown 文件。然后，从现有文件中复制 front matter 和 Apache 许可证。更新 `title` 和 `id` 字段。不要忘记将其添加到 `website/sidebars.json` 中，这样新页面才会出现在导航中。

3. 通过构建站点并访问你修改的页面，在本地测试变更。在 `website` 目录中运行 `npm run start`。默认情况下，站点会在 `localhost:3000` 上启动。如果端口 `3000` 已被占用，端口号会依次递增。

4. 使用以下命令在本地运行链接检查和拼写检查：

   ```bash
   cd website
   # You only need to install once
   npm install
   npm run build

   npm run spellcheck
   npm run link-lint
   ```

   此步骤可以节省审阅过程中的时间，因为它们比 GitHub Action 版本的检查运行得更快，能在你创建 PR 之前提醒你存在的问题。

5. 将你的变更推送到你的 fork：

   ```bash
   git push --set-upstream origin MY-BRANCH
   ```

6. 前往 Druid 代码仓库。GitHub 应该会识别出你的 fork 中有一个新分支。从你的 Druid fork 和分支向 Apache Druid 仓库的 `master` 分支创建拉取请求。

拉取请求模板内容较多。你可能不需要其中的全部信息，因此在填写时可以随意删除不需要的部分。创建拉取请求后，GitHub 会自动为该 issue 添加标签，以便审阅者查看。

文档会经历与代码类似的审阅流程，社区成员会提供反馈。审阅完成且你的变更被合并后，它们将在站点下次重新发布时出现在线上站点中。

## 风格指南 {#style-guide}

一致的风格、格式和语气有助于提升文档的可读性。
对于大多数风格相关的问题，Apache Druid 文档遵循 [Google 开发者文档风格指南](https://developers.google.com/style)。
该风格指南应作为参考，帮助贡献者和审阅者保持文档质量。

### 值得注意的风格例外 {#notable-style-exceptions}

在某些情况下，Google 风格可能会让 Druid 文档更难阅读和理解。本节列出了这些例外情况。

#### SQL 关键字语法 {#sql-keyword-syntax}

对于 SQL 关键字和函数，使用全大写，但不要使用代码字体。

:::tip

**正确**

UNNEST 子句用于展开数组值。

**错误**

\`UNNEST\` 子句用于展开数组值。
:::

#### 可选参数和实参 {#optional-parameters-and-arguments}

对于可选参数和实参，请将可选参数和前面的命令用方括号括起来。

:::tip

**正确**

HUMAN_READABLE_BINARY_BYTE_FORMAT(value[, precision])

**错误**

HUMAN_READABLE_BINARY_BYTE_FORMAT(value, \[precision])
:::

#### Markdown 表格格式 {#markdown-table-format}

在编辑或添加表格时，不要在 Markdown 源码中添加多余的字符来“美化”表格格式。
一些代码编辑器默认会自动格式化表格。
更多信息请参阅开发者[风格指南](https://github.com/apache/druid/blob/master/dev/style-conventions.md)。

:::tip

**正确**

```markdown
| Column 1 | Column 2 | Column 3 |
| --- | --- | --- |
| value 1 | val 2 | a-very-long-value 3 |
```

**错误**

```markdown
| Column 1 | Column 2 | Column 3            |
| -------- | -------- | ------------------- |
| value 1  | val 2    | a-very-long-value 3 |
```

:::

### 风格检查清单 {#style-checklist}

在发布新内容或更新现有主题之前，你可以使用以下检查清单对文档进行审核，确保你的贡献与现有文档保持一致：

* 使用描述性的链接文字。如果链接会下载文件，请注明这一操作。
* 尽可能使用现在时。
* 尽量避免否定结构。换句话说，应告诉读者应该做什么，而不是不应该做什么。
* 使用清晰、直接的语言。
* 使用描述性的标题。
* 避免以现在分词或动名词作为标题的第一个词。一个简单的判断方法是不要以 `-ing` 结尾的单词开头。例如，不要用“Configuring Druid”，而应用“Configure Druid”。
* 文档标题和标题使用句子式大小写。
* 不要使用文字图片或代码示例图片。
* 如果可以，图片优先使用 SVG 而不是 PNG。
* 为每张图片提供替代文字或等效的文字说明。
* 使用恰当的文本格式。例如，确保代码片段和属性名使用代码字体，UI 元素使用粗体。一般情况下，除非有充分理由，应避免使用粗体或斜体来强调某些词语。
* 将条件从句放在操作说明之前。在以下示例中，“to drop a segment”是条件从句：to drop a segment, do the following。
* 避免使用带有性别色彩的代词，改用“they”。
* 使用第二人称单数，即用“you”而不是“we”。
* 当美式拼写与英联邦（“英式”）拼写不同时，使用美式拼写。
* 不要使用被视为不尊重的术语。可参考 Google 的[词汇表](https://developers.google.com/style/word-list)，获取指导和替代用词。
* 使用直引号和直撇号，而不是弯引号。
* 在列表、表格或操作步骤之前，用一句引导性的话介绍，让读者对接下来的内容有所准备。
