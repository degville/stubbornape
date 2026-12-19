---
msgId: 14
title: "Chess-TUI: Austere command-line chess over SSH"
excerpt: "Play chess with a friend from the comfort of your own command line with the wonderfully austere Chess-TUI."
category: "Command line chess"
projectUrl: "https://github.com/thomas-mauran/chess-tui"
edition: 42
author: graham
area: culture
tags: ["reply", "games", "terminal"]
verdict:
  rating: "mixed"
  note: "Crisp terminal aesthetics, though still awaiting a built-in engine."
publishedAt: "2026-12-16"
inResponseTo: 5
---

Even the earliest home computers could play chess. It was one of those games you bought because you knew it could never be completed, or become redundant, and would instead teach or improve your own chess abilities for as long as the data cassette worked. Even in the age of AI, computer chess is as popular as ever, and thousands of people play chess online or on their phones every day. But what about from the command line? What about when you want to hide a chess game behind an SSH session, or some important looking coding work. Chess-TUI has you covered, and it also helps that Chess-TUI looks a lot like those early home computer chess programs. But there’s currently one important caveat, and that is that the game doesn’t yet include a chess engine to play against. This means you will either need to play against yourself, or share your terminal with a friend to play against. This isn’t ideal, but it does add a great social aspect to the game if you share a game over SSH with a trusted friend or family member, or even someone sat alongside you.

The developer is working on chess engine integration and the ability to play against a bot, as well as Universal Chess Interface support which will enable Chess-TUI to communicate with various local and online chess engines. The fundamentals of the game are already implemented, however, and include the essential rules for stalemate, piece moving and move repetition, alongside piece promotion, which is everything you need to complete a game. The ASCII graphics include valid move previews and coverage, and include a list of the moves you make on the right side of the board. It’s also tiny and very fast, and can be installed almost anywhere, either through building with cargo, or within its own Docker image for that online-hosted game. It may still be at an early stage of development, but the aesthetics of chess on the command line fit perfectly with the game itself, hopefully helping the game go from strength to strength.
