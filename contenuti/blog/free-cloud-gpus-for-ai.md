---
titolo: Free cloud GPUs for AI: 7 services compared, limits included
descr: Kaggle, Google Colab, Hugging Face ZeroGPU, Modal, Lightning AI, Paperspace and SageMaker Studio Lab. What each one gives for free, and which ones ask for a payment card.
data: 2026-12-26
tema: Hardware
---

You can run an open AI model on a free online graphics card. Seven services come up in most lists. When we read their official pages on 26 December 2026, three of them clearly offered free GPU time without a payment card, and one was closed to new users.

**In short**

- **Best for testing a big model:** Kaggle. Two T4 cards, 30 hours a week.
- **Easiest to start:** Google Colab. The limits change and Google does not publish them.
- **Best for trying a ready-made demo:** Hugging Face ZeroGPU. A few minutes a day on a very large card.
- **Good for developers, but you need a payment method on file:** Modal, with $30 of credits a month.
- **Closed to new users:** Amazon SageMaker Studio Lab.

## The comparison

| Service | Payment method | Free GPU | Free time |
|---|---|---|---|
| [Kaggle](https://www.kaggle.com/docs/notebooks) | Not needed | 2 NVIDIA T4 | 30 hours a week, sometimes more; 12 hours per session |
| [Google Colab](https://research.google.com/colaboratory/faq.html) | Not needed | Varies | Not published; at most 12 hours per session |
| [Hugging Face ZeroGPU](https://huggingface.co/docs/hub/spaces-zerogpu) | Not needed | Half an RTX Pro 6000 Blackwell, 48 GB | 5 minutes a day with a free account, 2 without |
| [Modal](https://modal.com/pricing) | [Required](https://modal.com/docs/guide/billing) | Your choice, paid from the credits | $30 of credits a month |
| [Lightning AI](https://lightning.ai/pricing) | Not needed to start | No free GPU hours that we could confirm | One free CPU workspace, restart every 4 hours |
| [Paperspace](https://docs.digitalocean.com/products/paperspace/pricing/) | Not confirmed | M4000, 8 GB | Not confirmed |
| [SageMaker Studio Lab](https://docs.aws.amazon.com/sagemaker/latest/dg/studio-lab-overview.html) | Does not apply | Closed to new customers | None for new users |

"Not needed" means that the free offer does not ask for one on the pages we read. We tested Kaggle ourselves. For the other services we report what the official pages say.

## Kaggle: the most free hours

Kaggle gives you a notebook with two T4 cards, 4 CPU cores and 29 GB of RAM. The [weekly quota](https://www.kaggle.com/docs/efficient-gpu-usage) is 30 hours, sometimes more, and it resets every week.

We ran Qwen3.8-27B there, in the 4-bit Q4_K_M version. It wrote about 13 tokens per second. That is slow for daily work and fine for a test. The [step-by-step Kaggle guide](/blog/kaggle-free-gpu-for-ai-models) has every command, the screenshots and the rules.

Two things to know first. Your account may need a verified phone number before the GPU option works. And some Kaggle pages still mention an older P100 card, so pick **GPU T4 x2** in the menu.

## Google Colab: easy, with moving limits

Colab opens in the browser and needs no setup. Google says that GPU types, idle timeouts and usage limits [change over time](https://research.google.com/colaboratory/faq.html) and that it does not publish them. It also says that free access to GPUs is heavily restricted.

A free notebook runs for at most 12 hours, and it stops sooner if you leave it idle.

The free tier has rules that catch many AI tutorials. These are not allowed without paid compute units:

- remote control, such as SSH or a remote desktop;
- using mainly a web interface instead of the notebook, which is how many image generators work;
- distributed computing workers.

Google can end such a session at any time without warning.

## Hugging Face ZeroGPU: minutes, on a huge card

ZeroGPU works in a different way. You open a demo, called a Space, and it borrows a GPU only while it works. The default size is half of an RTX Pro 6000 Blackwell, with 48 GB of memory.

| Account | GPU time per day |
|---|---|
| No account | 2 minutes |
| Free account | 5 minutes |
| PRO account (paid) | 40 minutes |

The time resets 24 hours after your first use. Some demos ask for the full 96 GB card, and those use your minutes twice as fast.

Five minutes is enough for several images or short answers. It is not enough for a long chat with a local model. A free account can also host up to 2 ZeroGPU Spaces of its own, once the account meets Hugging Face's conditions.

## Modal: $30 a month, with a payment method

Modal's Starter plan has no monthly fee and includes $30 of compute each month. You write Python code and choose the GPU, so it suits developers more than beginners.

Its billing page is clear: you must have a payment method on file to use Modal, and you are billed when you go over the $30. The included compute also does not cover everything, for example its Model APIs. Set a [budget](https://modal.com/docs/guide/billing) before you start.

## Lightning AI: free to start, but on a CPU

Lightning's free plan includes one workspace, called a Studio, that restarts every 4 hours. The page describes it as a free **CPU** Studio. GPUs are pay as you go, and a T4 was listed at $0.55 an hour.

Many lists promise free GPU hours here. The pricing table we read shows monthly credits for the paid plans, and we could not confirm any for the free one. Check the page after you sign in, and expect to verify a real phone number.

## Paperspace and SageMaker Studio Lab

Paperspace, now part of DigitalOcean, still lists a free M4000 machine on its Free plan. The card has 8 GB of memory, so only small models fit. We did not test whether free machines are available today.

Amazon SageMaker Studio Lab appears in many older lists. Amazon now says it is no longer open to new customers. People who already have an account can keep using it.

## Which one should you use?

- **You want to try a 27-billion-parameter model:** Kaggle.
- **You want to learn Python or run a short notebook:** Google Colab.
- **You want to try an image, voice or video demo now:** a ZeroGPU Space.
- **You are building an app and accept a payment method on file:** Modal.
- **You only want to chat with a free AI:** none of these. The [free AI chats on our ranking](/) are simpler.

## Before you upload anything

- Free sessions end. Download your results before you close the notebook.
- The model and your text run on someone else's computer, so do not upload private data.
- One person, one account. Colab bans the use of several accounts to get around limits, and Kaggle allows one account per person.
- A free notebook is a place to test. It is not a server for your app.

If you test models every week, a card at home has no quota. See [how much GPU memory you need](/blog/how-much-gpu-memory-for-a-local-llm) and compare the [cards for local AI](/gpus).

Limits change often. If you find a different number on an official page, trust that page.
