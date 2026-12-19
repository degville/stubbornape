---
msgId: 11
title: "Durdraw: ANSI and ASCII art on the modern command line"
excerpt: "Alongside drawing and animation, Durdraw can convert images saved using Code Page 437 encoding, popular with old-school ANSI artists."
category: "ASCII art editor"
projectUrl: "https://github.com/cmang/durdraw"
edition: 41
author: graham
area: craft
tags: ["dispatch", "bbs", "terminal"]
publishedAt: "2026-12-13"
---

One of the reasons home computers in the 1980s were initially so successful was because they often shipped with a demo cassette of programs for new computer users to try. These programs would often include classic games like chess, keyboard training, and then some graphical wizardry. This wizardry would nearly always be ASCII art, or even a simple drawing tool. The Commodore 64 included a cassette, while the Commodore Amiga took this to the extreme, bundling many of its early models with the marvelous Deluxe Paint. Microsoft similarly bundled its famously long-lived Paint graphics editor, and it all helped imbue computers with a sense of fun and creativity. Durdraw does this for the modern era by being an immensely fun and surprisingly powerful text-based drawing tool that could almost run on a Commodore 64.

Durdraw is a command line ASCII art editor that behaves a lot like those early drawing programs, with either 16 or 256 colors and optional Unicode and ANSI characters. The canvas size will adapt to the size of your terminal, and you draw on the canvas by moving the cursor around and pressing keys, just as you might with any ordinary text editor. Function keys can be used to add special characters, and the majority of the drawing functionality is accessed after pressing `Escape`. You can then enter on-screen menus, or type a command directly. `Escape+c` will open the color palette, for example, while other commands will remove or add columns and lines, select colors and copy or paste sections. There’s an entire category of commands for animation too, letting you create and remove frames, duplicate and paste existing artwork, set up delays and playback speed. All of this is stored within a JSON-formatted animation file, with options to render animations and artwork within PNG and GIF files when a couple of additional dependencies are installed. It’s perfect if you’re trying to help someone get used to the command line, or show that it’s not all scary.
