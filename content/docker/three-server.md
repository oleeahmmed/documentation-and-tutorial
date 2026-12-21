---
title: ৩ সার্ভারে প্র্যাক্টিক্যাল ডিপ্লয়
description: এক অফিস সার্ভারে Dokploy, দুই কাজের সার্ভারে চার ক্লায়েন্টের Django প্রজেক্ট — সার্ভার যোগ, ডিপ্লয়, টিমের অ্যাক্সেস, ব্যাকআপ আর নতুন ক্লায়েন্ট যোগের চেকলিস্টসহ সব এক পাতায়।
icon: Network
---

একটা বাস্তব ব্যবসার গল্প ধরে এগোবো। শেষে আপনার হাতে থাকবে:

- **একটা প্যানেল** থেকে সব সার্ভার আর সব ক্লায়েন্টের প্রজেক্ট চালানোর ব্যবস্থা
- প্রতিটা ক্লায়েন্টের **আলাদা ডাটাবেস**, আলাদা ডোমেইন, আলাদা অ্যাক্সেস
- `git push` করলেই **নিজে থেকে ডিপ্লয়**
- প্রতিদিনের **ব্যাকআপ** আর ফেল হলে **নোটিফিকেশন**
- নতুন ক্লায়েন্ট বা নতুন সার্ভার যোগ করার **তৈরি চেকলিস্ট**

> **আগে যা করা থাকতে হবে:** [Dokploy Basic](/docker)-এর পুরো "ভাগ ২: প্রাথমিক সেটআপ" — প্যানেলের ডোমেইন, 2FA, ইমেইল নোটিফিকেশন, GitHub App আর S3 — এই গাইডে আবার বিস্তারিত বলা হয়নি, শুধু কোথায় লাগবে তা দেখানো হয়েছে।
>
> **শেখার পরামর্শ:** খরচ কমাতে প্রথমে শুধু VPS-1 আর VPS-2 দিয়ে একটা প্রজেক্ট শেষ পর্যন্ত চালান। কাজ করলে বাকিগুলো একই ধাপের পুনরাবৃত্তি।

---

## গল্প আর মানচিত্র

রাহাত ছোট ব্যবসাগুলোকে ওয়েব অ্যাপ বানিয়ে দেন। ডোমেইন `mybiz.com`, আর চারজন ক্লায়েন্ট।

### সার্ভার

| VPS | নাম | IP (উদাহরণ) | RAM | কাজ |
| --- | --- | --- | --- | --- |
| VPS-1 | **অফিস** | 203.0.113.10 | 2 GB | শুধু Dokploy প্যানেল |
| VPS-2 | **Server-1** | 203.0.113.20 | 4 GB | `shop` আর `school` |
| VPS-3 | **Server-2** | 203.0.113.30 | 4 GB | `travel` আর `restaurant` |

### প্রজেক্ট

| প্রজেক্ট | রিপো (প্রাইভেট) | সার্ভার | ডোমেইন |
| --- | --- | --- | --- |
| shop | `rahat/shop` | Server-1 | `shop.mybiz.com` |
| school | `rahat/school` | Server-1 | `school.mybiz.com` |
| travel | `rahat/travel` | Server-2 | `travel.mybiz.com` |
| restaurant | `rahat/restaurant` | Server-2 | `restaurant.mybiz.com` |

প্রতিটা প্রজেক্ট Django, আর প্রতিটার নিজের Postgres আর Redis।

### কে কাকে নির্দেশ দেয়

```text
                GitHub (প্রাইভেট রিপো)
                        │  GitHub App অনুমতি দেয়
                        ▼
              ┌───────────────────────┐
              │  VPS-1: অফিস           │  panel.mybiz.com
              │  Dokploy প্যানেল       │  (শুধু নির্দেশ দেয়)
              └───────────┬───────────┘
                   SSH চাবি দিয়ে নির্দেশ
          ┌───────────────┴───────────────┐
          ▼                               ▼
┌───────────────────┐           ┌───────────────────┐
│ VPS-2: Server-1   │           │ VPS-3: Server-2   │
│ shop   (web+db)   │           │ travel     (web+db)│
│ school (web+db)   │           │ restaurant (web+db)│
└───────────────────┘           └───────────────────┘
```

