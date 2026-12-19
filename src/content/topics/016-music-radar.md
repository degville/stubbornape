---
msgId: 16
title: "Music Radar: Identifying obscure ambient tracks from the desktop"
excerpt: "Music Radar is brilliant if you listen to internet radio and need to identify a track you're listening to."
category: "Music identifier"
projectUrl: "https://github.com/keshavbhatt/music-radar"
edition: 42
author: graham
area: tools
tags: ["dispatch", "music", "linux"]
publishedAt: "2026-12-16"
---

Even though we're used to the idea of a tool that can listen to a piece of music and identify it, especially on a smartphone, the reality is often different from the description. Background noise, poor recording quality, and limited access to the clip you want to identify all inhibit the ability for these tools to do their job. Which was why there was a genuine 'jaw-dropping' moment when we first tested out Music Radar on a piece of music. The piece of music was a rather obscure ambient track from 2020 by the artist Helios entitled 'One And The Same'. It has no drums, no melody, no repeating sections, no verse and no chorus. It consists mainly of textured soft clusters of droning synthesizer chords, and at times sounds almost identical to Brian Eno's 1983 classic, Deep Blue Day. Music Radar listened to about 7 seconds of 'One And The Same' and perfectly identified it, proudly presenting the result with a thumbnail of the album cover, the title, artist and year, along with links to search YouTube, play on Spotify, and play a preview. Seriously impressive.

This power has a price, though. The analysis and results come via API access to audd.io, which permits only a few requests a day. Music Radar isn't affiliated with this service, but you can create a token for yourself by creating an account and pasting the key into the settings pane. This window also allows you to set the default recording time and which theme to use. Thanks to some clever choices, the main functionality of the application couldn't be easier to use. There are two options for sourcing the audio—a connected microphone or whatever you're using to listen to music (such as a speaker). The latter allows Music Radar to capture the audio at the highest quality, unaffected by external noise or the microphone input, and surprisingly requires no messing around with PulseAudio. However it does this, regardless of the online AI magic it must perform, it just works.
