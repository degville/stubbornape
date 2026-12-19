---
msgId: 1
title: "MBSE BBS: Running your own bulletin board system"
excerpt: "Fulfil your teenage dreams by becoming the sysop of your own bulletin board system."
category: "Old-school BBS"
projectUrl: "https://sourceforge.net/projects/mbsebbs/"
edition: 39
author: graham
area: culture
tags: ["dispatch", "bbs", "small-web"]
publishedAt: "2026-12-06"
---

Those of us of a certain age will remember that there was a time before the internet, before this blanket of pervasive data we all now live under. In the decade prior to the world wide web, if you wanted your computer to communicate with other computers, you did it on a 1:1 basis across a telephone line. You dialled a number and another computer answered before proceeding to negotiate a stream of ASCII going back and forth down the line. There were many popular 'online' services that you could pay to access, but perhaps the best use of this technology was the humble BBS or bulletin board system. These were portals for files, messages and games that were usually run from a home computer with nothing more than one or two phone lines that became available in the middle of the night.

The internet killed the BBS scene, but it's now having a slight renaissance, partly for nostalgia but also because the web has become hugely distracting. These new BBSs, and even the old ones restored from backups, are accessible over a simple telnet connection (and sometimes SSH), and you can even become the 'sysop' of your domain. MBSE BBS is a modern BBS you can still install that's still being updated. It takes some setting up. There's a 192 page user guide, and you need to build the packages and navigate a `/opt`-based installation that needs a demanding set of privileges, but it's perfect running on an isolated computer such as a Raspberry Pi. Your users will then be able to create accounts and login, leave messages, download and upload curated files and chat with each other. You can even allow as many concurrent users as you need. All of this via a simple terminal and text.