### কাস্টমার যখন সাইট খোলে

```text
shop.mybiz.com → DNS → VPS-2 → Traefik (HTTPS) → shop-এর web → shop-এর db
```

**অফিস শুধু নির্দেশ দেয়, রান্না হয় রান্নাঘরে।** কাস্টমারের রিকোয়েস্ট অফিসের ভেতর দিয়ে যায় না, তাই অফিস ছোট সার্ভার হলেও চলে।

### পুরো কাজ এক নজরে

| পর্ব | কী করবেন | কোথায় |
| --- | --- | --- |
| ১ | প্রতিটা প্রজেক্টে Docker ফাইল আর পুশ | নিজের কম্পিউটার + AI এডিটর |
| ২ | DNS আর ফায়ারওয়াল | ডোমেইন প্যানেল + ক্লাউড |
| ৩ | তিন সার্ভারের প্রস্তুতি | তিন সার্ভারের টার্মিনাল |
| ৪ | শুধু অফিসে Dokploy আর প্রাথমিক সেটআপ | VPS-1 + প্যানেল |
| ৫ | Server-1 আর Server-2 যুক্ত করা | প্যানেল + দুই সার্ভার |
| ৬ | চার প্রজেক্ট ডিপ্লয় | প্যানেল |
| ৭ | ক্লায়েন্ট আর টিমের অ্যাক্সেস | প্যানেল |
| ৮ | ব্যাকআপ | প্যানেল + দুই সার্ভার |
| ৯ | রোজকার চালানো আর খারাপ দিন | প্যানেল |
| ১০ | নতুন ক্লায়েন্ট বা নতুন সার্ভার যোগ | চেকলিস্ট |
| ১১ | সমস্যা ও সমাধান | — |

> 💡 সার্ভারের সব কমান্ড `sudo` দিয়ে লেখা, `ubuntu` ইউজার দিয়ে লগইন ধরে নিয়ে। নিজের কম্পিউটারের `git`, `pip`, `python`-এ `sudo` দেবেন না।

---

## পর্ব ১: প্রতিটা প্রজেক্টে Docker ফাইল

চারটা প্রজেক্টের প্রতিটা AI এডিটরে খুলে এই প্রম্পট দিন:

```text
For my Django project, create only these 3 files so I can deploy it on Dokploy:
Dockerfile, .dockerignore and docker-compose.yml.

- docker-compose.yml: services "web" (built from the Dockerfile, gunicorn on 0.0.0.0:8000),
  "db" (postgres:16) and "redis" (redis:7)
- No "ports:" and no "container_name:" in docker-compose.yml
- Passwords and settings come from environment variables, not written in files
- The web container runs migrate and collectstatic when it starts

Change settings.py only if needed to read these environment variables. Nothing else.
At the end, list the environment variables I must set in Dokploy.
```

AI-এর দেওয়া **environment variable-এর তালিকা** প্রতিটা প্রজেক্টের জন্য আলাদা করে রেখে দিন।

**এই গাইডে তিনটা নিয়ম কেন জরুরি:**

| নিয়ম | কেন |
| --- | --- |
| সার্ভিসের নাম `web`, `db`, `redis` | Domains-এ `web` দেবেন, আর ব্যাকআপ স্ক্রিপ্ট `db` নাম দেখে ডাটাবেস খোঁজে |
| কোনো `ports:` নেই | একই সার্ভারে shop আর school দুটোই ভেতরে 8000-এ চলে। Traefik ডোমেইন দেখে ঠিক অ্যাপে পাঠায়, তাই পোর্ট খোলার দরকার নেই — খুললে সংঘর্ষ হয় |
| পাসওয়ার্ড environment-এ | প্রতিটা ক্লায়েন্টের পাসওয়ার্ড Dokploy-তে আলাদা থাকে, GitHub-এ কিছু যায় না |

তারপর প্রতিটা প্রজেক্ট তার প্রাইভেট রিপোতে পুশ করুন:

```bash
git add .
git status          # .env তালিকায় থাকলে থামুন!
git commit -m "Docker files"
git push origin main
```

✅ **যাচাই:** GitHub-এ চারটা রিপোতেই `Dockerfile`, `.dockerignore`, `docker-compose.yml` আছে, কিন্তু `.env` নেই।

