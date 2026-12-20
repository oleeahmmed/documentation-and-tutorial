---
title: "পর্ব ৭: কোথায় কী চলছে, আর অটো-ডিপ্লয়"
description: প্রতিটা সার্ভারে আসলে কোন container চলে, কাস্টমারের রিকোয়েস্ট কোন পথে যায়, পুশ করলে কী হয়, আর খারাপ দিনে কী হয়।
icon: Eye
---

## ৭.১ নিজের চোখে দেখা

**VPS-1 (অফিস):**

```bash
ssh -i key.pem ubuntu@203.0.113.10
sudo docker ps --format '{{.Names}}'
```

```text
dokploy
dokploy-postgres
dokploy-redis
dokploy-traefik
```

এখানে কোনো ক্লায়েন্টের প্রজেক্ট নেই। শুধু রিমোট সার্ভারে ডিপ্লয় করলে Dokploy নিজে প্রায় ২৫০ MB RAM নেয়।

**VPS-2 (Server-1):**

```text
dokploy-traefik
shop-xxxxxx-web-1      shop-xxxxxx-db-1      shop-xxxxxx-redis-1    shop-xxxxxx-worker-1
school-xxxxxx-web-1    school-xxxxxx-db-1    school-xxxxxx-redis-1  school-xxxxxx-worker-1
```

**VPS-3 (Server-2):** travel আর restaurant-এর container, একই ধরনে।

> 💡 Dokploy নামের মাঝে একটা র‍্যান্ডম অংশ যোগ করে (`shop-xxxxxx-db-1`)। কমান্ডে নাম লাগলে আগে `sudo docker ps` দেখে নিন।

## ৭.২ কাস্টমারের রিকোয়েস্ট কোন পথে যায়

```text
ব্রাউজার: shop.mybiz.com
 → DNS → 203.0.113.20 (VPS-2)
 → Traefik (443, HTTPS)
 → shop-...-web-1 :8000 (gunicorn/Django)
 → shop-...-db-1 (Postgres)
```

এই পথের কোথাও অফিস (VPS-1) নেই।

## ৭.৩ কোড পুশ করলে অটো-ডিপ্লয়

প্রতিটা Compose সার্ভিসের সেটিংসে **Autodeploy** চালু করুন। এরপর:

```text
রাহাত: git push origin main  (rahat/school)
 → GitHub, Dokploy-কে খবর দেয় (panel.mybiz.com)
 → Dokploy চাবি দিয়ে VPS-2-তে ঢোকে
 → সেখানে কোড নামায়, image build করে, school-...-web নতুন করে চালায়
 → entrypoint migrate চালায়
 → school-এর ডাটাবেস যেমন ছিল তেমনই থাকে
```

> 🪤 একটা ভুল migration সরাসরি প্রোডাকশনে চলে যেতে পারে। ক্লায়েন্টের প্রজেক্টে `main`-এ সরাসরি কাজ করবেন না — `dev`-এ কাজ করে টেস্ট করুন, তারপর `main`-এ merge।

## ৭.৪ খারাপ দিনগুলো

**VPS-1 (অফিস) ক্র্যাশ করল:** চারটা সাইট সাধারণত চলতেই থাকে, কাস্টমার কিছু টের পায় না। শুধু অফিস চালু না হওয়া পর্যন্ত নতুন ডিপ্লয় করা যায় না।

**VPS-2 (Server-1) ক্র্যাশ করল:** shop আর school ডাউন। travel আর restaurant **একদম স্বাভাবিক**, কারণ ওরা আলাদা সার্ভারে।

**school-এর একটা বাগ সব RAM খেয়ে ফেলল:** compose-এ memory limit থাকলে শুধু school-এর web রিস্টার্ট হবে, shop বেঁচে যাবে। limit না থাকলে পুরো VPS-2 ধীর হয়ে যাবে।

**কোনো সার্ভার পুরো হারিয়ে গেল:** নতুন VPS → Remote Server হিসেবে যোগ → প্রজেক্ট আবার ডিপ্লয় → [ব্যাকআপ](/docs/docker/practical/backup) থেকে ডাটাবেস restore → DNS নতুন IP-তে।

---

**পরের ধাপ →** [পর্ব ৮: ব্যাকআপ](/docs/docker/practical/backup)
