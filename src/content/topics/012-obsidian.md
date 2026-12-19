---
msgId: 12
title: "Obsidian: Plain Markdown notes and the graph between them"
excerpt: "Flat Markdown files inside a local directory, wired together with wiki links and a live relationship graph."
category: "Knowledge editor"
projectUrl: "https://obsidian.md"
edition: 42
author: graham
area: tools
tags: ["essay", "writing"]
verdict:
  rating: "essential"
  note: "Local Markdown plus a live link graph—worth a permanent slot."
publishedAt: "2026-12-16"
inResponseTo: 6
---

Linux is the worst choice of operating system for people who like to procrastinate because there’s simply too much choice. There’s also so much to learn when you do make a choice that it makes decisions even easier to postpone while you research another option. This is particularly true when it comes to note writing applications, because procrastinators are also often prolific note takers. There are so many ways to make your own notes that it’s easier to spend time researching them than it is to make a decision and start using one. There are command line tools, markdown editors, editor add-ons like vimwiki and Emacs Org mode, and `echo` on the command line to a simple file. These all have their advantages, but none of them can easily link between notes and their wider context as you add links, make notes, and create different categories. This is a problem that Obsidian has been developed to solve, and it’s already become hugely popular in the world of productivity hacking, thanks to it both supplanting other proprietary applications and by being particularly good.

Obsidian is a desktop-bound note taking application built on Electron. It takes more system resources than `nano` but you do get beautiful font rendering, spellchecking, syntax highlighting and excellent cross-platform compatibility, with AppImages for both ARM64 and x86, as well as a multitude of other install options. To start taking notes you first need to create a vault. A vault is like a folder or directory, and Obsidian includes a brilliant example ‘Help’ vault containing its own documentation. With a vault started or loaded, `CTRL-N` will create a new note and you can start typing. The notes themselves are written in simple markdown so they can be read as raw text without difficulty, and they remain easily accessible from whatever other editor you might want to use. The editing view can be split to show more than one note at a time, and a preview button lets you quickly see how they look rendered outside of the markdown syntax. This can all be a little confusing in the beginning, but along with the excellent help documentation there’s also a great hint system that will pop-up to show you options when you start using commands and linking things. A command palette can also be opened to show all the shortcuts, and there’s a markdown bulk-importer that will convert some of the special formatting from rival applications. Markdown also means there’s very little to learn about the syntax, except in the way Obsidian uses links.

![Obsidian desktop workspace showing the vault file tree, a Markdown note with YAML frontmatter, and the outgoing links pane](../../assets/topics/012-obsidian-workspace.jpg "Obsidian's three-pane workspace: local vault tree, plain Markdown editor, and linked files.")

The real genius of Obsidian is the way it’s built around links, or connections. These are created by adding double square brackets to standard markdown link syntax, creating backlinks to pages within the vault. If a page doesn’t exist, it can be created at the same time with a simple click. In this way you can quickly write not just your notes but also build a complex model of the relationships between one note and another without any further effort. Obsidian’s best use of this feature is in the graph view. This is a way to visualize your links, showing a node for each document and lines between nodes to illustrate the links. Cursor over a single note to highlight its connections and explore more relationships by filtering the nodes or animating their creation over time. It’s a brilliant way of seeing which notes are interrelated and how they’re organised, and a genuine reason to use Obsidian over any other note taking tool you might otherwise be tempted by.