---

## পর্ব ২: DNS আর ফায়ারওয়াল

### DNS: ঠিকানা যাবে যেখানে অ্যাপ চলে

**এই গাইডের সবচেয়ে জরুরি নিয়ম: প্রজেক্টের ডোমেইন সেই সার্ভারের IP-তে যাবে যেখানে প্রজেক্টটা চলে — অফিসের IP-তে নয়।**

| ডোমেইন | A রেকর্ড |
| --- | --- |
| `panel.mybiz.com` | 203.0.113.10 (অফিস) |
| `shop.mybiz.com` | 203.0.113.20 (Server-1) |
| `school.mybiz.com` | 203.0.113.20 (Server-1) |
| `travel.mybiz.com` | 203.0.113.30 (Server-2) |
| `restaurant.mybiz.com` | 203.0.113.30 (Server-2) |

ভাবুন এভাবে: খাবারের অর্ডার যায় রান্নাঘরে, অফিসে নয়।

> 🪤 Cloudflare হলে শুরুতে ধূসর মেঘ (DNS only) রাখুন, নইলে HTTPS সার্টিফিকেট আসবে না।

### ফায়ারওয়াল (AWS Security Group বা ক্লাউড ফায়ারওয়াল)

| VPS | 22 (SSH) | 80, 443 | 3000 |
| --- | --- | --- | --- |
| VPS-1 অফিস | আপনার IP | সবার জন্য | আপনার IP, পরে বন্ধ |
| VPS-2 Server-1 | আপনার IP **+ অফিসের IP (203.0.113.10)** | সবার জন্য | বন্ধ |
| VPS-3 Server-2 | আপনার IP **+ অফিসের IP (203.0.113.10)** | সবার জন্য | বন্ধ |

> 🪤 Server-1 আর Server-2-এ অফিসের IP থেকে SSH খোলা না থাকলে Dokploy ঢুকতে পারবে না — পর্ব ৫-এ "Setup Server" ব্যর্থ হবে।

✅ **যাচাই:** `ping shop.mybiz.com` চালালে `203.0.113.20` আর `ping travel.mybiz.com` চালালে `203.0.113.30` দেখায়।

---

## পর্ব ৩: তিন সার্ভারের প্রস্তুতি

**তিনটাতেই** (Ubuntu 24.04, প্রতিটায় নিজের IP দিয়ে):

```bash
ssh -i key.pem ubuntu@203.0.113.10
sudo apt update && sudo apt upgrade -y
sudo timedatectl set-timezone Asia/Dhaka
```

**শুধু VPS-2 আর VPS-3-এ swap** — Docker image build হয় এই সার্ভারগুলোতেই, তাই হঠাৎ RAM লাগে:

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

✅ **যাচাই:** VPS-2 আর VPS-3-এ `free -h` চালালে `Swap: 2.0Gi` দেখায়।

---

## পর্ব ৪: শুধু অফিসে (VPS-1) Dokploy

```bash
ssh -i key.pem ubuntu@203.0.113.10
curl -sSL https://dokploy.com/install.sh | sudo sh
sudo docker ps | grep dokploy      # ইনস্টল যাচাই
```

> 🪤 এই কমান্ড **শুধু VPS-1-এ**। VPS-2 আর VPS-3-এ Dokploy নিজেই দরকারি জিনিস বসাবে (পর্ব ৫)। ওখানে ইনস্টল করলে আলাদা আলাদা প্যানেল হয়ে যাবে — যা আমরা চাই না।

এবার [Dokploy Basic-এর "ভাগ ২"](/docker) অনুযায়ী প্রাথমিক সেটআপ শেষ করুন। ৩ সার্ভারের জন্য বিশেষ করে এগুলো:

| কাজ | কেন এখানে বেশি জরুরি |
| --- | --- |
| প্যানেলের ডোমেইন `panel.mybiz.com` + HTTPS, পোর্ট 3000 বন্ধ | সব সার্ভার এই এক প্যানেল থেকে চলবে |
| 2FA | প্যানেল ফাঁস হলে চার ক্লায়েন্টের সব ডেটা ঝুঁকিতে |
| ইমেইল নোটিফিকেশন | কোন সার্ভারে কোন ডিপ্লয় ফেল করল তা সাথে সাথে জানতে, আর টিমকে ইনভাইট পাঠাতে |
| GitHub App — চারটা রিপোরই অনুমতি | প্রাইভেট রিপো থেকে কোড আনতে |
| S3 Destination | পর্ব ৮-এর ব্যাকআপের জন্য |

