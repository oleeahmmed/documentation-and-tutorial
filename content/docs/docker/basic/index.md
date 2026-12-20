---
title: Dokploy Basic (AI দিয়ে সহজ পথ)
description: AI এডিটর দিয়ে Docker ফাইল বানিয়ে, কপি-পেস্ট আর কয়েকটি ক্লিকে Dokploy-তে Django ডিপ্লয় করার সবচেয়ে সহজ গাইড।
icon: Sparkles
---

এই গাইডের মূল ভাবনা: **কোড আর Docker ফাইল লেখার কাজ করবে AI এডিটর (Cursor, VS Code Copilot, Claude Code ইত্যাদি), আর আপনি শুধু কপি-পেস্ট করবেন, পুশ করবেন আর Dokploy-তে ক্লিক করবেন।**

পুরো যাত্রাটা এক নজরে:

```text
① নিজের কম্পিউটারে ছোট Django প্রজেক্ট বানানো
② AI এডিটরকে প্রম্পট দিয়ে Docker ফাইলগুলো বানিয়ে নেওয়া
③ নিজের কম্পিউটারে একবার চালিয়ে দেখা
④ GitHub-এ পুশ করা
⑤ সার্ভারে Dokploy ইনস্টল করা (জীবনে একবার)
⑥ Dokploy-তে কয়েকটা ক্লিক করে ডিপ্লয়
⑦ পরের বার থেকে: কোড বদলান → পুশ করুন → নিজে থেকে ডিপ্লয় হয়ে যায়
```

## ধাপগুলো

| ধাপ | পেজ | কী করবেন |
| --- | --- | --- |
| ১ | [ছোট Django প্রজেক্ট](/docs/docker/basic/django-project) | venv, Django, একটা অ্যাপ |
| ২ | [AI দিয়ে Docker ফাইল](/docs/docker/basic/ai-prompts) | দুটো প্রম্পট কপি-পেস্ট |
| ৩ | [নিজের কম্পিউটারে টেস্ট](/docs/docker/basic/local-test) | `docker compose` দিয়ে চালিয়ে দেখা |
| ৪ | [GitHub-এ পুশ](/docs/docker/basic/github-push) | প্রাইভেট রিপো, `.env` বাদ |
| ৫ | [সার্ভারে Dokploy ইনস্টল](/docs/docker/basic/install-dokploy) | DNS, ফায়ারওয়াল, swap, ইনস্টল, GitHub সংযোগ |
| ৬ | [Dokploy-তে ডিপ্লয়](/docs/docker/basic/deploy) | Environment, Domain, Deploy, Autodeploy |
| ৭ | [ড্যাশবোর্ড আর container চেনা](/docs/docker/basic/dashboard) | কোন মেনুতে কী, container দেখা ও ম্যানেজ |
| ৮ | [কিছু ভাঙলে: AI দিয়ে ঠিক করানো](/docs/docker/basic/fix-with-ai) | লগ কপি করে AI-কে দেওয়া |
| বোনাস | [Chatwoot ইনস্টল](/docs/docker/basic/chatwoot) | Template দিয়ে, কোনো কোড ছাড়া |

## উদাহরণে যা ধরে নেওয়া হয়েছে

| জিনিস | মান |
| --- | --- |
| প্রজেক্টের নাম | `myshop` |
| অ্যাপের ডোমেইন | `shop.mybiz.com` |
| প্যানেলের ডোমেইন | `panel.mybiz.com` |
| সার্ভারের IP | `203.0.113.10` |
| সার্ভারের ইউজার | `ubuntu` (AWS-এর ডিফল্ট) |

নিজের মানগুলো জায়গামতো বসিয়ে নেবেন।

> 💡 **`sudo` কোথায় লাগবে:** সার্ভারের সব কমান্ডে `sudo` দেওয়া আছে। কিন্তু **নিজের কম্পিউটারের** কমান্ডে (`pip`, `git`, `python`) `sudo` দেবেন না। ওখানে `sudo` দিলে ফাইলের মালিকানা আর GitHub লগইন গোলমাল হয়ে যায়।

## মনে রাখার সূত্র

**AI ফাইল বানায় → আপনি লোকালে টেস্ট করে পুশ করেন → Dokploy-তে প্রথমবার Environment, Domain আর Deploy সেট করেন → এরপর শুধু পুশ।**

> একাধিক সার্ভার, ব্যাকআপ আর বিস্তারিত ট্রাবলশুটিং দরকার হলে দেখুন: [৩ সার্ভারে প্র্যাক্টিক্যাল ডিপ্লয়](/docs/docker/practical)।

---

**শুরু করুন →** [ধাপ ১: ছোট Django প্রজেক্ট](/docs/docker/basic/django-project)
