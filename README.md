# FreeLLMArena

**The best free AI models, ranked by real Arena votes: free online and on your own GPUs.**

**Website: [freellmarena.com](https://freellmarena.com)** · [Italiano](https://freellmarena.com/it/) · [Español](https://freellmarena.com/es/) · [Deutsch](https://freellmarena.com/de/) · [Français](https://freellmarena.com/fr/) · [Português](https://freellmarena.com/pt/) · [日本語](https://freellmarena.com/ja/)

[![Buy me a coffee](https://img.shields.io/badge/%E2%98%95-Buy%20me%20a%20coffee-orange)](https://github.com/sponsors/MarcoDeliaBot?frequency=one-time)

Benchmarks made by the model makers are easy to tune. Arena scores come from millions of blind votes by real people, so FreeLLMArena starts from those and keeps only the models you can use for free:

- **Free chat, coding, vision, image and video models** in one ranking, with their Arena score.
- **On your own computer:** the speed on one RTX 4090 and the memory a model needs at 4-bit, so you know which GPU you need.
- **Score against size and against speed at home:** the models that give the most for your hardware.
- **History:** the top free models over the last six months, and who beats whom.
- **New and small models** that do not have Arena votes yet.
- **Where to use each model for free**, online or at home.

The data is rebuilt every day from the public Arena dataset. The site is static and is published in seven languages.

## This repository

| Folder | What it holds |
|---|---|
| `script/` | The scripts that build the data and the site (`npm run dati`, `npm run build`) |
| `dati/` | The data the site is built from |
| `sorgente/` | The site's own files: scripts, styles, fonts, headers and redirects |
| `contenuti/` | Blog posts, comparisons, guides and video pages |
| `traduzioni/` | The translations |
| `.github/workflows/` | The daily data update and the other scheduled jobs |

## More free AI tools by the same author

- [FreeDuet](https://github.com/MarcoDeliaBot/freeduet): a free, open-source alternative to Claude Duet and OpenAI dots, a self-hosted team of AI assistants.
- [handy-llm](https://github.com/MarcoDeliaBot/handy-llm): a big model thinks, a local LLM does the work for free, the big model checks.

FreeLLMArena is an independent project. It is not affiliated with LMArena or with any model maker.