✅ **যাচাই:** `https://panel.mybiz.com` খোলে, লগইনে 2FA কোড চায়, আর Notifications-এর Test মেসেজ আসে।

---

## পর্ব ৫: Server-1 আর Server-2 যুক্ত করা

অফিসকে দুই রান্নাঘরের চাবি দেওয়ার কাজ। একবার করলেই হয়।

### ধাপ ক: অফিসে চাবি বানানো

**Settings → SSH Keys → Create** → নাম `office-key` → **Generate** → public key কপি করুন (`ssh-ed25519 AAAA...` দিয়ে শুরু)।

### ধাপ খ: দুই সার্ভারে চাবি বসানো

Dokploy রিমোট সার্ভারে `root` হিসেবে ঢোকে, তাই চাবি বসবে root-এর ফাইলে:

```bash
ssh -i key.pem ubuntu@203.0.113.20
sudo mkdir -p /root/.ssh
echo "ssh-ed25519 AAAA...xyz" | sudo tee -a /root/.ssh/authorized_keys
sudo chmod 700 /root/.ssh
sudo chmod 600 /root/.ssh/authorized_keys
exit
```

VPS-3-এও (`203.0.113.30`) হুবহু একই কাজ।

### ধাপ গ: প্যানেলে সার্ভার যোগ

**Settings → Remote Servers → Add Server:**

| ঘর | Server-1 | Server-2 |
| --- | --- | --- |
| Name | `server-1` | `server-2` |
| IP | 203.0.113.20 | 203.0.113.30 |
| Port | 22 | 22 |
| User | `root` | `root` |
| SSH Key | `office-key` | `office-key` |

### ধাপ ঘ: Setup

প্রতিটা সার্ভারের তিন-ডট মেনু → **Setup Server**। Dokploy নিজেই সেখানে Docker, Traefik আর দরকারি টুল বসাবে। কয়েক মিনিট লাগে।

✅ **যাচাই:** দুই সার্ভারেরই ভ্যালিডেশনে সব সবুজ টিক।

> 🪤 Setup ব্যর্থ হলে দেখুন: (১) ফায়ারওয়ালে অফিসের IP থেকে পোর্ট 22 খোলা কিনা, (২) `sudo cat /root/.ssh/authorized_keys`-এ key আছে কিনা।

---

## পর্ব ৬: চার প্রজেক্ট ডিপ্লয়

### প্রথম প্রজেক্ট: `shop` → Server-1

1. **Projects → Create Project** → নাম `shop`।
2. **Create Service → Compose** → **Compose Type: Docker Compose** ("Stack" নয়)।
3. **Server: `server-1`** ← সবচেয়ে গুরুত্বপূর্ণ ক্লিক। না বাছলে প্রজেক্ট অফিস সার্ভারে চলে যাবে।
4. **Provider:** GitHub → `rahat/shop` → Branch `main` → Compose Path `./docker-compose.yml` → **Save**।
5. **Environment:** AI-এর তালিকার নামগুলো দিয়ে মান বসান, যেমন:

   ```text
   DJANGO_SECRET_KEY=লম্বা-র‍্যান্ডম-লেখা
   ALLOWED_HOSTS=shop.mybiz.com
   CSRF_TRUSTED_ORIGINS=https://shop.mybiz.com
   DB_NAME=shop
   DB_USER=shop
   DB_PASSWORD=শক্ত-পাসওয়ার্ড
   ```

   SECRET_KEY বানাতে নিজের কম্পিউটারে: `python -c "import secrets; print(secrets.token_urlsafe(50))"`

6. **Domains:** Host `shop.mybiz.com` → Service `web` → Port `8000` → HTTPS চালু → Let's Encrypt।
7. **General → Deploy** → **Deployments** ট্যাবে অগ্রগতি দেখুন।
8. **Autodeploy** চালু করুন, যাতে পরে `git push` করলেই নিজে ডিপ্লয় হয়।

