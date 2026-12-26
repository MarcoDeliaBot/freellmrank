---
titolo: Free cloud GPUs for AI: 11 services compared, limits included
descr: What Kaggle, Colab, Hugging Face, Modal and others really give for free, which ones ask for a card, and which GPU to rent for each AI model.
data: 2026-12-26
tema: Hardware
---

You can run an open AI model on a free online graphics card. We read the official pages of 11 services on 26 December 2026. Only three of them clearly give a GPU to anyone, with no payment card and no approval. The others ask for a card, a request, or an account on a Chinese cloud, and one is closed to new users.

**In short**

- **Best for testing a big model:** Kaggle. Two T4 cards, 30 hours a week.
- **Easiest to start:** Google Colab. The limits change and Google does not publish them.
- **Best for trying a ready-made demo:** Hugging Face ZeroGPU. A few minutes a day on a very large card.
- **Good for developers, but you need a payment method on file:** Modal, with $30 of credits a month.
- **Free, but you must ask:** AMD Developer Cloud and molab.
- **Closed to new users:** Amazon SageMaker Studio Lab.
- **When free is not enough:** a rented 24 GB card starts at about $0.50 an hour. See [which card fits which model](#which-gpu-to-rent-for-each-model).

## The comparison

### Open to anyone, no card and no approval

| Service | Free GPU | Free time |
|---|---|---|
| [Kaggle](https://www.kaggle.com/docs/notebooks) | 2 NVIDIA T4 | 30 hours a week, 12 per session |
| [Google Colab](https://research.google.com/colaboratory/faq.html) | Varies | Not published, 12 hours at most |
| [Hugging Face ZeroGPU](https://huggingface.co/docs/hub/spaces-zerogpu) | Half an RTX Pro 6000, 48 GB | 5 minutes a day, 2 without an account |

### Free with a condition

| Service | You get | Condition |
|---|---|---|
| [Modal](https://modal.com/pricing) | $30 of credits a month | [Payment method](https://modal.com/docs/guide/billing) on file |
| [ModelScope](https://www.modelscope.cn/docs/notebook/intro) | 36 hours in total, 24 GB card | Alibaba Cloud account |
| [Tencent Cloud Studio](https://cloud.tencent.com/document/product/1039/131894) | About 16 hours of a T4, once | Tencent Cloud account |
| [AMD Developer Cloud](https://www.amd.com/en/developer/resources/technical-articles/2026/how-to-claim-amd-cloud-credits.html) | Credits for AMD Instinct cards | Request and approval |
| [molab](https://docs.marimo.io/guides/molab/) | A GPU in a free notebook | Verified academics, others case by case |
| [Lightning AI](https://lightning.ai/pricing) | Credits, amount not published | "Eligible" free accounts only |

### Uncertain or closed

| Service | Status |
|---|---|
| [Paperspace](https://docs.digitalocean.com/products/paperspace/pricing/) | Lists a free M4000 with 8 GB; we could not confirm that one is available |
| [SageMaker Studio Lab](https://docs.aws.amazon.com/sagemaker/latest/dg/studio-lab-overview.html) | Closed to new customers |

"No card" means that the free offer does not ask for one on the pages we read. We tested Kaggle ourselves. For the other services we report what the official pages say, and we did not sign up for the ones that need a request or a Chinese cloud account.

## Kaggle: the most free hours

Kaggle gives you a notebook with two T4 cards, 4 CPU cores and 29 GB of RAM. The [weekly quota](https://www.kaggle.com/docs/efficient-gpu-usage) is 30 hours, sometimes more, and it resets every week.

We ran Qwen3.8-27B there, in the 4-bit Q4_K_M version. It wrote about 13 tokens per second. That is slow for daily work and fine for a test. The [step-by-step Kaggle guide](/blog/kaggle-free-gpu-for-ai-models) has every command, the screenshots and the rules.

Kaggle also lends TPUs, Google's own AI chips, for [up to 20 hours a week](https://www.kaggle.com/docs/tpu) and 9 hours at a time. They suit training code written for them, not a quick test with Ollama.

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

There can be some free GPU time too. The [billing page](https://lightning.ai/docs/platform/overview/faq/billing) says that "eligible free plan users" receive complimentary credits, and that credits pay for compute. It does not say how many, or who is eligible, and Lightning can change them at any time. Other sites print exact numbers that do not agree with each other, so check your balance after you sign in. Expect to verify a real phone number.

## ModelScope and Tencent: free hours on Chinese clouds

**ModelScope** is Alibaba's model site, similar to Hugging Face. Each new user gets 36 hours in total on a machine with a 24 GB card, up to 10 hours at a time. You must connect an Alibaba Cloud account. The guide is in Chinese, and it says that access to some outside sites, including Hugging Face, is restricted, so plan to download models from ModelScope itself.

**Tencent Cloud Studio** gives 20 machine-hour units the first time you connect a Tencent Cloud account. A T4 uses 1.2 units an hour, so that is about 16 hours; an A10 uses 3.3, so about 6 hours. The page is in Chinese.

We did not check whether either service accepts sign-ups from every country.

## AMD Developer Cloud and molab: free if they say yes

**AMD** gives free cloud credits to members of its [AI Developer Program](https://developer.amd.com/ai-developer-program/), which is free to join. You fill in a form with your intended use and a public profile, such as GitHub or LinkedIn. AMD says approval takes 2 to 3 business days, and the credits expire 30 days after you activate them. The cards are AMD, so check that your software supports ROCm.

**molab** is a free notebook from the makers of marimo. Its promotional pages speak of free 96 GB cards for all. The documentation is stricter: "Select users can attach a GPU". Verified academic users come first, and others are decided case by case.

## Paperspace and SageMaker Studio Lab

Paperspace, now part of DigitalOcean, still lists a free M4000 machine on its Free plan. The card has 8 GB of memory, so only small models fit. We did not test whether free machines are available today.

Amazon SageMaker Studio Lab appears in many older lists. Amazon now says it is no longer open to new customers. People who already have an account can keep using it.

## Offers that look free but give you no GPU

These appear in many "free GPU" lists. We checked the official pages.

| Offer | The catch |
|---|---|
| [Google Cloud free trial](https://docs.cloud.google.com/free/docs/free-cloud-features) | $300 for 90 days, but you cannot add a GPU during the trial. Payment method required. |
| [Oracle Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) | Small AMD and Arm machines. No GPU in the list. |
| [Databricks Free Edition](https://docs.databricks.com/aws/en/getting-started/free-edition-limitations) | Notebooks with a quota. No custom models on GPU, no commercial use. |

## Which GPU to rent for each model

If the free hours are not enough, you can rent a card by the hour. Start from the model, not from the card: what matters first is whether it fits in memory.

The memory column is our estimate, from the same formula as our [Run at home simulator](/home): a 4-bit Q4_K_M file, 32,000 tokens of context and a small reserve. We did not run these models on rented cards.

| Model | Memory | Price per hour |
|---|---|---|
| Granite 4.2 8B | 11 GB | $0.50, RTX 3090 |
| Gemma 4 26B A4B | 18 GB | $0.50, RTX 3090 |
| Qwen3.8-27B | 20 GB | $0.50, RTX 3090 |
| Gemma 4 31B | 26 GB | $0.59, A40 |
| Qwen3-Next-80B-A3B | 51 GB | $1.18, 2 A40 |
| GLM-4.6V | 73 GB | $1.18, 2 A40 |
| Qwen3.5-122B-A10B | 78 GB | $1.18, 2 A40 |

The prices are from [Runpod's price list](https://www.runpod.io/pricing) on 26 December 2026. We use one provider so that the rows compare fairly. It is an example, not a recommendation, and we earn nothing from it.

The RTX 3090 has 24 GB and the A40 has 48 GB, so two A40 give you 96 GB.

Two surprises in that list. A 48 GB A40 cost less than a 32 GB RTX 5090, which was $1.39. And two A40 cost less than one 80 GB A100, at $2.09. The older cards are slower, but the model fits.

Prices move every week. [GetDeploying](https://getdeploying.com/gpus) compares over 100 providers; some of its links are affiliate links, and it marks them.

### Before you rent

- **Stop the machine when you finish.** You pay while it is on, even if it does nothing.
- **The disk can cost money when the machine is off.** On Runpod, a stopped volume disk is $0.20 per GB a month: 50 GB is $10 a month. [Its billing page](https://docs.runpod.io/pods/pricing) explains which disks are charged.
- **Copy your files before the credit ends.** On Runpod, a machine without a network volume is deleted when the balance reaches zero.
- **Use Modal's $30 first** if you write Python. At its [listed prices](https://modal.com/pricing) that is about 55 hours of a T4 or 11 hours of an 80 GB A100, counting the GPU alone.

## Which one should you use?

- **You want to try a 27-billion-parameter model:** Kaggle.
- **You want to learn Python or run a short notebook:** Google Colab.
- **You want to try an image, voice or video demo now:** a ZeroGPU Space.
- **Your model does not fit on the free cards:** rent one by the hour, starting from the table above.
- **You have an AMD project to show, or you work at a university:** ask AMD or molab.
- **You are building an app and accept a payment method on file:** Modal.
- **You only want to chat with a free AI:** none of these. The [free AI chats on our ranking](/) are simpler.

## Before you upload anything

- Free sessions end. Download your results before you close the notebook.
- The model and your text run on someone else's computer, so do not upload private data.
- One person, one account. Colab bans the use of several accounts to get around limits, and Kaggle allows one account per person.
- A free notebook is a place to test. It is not a server for your app.

If you test models every week, a card at home has no quota. See [how much GPU memory you need](/blog/how-much-gpu-memory-for-a-local-llm) and compare the [cards for local AI](/gpus).

Limits change often. If you find a different number on an official page, trust that page.
