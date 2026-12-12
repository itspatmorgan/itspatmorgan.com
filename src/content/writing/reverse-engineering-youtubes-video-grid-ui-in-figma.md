---
title: "Reverse engineering YouTube's video grid UI in Figma"
description: A step-by-step video walkthrough reverse engineering YouTube’s video grid UI, plus get exclusive access to the resulting Figma file.
publishedDate: 2023-11-05
categories:
  - Newsletter
visual:
  version: 1
  theme: default
  background: warm-dark-gray
  generator:
    type: flow-field
    seed: 62
    density: 150
    steps: 100
    scale: 320
    curl: 30
    strokeWidth: 1
    opacity: 75
    color: copper
  texture: 20
  grain: 24
image: /images/writing/reverse-engineering-youtubes-video-grid-ui-in-figma/feature.jpg
canonicalUrl: "https://www.unknownarts.com/p/reverse-engineering-youtubes-video"
draft: false
archive: true
---
[Watch on YouTube](https://www.youtube.com/watch?v=-72o4Yuu8tA)

> **⭐️ This edition’s resources ⭐️**
> 
> 1. 📹 [Video work session](https://youtu.be/-72o4Yuu8tA?si=bKFfatf-LqWCT6VO) (~45min with chapters, playback speeds, and transcript)
> 2. ⚒️ [Figma community file](https://www.figma.com/community/file/1302340006895029329/reverse-ui-youtube-video-grid) (duplicate for your own personal use)

## Introducing Reverse UI

This week, I’m excited to add a new multimedia series to Better by Design focused on UI design execution and strategy. I’m calling it Reverse UI.

This will be a partner to the style of article I’ve refined over the course of the [first 100 editions of the newsletter](https://www.betterbydesign.cc/archive).

As the name suggests, Reverse UI will start with an existing piece of software UI and reverse engineer it from scratch. Some days (like today), we’ll break down parts of popular apps and others we’ll dive into common foundational elements of the web.

Each edition of Reverse UI will include three resources: a video (hosted on YouTube), a Figma file, and a newsletter post. Combined, I think these will provide a powerful base for sharing the knowledge I’ve acquired from a decade in the software design trenches.

While reading is a fantastic way to absorb strategic concepts, UI execution is still much easier to learn and repeat if you can simply observe it being done.

With that in mind, the videos will capture me working in real time, analyzing UI and recreating core elements. The goal is for these videos to feel like we’re coworkers and that you’re looking over my shoulder as we design together. The Figma file will share the output from my work session and give you a playground to attempt your own remix. The newsletter post will then bundle those up and provide a bit of extra context to tie everything together.

The exact formats are a work in progress so please share your feedback. Let’s design better, together! 🚀

***If you’re open to helping me out:***

1. Subscribe to the [YouTube channel](https://www.youtube.com/@itspatmorgan) (*I need 1,000 subscribers to unlock YouTube’s full video chapters functionality, so every bit helps!*)
2. Share this post with someone who would get value from it

Until next time,

Pat 💚

***What UI would you like to see me reverse engineer?*** Reply via email, leave a comment in Substack, or tag me on [X](https://twitter.com/itspatmorgan) to let me know!

<img src="/images/writing/reverse-engineering-youtubes-video-grid-ui-in-figma/d1d139ba.webp" alt="" width="1440" height="850" loading="lazy" decoding="async" />

We create the foundation for the component that forms this layout.

## Video Summary

While the video element on YouTube’s homepage is obviously central to the service, it also reflects a UI pattern that’s foundational to basically every internet media platform which makes it a good candidate for study.

The combination of feature image, user avatar, headline, metadata, and action buttons is widely used and remixed across web applications.

YouTube’s implementation of this pattern is highly interactive, incorporating a mini video player on hover with its own detailed set of controls. In order to keep this session a reasonable length, I chose to focus on designing only the elements necessary to capture the component in its idle state.

### Video sections

<img src="/images/writing/reverse-engineering-youtubes-video-grid-ui-in-figma/94f0d888.webp" alt="" width="1440" height="850" loading="lazy" decoding="async" />

Quick and dirty annotations to help get a sense of the layout

#### 1\. Review in the browser, annotate the layout, and take notes

I start the session by reviewing the video component in the browser and discussing the elements that compose it. We take some notes and annotate the UI to give ourselves a better sense of the data and elements we’ll want to include when we start designing.

##### Timestamps:

- [00:00](https://www.youtube.com/watch?v=-72o4Yuu8tA&t=0s) \- Introduction
- [01:57](https://www.youtube.com/watch?v=-72o4Yuu8tA&t=117s) \- Reviewing in the browser
- [04:01](https://www.youtube.com/watch?v=-72o4Yuu8tA&t=241s) \- Annotating the layout

---

<img src="/images/writing/reverse-engineering-youtubes-video-grid-ui-in-figma/fbb25414.webp" alt="" width="1440" height="850" loading="lazy" decoding="async" />

The video component consumes multiple smaller subcomponents

#### 2\. Set up Video component basics & pull out subcomponents

In this section, we lay down the basics of the components we want for our design. We start with placeholder content to shape the general layout of the video component, then work through refining the styles to align with what’s applied to the real thing. Once the core of the video component takes shape, we abstract out a series of subcomponents to give our UI more flexibility for configuration.

##### Timestamps:

- [06:50](https://www.youtube.com/watch?v=-72o4Yuu8tA&t=410s) \- Starting the component
- [18:45](https://www.youtube.com/watch?v=-72o4Yuu8tA&t=1125s) \- Refining the content
- [27:56](https://www.youtube.com/watch?v=-72o4Yuu8tA&t=1676s) \- Abstracting subcomponents

---

<img src="/images/writing/reverse-engineering-youtubes-video-grid-ui-in-figma/ff9a9315.webp" alt="" width="1440" height="850" loading="lazy" decoding="async" />

The video component exposes a variety of properties for clearer configuration when instances are used in context

#### 3\. Test the instance in context & expose component properties

In the final section, we put the video component to use in context within the YouTube homepage layout. We test that the component repeats appropriately when forming a full row of videos and update our Video component to expose its properties and make the configuration of its instances more clear.

##### Timestamps:

- [37:20](https://www.youtube.com/watch?v=-72o4Yuu8tA&t=2240s) \- Exposing component properties
- [42:40](https://www.youtube.com/watch?v=-72o4Yuu8tA&t=2560s) \- Testing the component instances in context
- [47:22](https://www.youtube.com/watch?v=-72o4Yuu8tA&t=2842s) \- Conclusion