**অ্যাডমিন ইউজার:** প্যানেলের **Docker** মেনু থেকে shop-এর `web` container-এর Terminal খুলে `python manage.py createsuperuser`। অথবা VPS-2-তে:

```bash
ssh -i key.pem ubuntu@203.0.113.20
sudo docker ps --format '{{.Names}}' | grep shop | grep web
sudo docker exec -it CONTAINER_NAME python manage.py createsuperuser
```

✅ **যাচাই:** `https://shop.mybiz.com` খোলে, তালার চিহ্ন আছে, আর `/admin`-এ লগইন হয়।

### বাকি তিনটা

একই আটটা ধাপ, শুধু এই ঘরগুলো বদলাবে:

| প্রজেক্ট | Server | রিপো | Domain / ALLOWED_HOSTS | CSRF_TRUSTED_ORIGINS |
| --- | --- | --- | --- | --- |
| school | **server-1** | `rahat/school` | `school.mybiz.com` | `https://school.mybiz.com` |
| travel | **server-2** | `rahat/travel` | `travel.mybiz.com` | `https://travel.mybiz.com` |
| restaurant | **server-2** | `rahat/restaurant` | `restaurant.mybiz.com` | `https://restaurant.mybiz.com` |

প্রতিটা প্রজেক্টের `DJANGO_SECRET_KEY` আর `DB_PASSWORD` **আলাদা** রাখবেন — এক ক্লায়েন্টের পাসওয়ার্ড ফাঁস হলেও অন্যরা নিরাপদ থাকবে।

> 🪤 প্রথম ডিপ্লয়ের পর `DB_PASSWORD` বদলাবেন না। Postgres পাসওয়ার্ড সেট করে শুধু প্রথমবার।
>
> 🪤 একই সার্ভারে দুটো প্রজেক্ট একসাথে ডিপ্লয় করলে দ্বিতীয়টা "queued" থাকে — প্রতি সার্ভারে একবারে একটা build হয়। এটা এরর নয়।

### প্রতিটা সার্ভারে আসলে কী চলছে

প্রতিটা সার্ভারে `sudo docker ps --format '{{.Names}}'` চালালে:

| সার্ভার | যা দেখবেন |
| --- | --- |
| VPS-1 অফিস | শুধু `dokploy`, `dokploy-postgres`, `dokploy-redis`, `dokploy-traefik` |
| VPS-2 Server-1 | `dokploy-traefik` + shop-এর web/db/redis + school-এর web/db/redis |
| VPS-3 Server-2 | `dokploy-traefik` + travel আর restaurant-এর container |

Dokploy নামের মাঝে একটা র‍্যান্ডম অংশ যোগ করে (যেমন `shop-x7k2ab-web-1`), তাই কমান্ডে নাম লাগলে আগে `sudo docker ps` দেখে নিন।

---

## পর্ব ৭: ক্লায়েন্ট আর টিমের অ্যাক্সেস

এক প্যানেলে চার ক্লায়েন্ট থাকলে সবচেয়ে বড় ঝুঁকি: একজনের লোক অন্যজনের প্রজেক্টে হাত দেওয়া। নিয়ম একটাই — **যার যতটুকু দরকার, ঠিক ততটুকু।**

ইনভাইট কীভাবে পাঠাবেন তা বিস্তারিত আছে [Dokploy Basic-এর ধাপ ১১-এ](/docker)। এই গাইডের জন্য সাজানোটা এরকম:

| কে | রোল | কোন প্রজেক্ট | Create / Delete Projects |
| --- | --- | --- | --- |
| রাহাত (আপনি) | Owner | সব | — |
| সিনিয়র পার্টনার | Admin | সব | হ্যাঁ |
| আপনার কর্মচারী ডেভেলপার | Member | যে প্রজেক্টে কাজ করে | Create হ্যাঁ, Delete না |
| shop ক্লায়েন্টের নিজস্ব ডেভেলপার | Member | শুধু `shop` | দুটোই না |
| school ক্লায়েন্টের ডেভেলপার | Member | শুধু `school` | দুটোই না |

