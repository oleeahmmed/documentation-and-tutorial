---
title: "ধাপ ৭: ড্যাশবোর্ড আর container চেনা"
description: Dokploy-র কোন মেনুতে কী থাকে, একটা সার্ভিসের ট্যাবগুলো কী কাজের, আর container কীভাবে দেখবেন ও ম্যানেজ করবেন।
icon: LayoutDashboard
---

Dokploy-তে কাজের গঠন তিন স্তরের:

```text
Project (যেমন: myshop)
 └── Service (যেমন: web অ্যাপ বা chatwoot)   ← Application / Compose / Database
      └── Containers (web, db, redis ...)
```

## বাম পাশের মেনু

| মেনু | কী আছে | কখন লাগবে |
| --- | --- | --- |
| **Home** | প্রজেক্ট, সার্ভিস আর সাম্প্রতিক ডিপ্লয়ের সারাংশ | সব ঠিক চলছে কিনা এক নজরে দেখতে |
| **Projects** | আপনার সব প্রজেক্ট | **৯০% কাজ এখানেই** |
| **Monitoring** | সার্ভারের CPU, RAM, ডিস্ক | সার্ভার ধীর মনে হলে |
| **Docker** | সার্ভারে চলা সব container, Dokploy-র বাইরে বানানোগুলোসহ | সব container এক জায়গায় দেখতে |
| **Traefik File System** | Traefik-এর কনফিগ ফাইল | শুরুতে হাত দেবেন না |
| **Settings → Web Server** | প্যানেলের ডোমেইন, Traefik, Docker cleanup, Dokploy আপডেট | প্যানেলের ডোমেইন, আপডেট, জায়গা খালি করা |
| **Settings → Git Providers** | GitHub বা GitLab সংযোগ | প্রাইভেট রিপো ডিপ্লয় করতে |
| **Settings → SSH Keys** | চাবি | রিমোট সার্ভার বা Git-এর জন্য |
| **Settings → Remote Servers** | অন্য VPS যোগ করা | পরে একাধিক সার্ভার হলে |
| **Settings → S3 Destinations** | ব্যাকআপ কোথায় যাবে | ব্যাকআপ সেট করতে |
| **Settings → Notifications** | Telegram, Slack, ইমেইল | ডিপ্লয় ফেল করলে খবর পেতে |
| **Settings → Users** | টিমের সদস্য আর রোল | কর্মচারীকে অ্যাক্সেস দিতে |

> ভার্সনভেদে কোনো মেনুর নাম সামান্য আলাদা হতে পারে।

## একটা সার্ভিস খুললে ওপরের ট্যাবগুলো

| ট্যাব | কাজ |
| --- | --- |
| **General** | Deploy, Reload, Stop, Start, আর সোর্স (GitHub, Template ইত্যাদি) |
| **Environment** | পাসওয়ার্ড আর সেটিং। বদলানোর পর অবশ্যই **Deploy** চাপতে হয় |
| **Domains** | ডোমেইন, পোর্ট, HTTPS |
| **Deployments** | আগের ডিপ্লয়ের তালিকা আর build লগ। ডিপ্লয় ফেল করলে কারণ এখানে |
| **Logs** | container বেছে নিয়ে লাইভ লগ। অ্যাপ ক্র্যাশ করলে এরর এখানে |
| **Monitoring** | এই সার্ভিস কত RAM আর CPU নিচ্ছে |
| **Advanced** | volume, রিসোর্স লিমিট, compose এডিট |

## Container দেখা আর ম্যানেজ করা

### ড্যাশবোর্ড থেকে (সহজ পথ)

- **সার্ভিস → Logs** → ড্রপডাউন থেকে container বেছে লাইভ লগ দেখুন
- **সার্ভিস → General** → Deploy, Reload, Stop, Start
- **সার্ভিস → Monitoring** → RAM আর CPU
- **বাম মেনু → Docker** → সার্ভারের সব container, প্রতিটার লগ, টার্মিনাল আর কনফিগ

### সার্ভারের টার্মিনাল থেকে

```bash
sudo docker ps                                         # চলমান container
sudo docker ps -a                                      # বন্ধগুলোসহ সব
sudo docker ps --format '{{.Names}}' | grep web        # শুধু web container
sudo docker logs -f --tail 100 CONTAINER_NAME          # লাইভ লগ (বের হতে Ctrl+C)
sudo docker stats                                      # কে কত RAM/CPU নিচ্ছে
sudo docker restart CONTAINER_NAME                     # একটা container রিস্টার্ট
sudo docker exec -it CONTAINER_NAME sh                 # container-এর ভেতরে ঢোকা
sudo docker system df                                  # Docker কত ডিস্ক নিচ্ছে
```

`CONTAINER_NAME`-এর জায়গায় আসল নাম বসান। Dokploy নামের মাঝে একটা র‍্যান্ডম অংশ যোগ করে (যেমন `myshop-web-x7k2ab-web-1`), তাই আগে `sudo docker ps` দিয়ে পুরো নাম দেখে নিন।

> ⚠️ container-এর ভেতরে কোনো ফাইল বদলালে পরের Deploy-তে সেটা মুছে যায়। স্থায়ী পরিবর্তন করবেন কোডে (AI দিয়ে, তারপর পুশ) বা Environment ট্যাবে।
>
> ⚠️ `sudo docker volume rm` বা `docker compose down -v` চালালে ডেটা চিরতরে মুছে যায়।

## রোজকার ছোট কাজ

- **জায়গা খালি করা:** **Settings → Web Server**-এ Docker cleanup, অথবা `sudo docker image prune -a -f`
- **নোটিফিকেশন:** **Settings → Notifications** → Telegram যোগ করুন, ডিপ্লয় ফেল করলে সাথে সাথে খবর পাবেন
- **Dokploy আপডেট:** **Settings → Web Server**-এ আপডেট অপশন

---

**পরের ধাপ →** [কিছু ভাঙলে: AI দিয়ে ঠিক করানো](/docs/docker/basic/fix-with-ai)
