<picture><source media="(prefers-color-scheme: dark)" srcset="docs/hero-dark.webp"><img src="docs/hero-light.webp" alt="Lectopace. Train your eyes to read faster. Work up to 500 words a minute, and keep what you read."></picture>

<p align="center">
  <a href="https://github.com/RyderAsKing/lectopace/releases/latest"><img src="https://img.shields.io/github/v/release/RyderAsKing/lectopace?label=release&color=c23f22" alt="Latest release"></a>
  <a href="https://github.com/RyderAsKing/lectopace/actions/workflows/ci.yml"><img src="https://github.com/RyderAsKing/lectopace/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/RyderAsKing/lectopace?color=c23f22" alt="MIT licence"></a>
</p>

<h3 align="center"><a href="https://github.com/RyderAsKing/lectopace/releases/latest">Download for Android</a></h3>

Lectopace is a speed reading trainer that fits into a few minutes a day. A moving highlight leads your eyes through the page, a little faster as you improve, and short questions check that you still understand it.

## See the difference

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/pace-dark.webp"><img src="docs/pace-light.webp" alt="The same passage read at 200, 350 and 500 words a minute, side by side"></picture>

The same passage in the real app, at real speed. The app finds your speed first, then you pick a goal and work up to it.

- **Your eyes stay on track.** The highlight moves in short phrases, with the whole paragraph still in view.
- **Your pace is earned.** It goes up when you understand what you read and eases off when you don't.
- **Nothing gets in the way.** While you read, there are no timers or scores on screen.

## Fast only counts if it sticks

<table>
  <tr>
    <th width="25%">Say it yourself</th>
    <th width="25%">Put it to use</th>
    <th width="25%">Watch it climb</th>
    <th width="25%">Read anything</th>
  </tr>
  <tr>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/explain-dark.webp"><img src="docs/explain-light.webp" alt="Typing an explanation, then comparing it with a good answer" width="100%"></picture></td>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/apply-dark.webp"><img src="docs/apply-light.webp" alt="Choosing an answer and seeing why it is right" width="100%"></picture></td>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/progress-dark.webp"><img src="docs/progress-light.webp" alt="A goal of 500 words a minute, with pace bars rising from 220 to 260" width="100%"></picture></td>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/library-dark.webp"><img src="docs/library-light.webp" alt="Scrolling through reads, PDF import and books" width="100%"></picture></td>
  </tr>
  <tr>
    <td align="center">Put it in your own words, then compare.</td>
    <td align="center">One question the text never answered.</td>
    <td align="center">How close you are to your goal.</td>
    <td align="center">Your PDFs, tech reads or a classic.</td>
  </tr>
</table>

- **Something worth reading:** 14 short reads on how your phone and chatbots work, plus *Alice in Wonderland*, *The Time Machine*, *Jekyll and Hyde* and *Sherlock Holmes*.
- **Bring your own:** import a PDF and train on what you already need to read.
- **Your real speed:** a separate check without the highlight shows how fast you read on your own.
- **Quick reviews:** a tech read comes back three days later, to see if it stuck.
- **A daily reminder** on phones, if you want one.

## What the research says

Lectopace is built around what reading studies found, including the parts that speed reading adverts leave out.

- **The voice in your head helps.** Most people hear words as they read, which is called subvocalization. [When people had to block it](https://doi.org/10.1016/S0022-5371(80)90628-3), they understood less, so the app doesn't ask you to.
- **Most adults read at 175 to 300 words a minute** for non-fiction, [across 190 studies](https://doi.org/10.1016/j.jml.2019.104047). Long words slow everyone down, so harder texts get their own pace.
- **Tripling your speed isn't realistic.** [A large review](https://doi.org/10.1177/1529100615623267) found that going much faster costs understanding. The app suggests a goal about a third above your own speed, and you can choose another.
- **Smaller gains look possible.** [A study of 30 students](https://doi.org/10.1111/1467-9817.12417) found faster reading after app training, though less than that app promised. It didn't show how long the gains last.

## Yours alone

There is no account, no server and no tracking. Your reading, PDFs and progress stay on your device, and you can save a backup file whenever you like.

## Get Lectopace

| On | How |
| --- | --- |
| **Android** 8 or later | Download the `.apk` from the [latest release](https://github.com/RyderAsKing/lectopace/releases/latest) and open it. Android will ask you to allow installs from your browser. |
| **Web** | Unzip the web build from the same page onto any static host. |
| **iPhone** | [Build it yourself](docs/development.md) with Xcode for now. |

## Build it

With Node 24:

```sh
git clone https://github.com/RyderAsKing/lectopace.git
cd lectopace
npm ci
npm run dev
```

Made with React, TypeScript and Capacitor. The [development guide](docs/development.md) covers the phone apps, the code and how releases work, and the [changelog](CHANGELOG.md) lists what's new.

## Licence

[MIT](LICENSE). The included books are in the public domain, prepared from Project Gutenberg texts.

<sub>500 words a minute is a goal to train towards, not a promised result. Previews show sample progress.</sub>