> 💡 ক্লায়েন্টের ডেভেলপারকে Docker, Traefik, SSH Keys বা Remote Servers-এর অনুমতি দেবেন না। এগুলো দিয়ে পুরো সার্ভারে হাত দেওয়া যায়।
>
> 🪤 কেউ কাজ ছেড়ে দিলে সাথে সাথে **Settings → Users** থেকে Remove করুন।

---

## পর্ব ৮: ব্যাকআপ

দুই স্তরে ব্যাকআপ রাখবেন — একটা বাদ গেলে অন্যটা বাঁচায়।

| স্তর | কী বাঁচায় | কীভাবে |
| --- | --- | --- |
| **১. Dokploy-র নিজের ব্যাকআপ** | সব প্রজেক্টের সেটিং, Environment, ডোমেইন, সার্ভারের তালিকা | [Basic-এর ধাপ ৯](/docker) — অফিসে একবার চালু করলেই হয় |
| **২. ক্লায়েন্টের ডাটাবেস** | প্রতিটা ক্লায়েন্টের আসল ডেটা | নিচের `pg_dump` স্ক্রিপ্ট, প্রতিটা কাজের সার্ভারে |

### ক্লায়েন্টের ডাটাবেস: প্রতিদিন S3-এ

নিচের কাজ VPS-2 আর VPS-3 দুটোতেই করুন।

**ক) rclone-এ S3 যুক্ত করা** (AWS-এ এমন একটা IAM ইউজার নিন যার শুধু `mybiz-backups` bucket-এ লেখার অনুমতি আছে):

```bash
ssh -i key.pem ubuntu@203.0.113.20
sudo apt install -y rclone
sudo rclone config
# n → name: s3backup → Storage: s3 → AWS → access key/secret → region
```

**খ) ব্যাকআপ স্ক্রিপ্ট:**

```bash
sudo mkdir -p /opt/backup/files
sudo nano /opt/backup/pg_backup.sh
```

ভেতরে পেস্ট করুন:

```bash
#!/bin/bash
set -e
DIR=/opt/backup/files
DATE=$(date +%F_%H%M)

# এই সার্ভারের প্রতিটা প্রজেক্টের "db" container খুঁজে dump নেওয়া
for c in $(docker ps --format '{{.Names}}' | grep -E -- '-db-1$'); do
  docker exec "$c" sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' \
    | gzip > "$DIR/${c}_${DATE}.sql.gz"
done

# ৭ দিনের পুরনো লোকাল কপি মোছা
find "$DIR" -name '*.sql.gz' -mtime +7 -delete

# S3-এ পাঠানো
rclone copy "$DIR" "s3backup:mybiz-backups/$(hostname)/"
```

```bash
sudo chmod +x /opt/backup/pg_backup.sh
sudo /opt/backup/pg_backup.sh        # একবার হাতে চালিয়ে দেখুন
ls -lh /opt/backup/files              # প্রতিটা প্রজেক্টের .sql.gz আছে কিনা
```

**গ) প্রতিদিন চালানো — দুটো উপায়ের যেকোনো একটা:**

| উপায় | কীভাবে | সুবিধা |
| --- | --- | --- |
| **Dokploy Schedules** (প্রস্তাবিত) | প্যানেলে **Schedules** → নতুন **Server** ধরনের job → সার্ভার `server-1` → Cron `0 2 * * *` → Command `/opt/backup/pg_backup.sh`। Server-2-এর জন্য আরেকটা | প্রতিবারের লগ প্যানেলেই দেখা যায় |
| **সার্ভারের cron** | `sudo crontab -e` চালিয়ে লিখুন: `0 2 * * * /opt/backup/pg_backup.sh >> /var/log/pg_backup.log 2>&1` | Dokploy ছাড়াও চলে |

**ঘ) রিস্টোর পরীক্ষা (মাসে একবার):**

```bash
gunzip -c /opt/backup/files/BACKUP_FILE.sql.gz | sudo docker exec -i DB_CONTAINER psql -U shop -d shop
```

> 🪤 স্ক্রিপ্ট ডাটাবেস container চেনে নামের শেষে `-db-1` দেখে — তাই পর্ব ১-এ সার্ভিসের নাম `db` রাখা জরুরি ছিল।
>
> 🪤 যে ব্যাকআপ কখনো রিস্টোর করে দেখা হয়নি, তার ওপর ভরসা করা যায় না।

