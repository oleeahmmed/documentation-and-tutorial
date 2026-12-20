---
title: "পর্ব ৪: প্রাইভেট GitHub সংযোগ"
description: অফিস সার্ভারে GitHub লগইন ছাড়াই প্রাইভেট রিপো থেকে কোড আনা — GitHub App বা Deploy Key দিয়ে।
icon: KeyRound
---

## অফিস কোড পাবে কীভাবে?

অফিস VPS-এ GitHub লগইন করা নেই, আর তার দরকারও নেই। বাস্তব জীবনের **অনুমতিপত্রের** মতো: আপনি GitHub-কে বলে দেবেন "Dokploy নামের এই অ্যাপটা আমার এই চারটা রিপো **শুধু পড়তে** পারবে।" GitHub তখন Dokploy-কে একটা গোপন চাবি দেয়। ডিপ্লয়ের সময় সেই চাবি দিয়ে কোড নামানো হয়, আর build হয় যে সার্ভারে অ্যাপ চলবে সেখানে। VPS-2 বা VPS-3-এ আলাদা কিছু সেট করতে হয় না।

## উপায় ক (প্রস্তাবিত): GitHub App

1. Dokploy-তে **Settings → Git Providers → GitHub**।
2. **Create Github App** চাপুন, একটা অনন্য নাম দিন (যেমন `rahat-dokploy`), আবার **Create Github App** চাপুন।
3. GitHub-এর পেজে অ্যাপটা **Install** করুন → **Only select repositories** → `shop`, `school`, `travel`, `restaurant` টিক দিন।
4. Dokploy-তে ফিরে দেখবেন GitHub provider যোগ হয়ে গেছে।

নতুন রিপো পরে যোগ করতে GitHub-এ **Settings → Applications → Installed GitHub Apps → আপনার অ্যাপ → Configure**।

> 🪤 প্রজেক্ট বানানোর সময় কোনো রিপো তালিকায় না দেখালে কারণ প্রায় সবসময় একটাই: GitHub App-কে ওই রিপোর অনুমতি দেওয়া হয়নি।
>
> 🪤 রিপো কোনো GitHub Organization-এর হলে অ্যাপটা সেই Organization-এ install করতে হবে।

## উপায় খ (বিকল্প): Deploy Key

1. Dokploy-তে **Settings → SSH Keys** → নতুন key (যেমন `github-shop`) → public key কপি।
2. GitHub-এ `rahat/shop` → **Settings → Deploy keys → Add deploy key** → পেস্ট। "Allow write access" **টিক দেবেন না**।
3. প্রজেক্ট বানানোর সময় provider হিসেবে **Git** বেছে নিন, আর URL দিন SSH ফরম্যাটে:

```text
git@github.com:rahat/shop.git      ✅
https://github.com/rahat/shop.git  ❌
```

> 🪤 GitHub একই deploy key দুটো রিপোতে বসাতে দেয় না ("Key is already in use")। চার রিপোর জন্য চারটা আলাদা key লাগবে — এই কারণেই GitHub App সহজ।

---

**পরের ধাপ →** [পর্ব ৫: Server-1 আর Server-2 যুক্ত করা](/docs/docker/practical/remote-servers)
