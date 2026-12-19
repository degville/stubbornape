---
msgId: 13
title: "EmissionControl2: Granular synthesis from the ground up"
excerpt: "The best thing about granular synthesis is that the output sound can sound as much or as little like the input sounds as you choose."
category: "Granular synthesizer"
projectUrl: "https://github.com/EmissionControl2"
edition: 42
author: graham
area: craft
tags: ["essay", "music"]
verdict:
  rating: "recommended"
  note: "Wild, deeply musical granular playground for sound explorers."
publishedAt: "2026-12-16"
---

Sound design is a unique preoccupation. It's seldom used professionally, other than in niche gaming and movie making scenarios, and even popular music most commonly uses pre-baked sound presets, sound libraries and default loops from applications. With the exception of people like Brian Eno, the artists and musicians themselves will typically have done very little to create their own sounds. And yet, there are many of us with an innate fascination in the qualities of sound, who want to create unique sounding audio, regardless of whether it's destined for the avant garde or the garderobe. EmissionControl2, developed by a group calling themselves the Center for Research in Electronic Art Technology (CREATE), has been made for us.

EmissionControl has been around for a long time. The original version was PowerPC-only, running on a Mac, but version 2 marked a proper open source release, and subsequently, Linux builds alongside those for macOS. This is a great thing because EmissionControl2 is a slightly crazy and utterly unique sound generator for people who want to experiment with sound. It generates audio in realtime from a series of audio files using something called granular synthesis. Granular synthesis is the audio equivalent of copying a group of closely positioned pixels in a video, mixing their relative locations up, changing their color, and blasting them onto a blank canvas. The output typically retains some flavour of the input audio files whilst generating something completely different. It can sound low-fi and gritty, with a seemingly low bitrate or sample rate. But it can also sound soft, organic and evolving. You can play the sounds and control the UI from a MIDI controller, transposing grains without producing the same sampling artifacts you get with traditional samples. It’s a sound that can't be created any other way.

> [!pull]
> Granular synthesis is the audio equivalent of copying a group of closely positioned pixels in a video, mixing their relative locations up, changing their color, and blasting them onto a blank canvas.

The grains are taken in groups from one or more sound files at a specific ‘grain rate’. The grain rate, like any of the other 14 different parameters, can be modulated by one of the 6 LFOs accessible on the right side of the UI. These 6 LFOs run independently of each other, between 0.01Hz and 30Hz (times a second), and can be either sine, saw or triangle waves, with noise for random variation. Parameters can control how the grains are panned and amplified, how they’re picked up from the audio file and the size of the window used to source them. Many of these parameters can be seen in an animated waveform preview of the audio file from where the grains are being taken. There’s even a filter to change the sound, and all of this can be modulated. Beneath the waveform view, you get to visualize the resultant audio output in both an oscilloscope and an active grain counter. When you're happy with your configuration, you can save everything as a preset and then even morph between the parameters of two separate presets. None of this would matter of course if the resultant sound was awful, but it’s not. It’s both musical and unique at the same time, and while those of us fascinated by sound design may geek out over the details, pop producers may even find something they like more than their synth presets.