✅ **যাচাই:** S3 bucket-এ `mybiz-backups/<server-hostname>/` ফোল্ডারে প্রতিটা প্রজেক্টের আজকের `.sql.gz` ফাইল আছে।

---

## পর্ব ৯: রোজকার চালানো আর খারাপ দিন

### রোজ যা দেখবেন

| কী | কোথায় |
| --- | --- |
| কোনো ডিপ্লয় বা ব্যাকআপ ফেল করেছে কিনা | ইমেইল বা Telegram নোটিফিকেশন |
| কোন প্রজেক্ট কত RAM নিচ্ছে | প্রজেক্ট → সার্ভিস → **Monitoring** ট্যাব |
| কোনো সাইটে অস্বাভাবিক এরর বা ট্রাফিক | **Requests** মেনু |
| ডিস্ক কতটা ভরেছে | কাজের সার্ভারে `df -h` আর `sudo docker system df` |

> 💡 রিমোট সার্ভারের পুরো সার্ভার-লেভেলের মনিটরিং সব ভার্সনে নাও থাকতে পারে। প্রজেক্টের Monitoring ট্যাব আর সার্ভারে `sudo docker stats` দিয়ে কাজ চালান।

### কোড আপডেট

```text
ক্লায়েন্টের অনুরোধ → dev ব্রাঞ্চে AI দিয়ে কাজ → টেস্ট → main-এ merge → push
      ↓
Autodeploy চালু থাকায় Dokploy নিজে সঠিক সার্ভারে নতুন ভার্সন চালায়
```

### খারাপ দিনে কী হয়

| ঘটনা | ফলাফল | কী করবেন |
| --- | --- | --- |
| অফিস (VPS-1) বন্ধ | সাইটগুলো সাধারণত চলতে থাকে, শুধু নতুন ডিপ্লয় হয় না | অফিস চালু করুন; দরকারে Dokploy-র নিজের ব্যাকআপ থেকে ফেরান |
| Server-1 বন্ধ | shop আর school বন্ধ; travel আর restaurant স্বাভাবিক | সার্ভার রিস্টার্ট; না হলে নিচের সারি |
| একটা সার্ভার পুরো হারিয়ে গেল | ওই সার্ভারের প্রজেক্ট বন্ধ | নতুন VPS → পর্ব ৩ আর ৫ → প্রজেক্টগুলো নতুন সার্ভারে আবার ডিপ্লয় → ব্যাকআপ থেকে ডাটাবেস → DNS নতুন IP-তে |
| এক প্রজেক্টের বাগ সব RAM খেয়ে ফেলল | একই সার্ভারের অন্য প্রজেক্টও ধীর | Monitoring দেখে প্রজেক্টটা চিহ্নিত করুন, Logs দেখে AI দিয়ে ঠিক করান |

---

## পর্ব ১০: নতুন ক্লায়েন্ট বা নতুন সার্ভার যোগ

ব্যবসা বড় হলে এই দুটো কাজই বারবার করবেন। চেকলিস্ট রেখে দিন।

### নতুন ক্লায়েন্ট যোগের চেকলিস্ট

- [ ] কোন সার্ভারে যাবে ঠিক করুন — যেটায় RAM বেশি খালি (Monitoring দেখে)
- [ ] প্রজেক্টে AI দিয়ে Docker ফাইল (পর্ব ১), প্রাইভেট রিপোতে পুশ
- [ ] GitHub App-এ নতুন রিপোর অনুমতি দিন
- [ ] DNS-এ ক্লায়েন্টের ডোমেইন → **সেই সার্ভারের** IP
- [ ] Dokploy-তে প্রজেক্ট → Compose → **সঠিক Server** → Environment (নতুন পাসওয়ার্ড) → Domain → Deploy → Autodeploy
- [ ] অ্যাডমিন ইউজার বানান, সাইট খুলে দেখুন
- [ ] দরকার হলে ক্লায়েন্টের ডেভেলপারকে শুধু এই প্রজেক্টের Member হিসেবে ইনভাইট
- [ ] পরের দিন দেখুন ব্যাকআপে নতুন প্রজেক্টের `.sql.gz` এসেছে কিনা

### নতুন সার্ভার যোগের চেকলিস্ট

