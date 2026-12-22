<picture><source media="(prefers-color-scheme: dark)" srcset="docs/hero-dark.png"><img src="docs/hero-light.png" alt="Lectopace: one tech idea a day, at a pace that grows with you"></picture>

<p align="center">
  <a href="https://github.com/RyderAsKing/lectopace/releases/latest"><img src="https://img.shields.io/github/v/release/RyderAsKing/lectopace?label=release&color=c23f22" alt="Latest release"></a>
  <a href="https://github.com/RyderAsKing/lectopace/actions/workflows/ci.yml"><img src="https://github.com/RyderAsKing/lectopace/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

<h3 align="center"><a href="https://github.com/RyderAsKing/lectopace/releases/latest">Download for Android</a></h3>

Lectopace teaches you how everyday technology works, about four minutes at a time, and trains you to read faster without losing the meaning.

How does your phone know where it is? Why do chatbots make things up? Each read answers one question and ends on the next.

## Read with a guide

<img src="docs/reading.gif" align="right" width="300" hspace="16" alt="A highlight moving through a paragraph, a few words at a time">

A soft highlight moves through the page a few words at a time. The whole paragraph stays in view, so you always have the context.

Nothing else is on screen while you read: no timers, no scores.

**The pace follows your understanding.** It rises when you get the idea and eases off when you don't.

<br clear="right">

## Then make it stick

<table>
  <tr>
    <th width="25%">Say it yourself</th>
    <th width="25%">Use the idea</th>
    <th width="25%">See it add up</th>
    <th width="25%">Read anything</th>
  </tr>
  <tr>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/explain-dark.png"><img src="docs/explain-light.png" alt="Explaining an idea in your own words" width="100%"></picture></td>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/apply-dark.png"><img src="docs/apply-light.png" alt="A question that applies the idea to a new situation" width="100%"></picture></td>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/progress-dark.png"><img src="docs/progress-light.png" alt="Reading pace, days in a row and ideas understood" width="100%"></picture></td>
    <td><picture><source media="(prefers-color-scheme: dark)" srcset="docs/library-dark.png"><img src="docs/library-light.png" alt="Idea series, PDF import and included books" width="100%"></picture></td>
  </tr>
  <tr>
    <td align="center">Explain it in a sentence, then compare.</td>
    <td align="center">Answer a question the text didn't.</td>
    <td align="center">Pace, streak and ideas understood.</td>
    <td align="center">Import a PDF or pick a classic.</td>
  </tr>
</table>

- **14 ideas in two series:** *Inside your phone* and *Inside a chatbot*.
- **Quick reviews:** an idea comes back three days later, and again if you miss it.
- **A daily reminder** on phones, at a time you choose. It's off until you turn it on.
- **Four classics included:** *Alice in Wonderland*, *The Time Machine*, *Jekyll and Hyde* and *Sherlock Holmes*.
- **Light and dark**, with adjustable text size.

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

<sub>Screenshots show sample progress. The books are in the public domain, prepared from Project Gutenberg texts.</sub>
