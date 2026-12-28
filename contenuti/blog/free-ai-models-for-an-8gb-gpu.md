---
titolo: No top-ranked free LLMs fit an 8 GB GPU
descr: All highest-ranked free models exceed 8 GB VRAM even at 4-bit; only smaller community models can run locally.
data: 2026-12-28
---

The free models that rank highest in FreeLLMArena’s Chat category all need more than 8 GB of VRAM. None of the top-ranked open-weight models fit fully on a GPU with 8 GB of memory, so they cannot be run locally on such hardware.

## Which free models fit an 8 GB GPU?

| Rank | Model | Lab | Score | Open weights? | Size (params) | Approx. VRAM at 4-bit | Fits on 8 GB GPU? |
|------|-------|-----|-------|---------------|---------------|----------------------|-------------------|
| 12 | Gemini 3.8 Flash (High) | Google | 1498 | free API only | n/a | n/a | No (API only) |
| 26 | Kimi K3 (Max) | Moonshot | 1488 | open weights | 2779.9 B | ~1687 GB | No single home machine |
| 30 | Qwen3.8-Max | Alibaba | 1485 | free API only | n/a | n/a | No (API only) |
| 31 | GLM-5.3 (Max) | ZAI | 1483 | open weights | 753.3 B | ~459 GB | No single home machine |
| 32 | Gemini 3.6 Flash (High) | Google | 1483 | free API only | n/a | n/a | No (API only) |
| 36 | MiMo-V2.6-Pro | Xiaomi | 1481 | open weights | 1024.2 B | ~623 GB | No single home machine |
| 37 | Kimi K3.1 Pro (Max) | Moonshot | 1480 | open weights | 2780.1 B | ~1687 GB | No single home machine |
| 43 | GLM-5.2 (Max) | ZAI | 1475 | open weights | 753.3 B | ~459 GB | No single home machine |
| 45 | GLM-5.3-Flash | ZAI | 1475 | open weights | 321.3 B | ~197 GB | Needs Mac Studio M3 Ultra 512 GB or bigger |
| 53 | Gemini 3 Flash | Google | 1473 | free API only | n/a | n/a | No (API only) |
| 61 | MiMo-V2.5-Pro | Xiaomi | 1466 | open weights | 1023.2 B | ~623 GB | No single home machine |
| 64 | GLM-5.1 | ZAI | 1465 | open weights | 753.9 B | ~460 GB | No single home machine |

*4-bit quantization reduces the memory needed for a model; the “approx. VRAM at 4-bit” column shows the estimated VRAM consumption after this compression.*

All entries that list “no single home machine” exceed the 8 GB limit even when quantized to 4-bit. The only model that could technically run on a larger machine (Mac Studio M3 Ultra 512 GB) still far exceeds 8 GB.

## Speed expectations on 8 GB cards

FreeLLMArena’s measured generation speeds use hardware with more than 8 GB of VRAM (e.g., RTX 3060 Ti, RTX 3070, RTX 3080). Because none of the top free models can fit on an 8 GB GPU, there are no direct speed measurements for that memory class. The site’s speed estimator, calibrated on 44 measurements, would predict very low token-per-second rates for any model forced to run with excessive paging, but such configurations are not recommended.

## What you can do with an 8 GB GPU

- **Use free APIs**: Models marked “free API only” (Gemini 3.8 Flash, Qwen3.8-Max, Gemini 3.6 Flash, Gemini 3 Flash) let you generate text without local VRAM constraints. You only need an internet connection and an API key if required.  
- **Run smaller community models**: While the high-ranking models are too large, many community-released 1-3 B-parameter models exist that fit comfortably on 8 GB. These are not listed in the current ranking but can be found on repositories such as Hugging Face and run with llama.cpp quantized to 4-bit or 8-bit.  
- **Upgrade VRAM**: If you plan to experiment with the top free models locally, consider a GPU with at least 12 GB (e.g., RTX 3060 12 GB, RTX 3070 8 GB, or any 16 GB card) to accommodate the quantized sizes.

## Quick reference for 8 GB GPUs

| GPU (8 GB) | Memory bandwidth (GB/s) |
|-----------|--------------------------|
| RTX 3050 8 GB | 224 |
| RTX 3060 8 GB | 240 |
| RTX 3060 Ti | 448 |
| RTX 3070 | 448 |
| RTX 4060 | 272 |
| RTX 5060 | 448 |
| RX 7600 | 288 |

Higher bandwidth can improve inference speed for models that do fit, but it does not change the memory ceiling.