- [ ] নতুন VPS (Ubuntu 24.04) — **Dokploy ইনস্টল করবেন না**
- [ ] ফায়ারওয়াল: 22 আপনার IP + অফিসের IP থেকে, 80/443 সবার জন্য
- [ ] আপডেট, timezone, swap (পর্ব ৩)
- [ ] অফিসের `office-key` root-এর `authorized_keys`-এ (পর্ব ৫)
- [ ] Remote Servers → Add Server → Setup → সব সবুজ
- [ ] rclone আর ব্যাকআপ স্ক্রিপ্ট, আর Schedules-এ নতুন সার্ভারের job (পর্ব ৮)

**মনে রাখুন: প্যানেল একটাই থাকবে, সার্ভার যত খুশি বাড়বে।**

---

## পর্ব ১১: সমস্যা ও সমাধান

**দেখার ক্রম:** নোটিফিকেশন → Deployments ট্যাব → Logs (web) → Monitoring।

এরর বুঝতে না পারলে AI এডিটরকে দিন:

```text
My Django app on Dokploy shows: <যা দেখছেন>
Logs:
<লগ পেস্ট করুন>
Find the cause and fix it.
```

| যা দেখছেন | সম্ভাব্য কারণ |
| --- | --- |
| `404 page not found` | Domains-এ ভুল সার্ভিস বা পোর্ট, অথবা DNS ভুল সার্ভারে যাচ্ছে |
| সাইটে "Not secure" | DNS এখনো আসেনি, বা অন্য সার্ভারের IP-তে যাচ্ছে, বা Cloudflare-এর কমলা মেঘ চালু |
| `Bad Gateway` | অ্যাপ ক্র্যাশ করছে (Logs দেখুন) |
| `Bad Request (400)` | `ALLOWED_HOSTS`-এ ডোমেইন নেই |
| অ্যাডমিন লগইনে `CSRF failed` | `CSRF_TRUSTED_ORIGINS`-এ `https://` নেই |
| `password authentication failed` | প্রথম ডিপ্লয়ের পর `DB_PASSWORD` বদলানো হয়েছে |
| Build `Killed` | RAM শেষ — swap আছে কিনা দেখুন |
| প্রজেক্ট অফিস সার্ভারে চলে গেছে | Server ড্রপডাউন বাছা হয়নি — সার্ভিস মুছে সঠিক সার্ভারে আবার বানান |
| রিপো তালিকায় নেই | GitHub App-কে ওই রিপোর অনুমতি দেওয়া হয়নি |
| Remote Server Setup ব্যর্থ | অফিসের IP থেকে 22 বন্ধ, অথবা key ভুল জায়গায় |
| পুশ করলেও ডিপ্লয় হয় না | Autodeploy বন্ধ |
| ব্যাকআপ ফাইল নেই | `sudo /opt/backup/pg_backup.sh` হাতে চালিয়ে এরর দেখুন; rclone কনফিগ ঠিক আছে কিনা |
| Environment বদলালাম, কিছু হলো না | Save-এর পর **Deploy** চাপা হয়নি |
| `permission denied` (টার্মিনালে) | কমান্ডের শুরুতে `sudo` দেওয়া হয়নি |

## শেষ চেকলিস্ট

- [ ] চার প্রজেক্টের compose-এ কোনো `ports:` নেই, `.env` GitHub-এ যায়নি
- [ ] Dokploy শুধু VPS-1-এ; প্যানেল HTTPS-এ, 2FA চালু, পোর্ট 3000 বন্ধ
- [ ] Server-1 আর Server-2-এর ভ্যালিডেশন সব সবুজ, দুটোতেই swap
- [ ] প্রতিটা প্রজেক্ট সঠিক সার্ভারে, আর তার DNS সেই সার্ভারের IP-তে
- [ ] প্রতিটা প্রজেক্টের পাসওয়ার্ড আলাদা, Autodeploy চালু
- [ ] প্রতিটা ক্লায়েন্টের লোক শুধু নিজের প্রজেক্ট দেখে
- [ ] ইমেইল নোটিফিকেশন কাজ করে
- [ ] Dokploy-র নিজের ব্যাকআপ আর দুই সার্ভারের ডাটাবেস ব্যাকআপ চালু, অন্তত একবার রিস্টোর পরীক্ষা করা
