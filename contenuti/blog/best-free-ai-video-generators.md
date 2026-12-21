---
titolo: Best Free AI Video Generators on FreeLLMArena
descr: MiniMax H3 tops text-to-video and image-to-video lists, runs on RTX 3090+. Five other free models offer open weights with undisclosed sizes.
data: 2026-12-21
---

The best free AI video generators on FreeLLMArena are the MiniMax H3, Kandinsky 5.0 Video Pro, HunyuanVideo 1.5, LTX-2 19B, Wan 2.2 A14B and Mochi 1 for text-to-video, and MiniMax H3, HunyuanVideo 1.5, Wan 2.2 A14B and LTX-2 19B for image-to-video. All of them have open weights.

## Text-to-Video Free Models

Arena’s Video category lists 52 models, 7 of which are free. The top free entry is MiniMax H3, which scores 1455 and provides open weights. It contains 33.1 billion parameters, about 23 GB when stored at 4-bit precision. MiniMax H3 fits fully on an RTX 3090 or a larger GPU.

The remaining free models rank lower but still have scores from 1132 down to 1007. Kandinsky 5.0 Video Pro (score 1173) and HunyuanVideo 1.5 (score 1166) come from the Kandinsky and Tencent labs respectively. Both offer open weights, but their model size is not public. LTX-2 19B (score 1156) from Lightricks, Wan 2.2 A14B (score 1132) from Alibaba, and Mochi 1 (score 1007) from Genmo also provide open weights with undisclosed sizes.

| Rank | Model | Lab | Score | Open Weights | Size | GPU Requirement |
|------|-------|-----|-------|--------------|------|-----------------|
| 13 | MiniMax H3 | minimax | 1455 | Yes | 33.1 B params, ~23 GB @ 4-bit | RTX 3090+ |
| 41 | Kandinsky 5.0 Video Pro | kandinsky | 1173 | Yes | not public | n/a |
| 42 | HunyuanVideo 1.5 | tencent | 1166 | Yes | not public | n/a |
| 45 | LTX-2 19B | lightricks | 1156 | Yes | not public | n/a |
| 46 | Wan 2.2 A14B | alibaba | 1132 | Yes | not public | n/a |
| 52 | Mochi 1 | genmo | 1007 | Yes | not public | n/a |

## Image-to-Video Free Models

In the Image-to-Video category Arena also ranks 52 models, with 4 free entries. MiniMax H3 appears again, this time at rank 4 with a higher score of 1493. Its specifications are identical to the text-to-video version: open weights, 33.1 B parameters, ~23 GB at 4-bit, and it runs on RTX 3090 or larger GPUs.

HunyuanVideo 1.5 (score 1199) and Wan 2.2 A14B (score 1172) follow, both from Tencent and Alibaba. They provide open weights but do not disclose model size. LTX-2 19B (score 1161) from Lightricks rounds out the free list, also with open weights and an undisclosed size.

| Rank | Model | Lab | Score | Open Weights | Size | GPU Requirement |
|------|-------|-----|-------|--------------|------|-----------------|
| 4 | MiniMax H3 | minimax | 1493 | Yes | 33.1 B params, ~23 GB @ 4-bit | RTX 3090+ |
| 44 | HunyuanVideo 1.5 | tencent | 1199 | Yes | not public | n/a |
| 47 | Wan 2.2 A14B | alibaba | 1172 | Yes | not public | n/a |
| 49 | LTX-2 19B | lightricks | 1161 | Yes | not public | n/a |

## How to Pick the Right Generator

Start by checking your GPU. Only MiniMax H3 lists a concrete hardware fit: RTX 3090 or a more powerful card. If you own a smaller GPU, the other free models may still run, but Arena does not provide a specific fit. In that case, you may need to experiment or use cloud resources.

Next, consider the task. If you need a model that can handle both text prompts and video output, the top-ranked text-to-video models are a good starting point. For converting a single image into a short clip, the image-to-video list offers the same MiniMax H3 plus three alternatives that share open weights.

Score gives a quick sense of overall quality as judged by Arena’s blind human votes. Higher scores generally mean more realistic output and better alignment with prompts. All free models have relatively high scores, indicating solid performance compared with the paid alternatives.

Finally, look at openness. Every model in both categories provides open weights, so you can download and run them without a commercial license. This matches FreeLLMArena’s focus on truly free AI tools.

## Practical Tips for Running the Models

- Download the open-weight package from the model’s repository. Follow the instructions supplied by the lab.  
- Load the model in a framework that supports 4-bit quantization if you plan to run MiniMax H3. This reduces memory pressure.  
- Test with a short prompt first. Observe the generation time and quality before scaling up.  
- Keep an eye on GPU memory. Even with 4-bit compression, MiniMax H3 needs roughly 23 GB, which exceeds most consumer cards except RTX 3090 and larger.

## Where to Find More Information

FreeLLMArena lists all models, scores and hardware fits on its [models](/models) page. For a quick look at GPU compatibility, visit the site’s main page at [/](/). Use those pages to compare additional free and paid options, and to see the latest rankings as they are updated.
