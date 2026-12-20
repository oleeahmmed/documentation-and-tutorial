---
title: "পর্ব ৬: চারটা প্রজেক্ট ডিপ্লয়"
description: প্রতিটা প্রজেক্ট সঠিক সার্ভারে — Server ড্রপডাউন, Environment, Domain, Deploy আর সুপারইউজার।
icon: Rocket
---

## ৬.১ `shop` (Server-1-এ), প্রতিটা ক্লিক ধরে

1. **Projects → Create Project** → নাম `shop`।
2. প্রজেক্টের ভেতরে **Create Service → Compose**।
3. **Compose Type: Docker Compose** বেছে নিন, "Stack" নয়।
4. **Server: `server-1`** — পুরো গাইডের সবচেয়ে গুরুত্বপূর্ণ ক্লিক। কোনো সার্ভার বেছে না দিলে সার্ভিস ডিফল্টভাবে অফিস সার্ভারেই চলে যায়।
5. **Provider: GitHub** → Repository `rahat/shop` → Branch `main`।
6. **Compose Path:** `./docker-compose.yml` (ডেভ ফাইলটা নয়)।
7. **Environment** ট্যাবে দিয়ে Save:

   ```text
   DJANGO_SECRET_KEY=এখানে-লম্বা-র‍্যান্ডম-স্ট্রিং
   ALLOWED_HOSTS=shop.mybiz.com
   CSRF_TRUSTED_ORIGINS=https://shop.mybiz.com
   DB_NAME=shop
   DB_USER=shop
   DB_PASSWORD=shop-er-shokto-password
   ```

   SECRET_KEY বানাতে নিজের কম্পিউটারে চালান:

   ```bash
   python -c "import secrets; print(secrets.token_urlsafe(50))"
   ```

8. **Domains** ট্যাব: Host `shop.mybiz.com`, Service Name **`web`**, Container Port **`8000`**, HTTPS চালু, Certificate Let's Encrypt।
9. **Deploy** চাপুন, তারপর **Deployments** বা **Logs** ট্যাবে build দেখুন।

> 🪤 Stack মোড `build:` লাইন উপেক্ষা করে — তখন Dockerfile থেকে image তৈরিই হবে না।
>
> 🪤 Domains-এ Service Name হতে হবে compose-এর সার্ভিসের নাম (`web`), আর পোর্ট হতে হবে container-এর ভেতরের পোর্ট (8000)। ভুল দিলে 404 বা Bad Gateway।
>
> 🪤 প্রথম ডিপ্লয়ের পর `DB_PASSWORD` বদলালে ডাটাবেসের পাসওয়ার্ড **বদলায় না** — Postgres শুধু প্রথমবার পাসওয়ার্ড সেট করে। তখন "password authentication failed" আসে।
>
> 🪤 একই সার্ভারে একসাথে দুটো প্রজেক্ট ডিপ্লয় করলে দ্বিতীয়টা "queued" থাকে, কারণ প্রতিটা সার্ভারে ডিফল্টভাবে একবারে একটাই build চলে। এটা এরর নয়।

## ৬.২ সুপারইউজার বানানো

Dokploy-তে প্রজেক্টের **Docker** বা **Terminal** অংশে `web` container বেছে নিয়ে `python manage.py createsuperuser` চালান। অথবা সার্ভারে ঢুকে:

```bash
ssh -i key.pem ubuntu@203.0.113.20
sudo docker ps --format '{{.Names}}' | grep web          # container-এর পুরো নাম দেখুন
sudo docker exec -it CONTAINER_NAME python manage.py createsuperuser
```

তারপর `https://shop.mybiz.com/admin` খুলে লগইন করুন। CSS ঠিক দেখালে WhiteNoise কাজ করছে।

## ৬.৩ বাকি তিনটা

একই ধাপ, শুধু এগুলো বদলাবে:

| প্রজেক্ট | Server | রিপো | Domain | ALLOWED_HOSTS | CSRF_TRUSTED_ORIGINS |
| --- | --- | --- | --- | --- | --- |
| school | **server-1** | rahat/school | school.mybiz.com | school.mybiz.com | https://school.mybiz.com |
| travel | **server-2** | rahat/travel | travel.mybiz.com | travel.mybiz.com | https://travel.mybiz.com |
| restaurant | **server-2** | rahat/restaurant | restaurant.mybiz.com | restaurant.mybiz.com | https://restaurant.mybiz.com |

প্রতিটার `DJANGO_SECRET_KEY` আর `DB_PASSWORD` আলাদা হবে।

---

**পরের ধাপ →** [পর্ব ৭: কোথায় কী চলছে, আর অটো-ডিপ্লয়](/docs/docker/practical/how-it-runs)
