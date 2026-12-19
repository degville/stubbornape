---
msgId: 3
title: "Diskgraph: Storage I/O in 500 lines of hackable C"
excerpt: "Diskgraph is a super simple tool for monitoring storage IO, but it's also eminently hackable and easy to understand."
category: "Storage monitor"
projectUrl: "https://github.com/stolk/diskgraph"
edition: 39
author: graham
area: craft
tags: ["dispatch", "linux", "terminal"]
publishedAt: "2026-12-06"
---

These days, there are too few purely C-coded utilities that are useful, modern, self-contained, compiled in seconds, and relatively easy to understand. `diskgraph` however is one. It's an instantly compiled command line tool that draws a chart in your terminal showing storage throughput for both input and output operations. Each measurement is represented by a character sized square that represents a 500ms interval, with the Y axis showing an automatically scaled bandwidth (amount transferred over time) and the X axis showing the time frame. The blocks will scroll from the right to the left as time progresses so you can more easily see fluctuating load conditions as you read and write files, allowing you to easily see periods of peak and low transfer and how your hardware is performing. It's very simple but it presents information that isn't easily visualized any other way.

The executable takes only a single argument, the storage device, with no further options to configure how the utility looks or behaves. But this is an ideal opportunity rather than a limitation because the code for the entire project is contained within a single `.c` file of just less than 500 lines of code. This makes it ideal for study and also for user-developed modification such as extra arguments. It would be trivial to change the character I/O blocks into bars, for instance, or to add some other visualization method, or to change the way the bandwidth is calculated. It's exactly the kind of project to start with if you want to investigate more serious system-level Linux programming, maybe ultimately leading even to kernel development. The code is relatively easy to understand, operates at a low level, and should be safe to modify — diskgraph is only reading from devices rather than writing to them and requires no special privileges to do so.
