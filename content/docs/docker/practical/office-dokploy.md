---
title: "পর্ব ৩: অফিসে (VPS-1) Dokploy"
description: শুধু অফিস সার্ভারে Dokploy ইনস্টল, অ্যাডমিন অ্যাকাউন্ট, প্যানেলের HTTPS ডোমেইন আর পোর্ট 3000 বন্ধ।
icon: Building2
---

## ৩.১ ইনস্টল (শুধু VPS-1-এ)

```bash
ssh -i key.pem ubuntu@203.0.113.10
curl -sSL https://dokploy.com/install.sh | sudo sh
```

> 🪤 `sudo` বসবে `|`-এর **পরে**। `sudo curl ... | sh` লিখলে আসল ইনস্টল চলে অনুমতি ছাড়া, তাই ব্যর্থ হয়।

৫ থেকে ১০ মিনিট পর "Congratulations, Dokploy is installed!" দেখাবে। স্ক্রিপ্টটা Docker ইনস্টল করে, Docker Swarm চালু করে, আর Dokploy-র নিজের জন্য Postgres, Redis, Traefik আর ড্যাশবোর্ড বসায়।

যাচাই:

```bash
sudo docker ps | grep dokploy
sudo docker service ls
```

কোনো সার্ভিস `0/1` দেখালে:

```bash
sudo docker service logs dokploy --tail 50
sudo docker logs dokploy-traefik --tail 50
```

> 🪤 VPS-2 বা VPS-3-এ এই ইনস্টল কমান্ড চালাবেন না। ওগুলোতে Dokploy নিজেই দরকারি জিনিস বসিয়ে নেবে ([পর্ব ৫](/docs/docker/practical/remote-servers))।
>
> 💡 এখানে তৈরি Postgres আর Redis শুধু Dokploy-র নিজের হিসাবের খাতা। ক্লায়েন্টের প্রজেক্টে এগুলো ব্যবহার হবে না।

## ৩.২ অ্যাডমিন অ্যাকাউন্ট

ব্রাউজারে `http://203.0.113.10:3000` খুলে অ্যাডমিন অ্যাকাউন্ট বানান। শক্ত পাসওয়ার্ড দিন, 2FA অপশন থাকলে চালু করুন।

## ৩.৩ প্যানেলের ডোমেইন: GitHub সংযোগের আগেই

**Settings → Web Server** → ডোমেইন `panel.mybiz.com` → HTTPS চালু → Let's Encrypt → Save। তারপর `https://panel.mybiz.com` খুলে লগইন করে দেখুন।

> 🪤 GitHub App বানানোর সময় GitHub প্যানেলের ঠিকানা মনে রাখে, আর পুশের খবর (webhook) সেখানেই পাঠায়। IP:3000 থাকা অবস্থায় GitHub App বানিয়ে পরে ডোমেইন বদলালে অটো-ডিপ্লয় কাজ নাও করতে পারে। **আগে ডোমেইন, তারপর GitHub।**

## ৩.৪ পোর্ট 3000 বন্ধ

ডোমেইন HTTPS-এ ঠিকমতো কাজ করছে নিশ্চিত হওয়ার **পরেই** Web Server সেটিংসে **Disable Port 3000** চাপুন। তারপর ক্লাউড ফায়ারওয়াল থেকেও 3000 মুছে দিন।

আটকে গেলে পোর্ট আবার খোলার কমান্ড:

```bash
sudo docker service update --publish-add published=3000,target=3000,mode=host dokploy
```

---

**পরের ধাপ →** [পর্ব ৪: প্রাইভেট GitHub সংযোগ](/docs/docker/practical/github)
