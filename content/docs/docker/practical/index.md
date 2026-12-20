---
title: ৩ সার্ভারে প্র্যাক্টিক্যাল ডিপ্লয়
description: এক অফিস সার্ভারে Dokploy, দুই সার্ভারে চারটা Django প্রজেক্ট — প্রাইভেট GitHub, Docker Compose, অটো-ডিপ্লয়, ব্যাকআপ আর ট্রাবলশুটিংসহ পুরো বাস্তব গাইড।
icon: Network
---

এই গাইডে একটা বাস্তব ব্যবসার গল্প ধরে এগোনো হয়েছে: **একটা সার্ভারে শুধু Dokploy ড্যাশবোর্ড (অফিস), আর দুটো সার্ভারে ক্লায়েন্টদের Django প্রজেক্ট (রান্নাঘর)।** সব কিছু নিয়ন্ত্রণ হয় একটাই প্যানেল থেকে।

> **শেখার পরামর্শ:** খরচ কমাতে প্রথমে শুধু VPS-1 আর VPS-2 দিয়ে `shop` প্রজেক্টটা শেষ পর্যন্ত চালান। ওটা পুরো কাজ করলে বাকি তিনটা প্রজেক্ট আর VPS-3 যোগ করা শুধু একই ধাপের পুনরাবৃত্তি।
>
> নতুন হলে আগে [Dokploy Basic](/docs/docker/basic) একবার করে নিন।

## গল্পটা

রাহাতের ব্যবসার ডোমেইন `mybiz.com`। তার তিনটা VPS (IP-গুলো উদাহরণ):

| VPS | নাম | IP | RAM | কাজ |
| --- | --- | --- | --- | --- |
| VPS-1 | **অফিস** | 203.0.113.10 | 2 GB | শুধু Dokploy ড্যাশবোর্ড |
| VPS-2 | **Server-1** | 203.0.113.20 | 4 GB | `shop` আর `school` প্রজেক্ট |
| VPS-3 | **Server-2** | 203.0.113.30 | 4 GB | `travel` আর `restaurant` প্রজেক্ট |

চারটা প্রজেক্টই Django, প্রতিটার নিজের Postgres আর Redis। কোড আছে GitHub-এর **প্রাইভেট** রিপোতে: `rahat/shop`, `rahat/school`, `rahat/travel`, `rahat/restaurant`।

```text
   GitHub (প্রাইভেট রিপো)
        │  GitHub App অনুমতি দেয়
        ▼
 ┌─────────────────────┐
 │ VPS-1: অফিস          │  panel.mybiz.com
 │ Dokploy             │
 └─────────┬───────────┘
     SSH চাবি দিয়ে নির্দেশ
   ┌───────┴────────┐
   ▼                ▼
┌──────────────┐  ┌──────────────┐
│ VPS-2        │  │ VPS-3        │
│ Server-1     │  │ Server-2     │
│ shop, school │  │ travel,      │
│              │  │ restaurant   │
└──────────────┘  └──────────────┘
```

**অফিস শুধু নির্দেশ দেয়, রান্না হয় রান্নাঘরে।** কাস্টমার সাইট খুললে রিকোয়েস্ট সরাসরি Server-1 বা Server-2-তে যায়, অফিসের ভেতর দিয়ে যায় না।

## ধাপগুলো

| পর্ব | পেজ | কী করবেন |
| --- | --- | --- |
| ১ | [Django প্রজেক্ট প্রস্তুত](/docs/docker/practical/django-ready) | settings, Dockerfile, compose আগে বনাম পরে |
| ২ | [VPS, DNS, ফায়ারওয়াল আর প্রস্তুতি](/docs/docker/practical/servers) | তিনটা সার্ভার রেডি করা |
| ৩ | [অফিসে Dokploy](/docs/docker/practical/office-dokploy) | শুধু VPS-1-এ ইনস্টল, ডোমেইন, পোর্ট 3000 বন্ধ |
| ৪ | [প্রাইভেট GitHub সংযোগ](/docs/docker/practical/github) | GitHub App বা Deploy Key |
| ৫ | [Server-1 আর Server-2 যুক্ত করা](/docs/docker/practical/remote-servers) | SSH চাবি, Remote Servers, Setup |
| ৬ | [চারটা প্রজেক্ট ডিপ্লয়](/docs/docker/practical/deploy-projects) | Server ড্রপডাউন, Environment, Domain |
| ৭ | [কোথায় কী চলছে, আর অটো-ডিপ্লয়](/docs/docker/practical/how-it-runs) | `docker ps`, রিকোয়েস্টের পথ, খারাপ দিন |
| ৮ | [ব্যাকআপ](/docs/docker/practical/backup) | প্রতিদিন Postgres dump S3-এ |
| ৯ | [সমস্যা ও সমাধান + চেকলিস্ট](/docs/docker/practical/troubleshooting) | এরর দেখে কারণ খোঁজা |

## কাজের ক্রম

**আগে Django প্রজেক্ট Docker-এর জন্য প্রস্তুত → সার্ভার → Dokploy → GitHub সংযোগ → রিমোট সার্ভার → ডিপ্লয় → ব্যাকআপ।**

> 💡 সার্ভারের সব কমান্ড `sudo` দিয়ে লেখা, `ubuntu`-এর মতো সাধারণ ইউজার দিয়ে লগইন ধরে নিয়ে। নিজের কম্পিউটারের `git`, `pip`, `python` কমান্ডে `sudo` দেবেন না।

---

**শুরু করুন →** [পর্ব ১: Django প্রজেক্ট প্রস্তুত](/docs/docker/practical/django-ready)
