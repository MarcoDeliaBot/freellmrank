---
titolo: Arena ranking of top free chat models and hardware requirements
descr: Arena ranks free chat models; Gemini 3.8 Flash leads, followed by Kimi K3, Qwen 3.8-Max and GLM-5.3-Flash, the only top model fitting a Mac Studio M3 Ultra.
data: 2026-12-14
---

The Arena’s blind human votes put a handful of free chat models at the top of the leaderboard. Gemini 3.8 Flash leads the free tier, followed by Kimi K3, Qwen 3.8-Max and several GLM-5.x variants. All of these models are either free-API only or have open weights, and most require more GPU memory than a typical home machine can provide.

## How the ranking works

Arena ranks models by human votes collected during conversations. The list below shows the free models that ranked highest among the 427 models in the Chat category (data from 2026-11-22).

## Top free chat models by Arena score

| Rank | Model | Lab | Score | Weights | Params (B) | Approx. 4-bit size | Fits fully on |
|------|-------|-----|-------|---------|------------|-------------------|---------------|
| 11 | Gemini 3.8 Flash (High) | google | 1498 | free API only | n/a | n/a | n/a |
| 22 | Kimi K3 (Max) | moonshot | 1488 | open weights | 2779.9 | ~1687 GB | no single home machine |
| 26 | Qwen 3.8-Max | alibaba | 1484 | free API only | n/a | n/a | n/a |
| 27 | Kimi K3.1 Pro (Max) | moonshot | 1483 | open weights | 2780.1 | ~1687 GB | no single home machine |
| 28 | Gemini 3.6 Flash (High) | google | 1482 | free API only | n/a | n/a | n/a |
| 31 | MiMo-V2.6-Pro | xiaomi | 1481 | open weights | 1024.2 | ~623 GB | no single home machine |
| 33 | GLM-5.3 (Max) | zai | 1481 | open weights | 753.3 | ~459 GB | no single home machine |
| 37 | GLM-5.3-Flash | zai | 1476 | open weights | 321.3 | ~197 GB | Mac Studio M3 Ultra 512 GB or bigger |
| 40 | GLM-5.2 (Max) | zai | 1475 | open weights | 753.3 | ~459 GB | no single home machine |
| 43 | DeepSeek-V4.1-Flash-20260910 (Max) | deepseek | 1474 | open weights | n/a | n/a | n/a |
| 50 | Gemini 3 Flash | google | 1473 | free API only | n/a | n/a | n/a |
| 58 | MiMo-V2.5-Pro | xiaomi | 1466 | open weights | 1023.2 | ~623 GB | no single home machine |

## What “free API only” means

Models listed as **free API only** can be accessed without a license fee, but the weights are not downloadable. You must send requests to the provider’s servers.

## Open-weight models and hardware requirements

Open-weight models let you download the files and run them locally. The table shows the approximate memory needed when the model is quantized to 4-bit. Most of the top-ranked open-weight models require substantial VRAM. GLM-5.3-Flash fits on a Mac Studio M3 Ultra with 512 GB of unified memory.

## Choosing a model for your needs

1. **No hardware, just quick access**: Use a free-API model such as Gemini 3.8 Flash or Qwen 3.8-Max. You only need an internet connection and an API key.  
2. **Local inference on a high-end consumer machine**: GLM-5.3-Flash is the only top-ranked model that fits on a Mac Studio M3 Ultra 512 GB.  
3. **Experimentation with open weights**: If you have a machine that meets the listed memory requirements, models such as MiMo-V2.6-Pro, GLM-5.3 (Max) or Kimi K3 are options.

## Where to find more details

FreeLLMArena lists all ranked models, their scores, and hardware compatibility. Visit the **Chat** section for a full view of the free chat models and the **GPU** page for a quick hardware lookup.
