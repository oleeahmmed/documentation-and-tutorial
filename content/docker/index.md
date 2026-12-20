---
title: Dokploy Basic — এক সার্ভারে প্রথম ডিপ্লয়
description: AI এডিটর দিয়ে Docker ফাইল বানিয়ে, GitHub থেকে এক সার্ভারে Dokploy দিয়ে Django ডিপ্লয় — ইনস্টল থেকে ড্যাশবোর্ড চেনা পর্যন্ত সব ধাপ এক পাতায়।
icon: Container
---

এই গাইডের মূল ভাবনা: **Docker ফাইল লেখার কাজ করবে AI এডিটর (Cursor, VS Code Copilot, Claude Code ইত্যাদি)। আপনি শুধু প্রম্পট কপি-পেস্ট করবেন, GitHub-এ পুশ করবেন আর Dokploy-তে কয়েকটা ক্লিক করবেন।**

## পুরো যাত্রা এক নজরে

| ধাপ | কোথায় | কী করবেন |
| --- | --- | --- |
| ১ | নিজের কম্পিউটার | ছোট Django প্রজেক্ট বানানো |
| ২ | AI এডিটর | একটা প্রম্পট দিয়ে Docker ফাইল বানানো |
| ৩ | নিজের কম্পিউটার | GitHub-এ পুশ |
| ৪ | ডোমেইন প্যানেল আর ক্লাউড | DNS, ফায়ারওয়াল |
| ৫ | সার্ভার | প্রস্তুতি আর Dokploy ইনস্টল |
| ৬ | Dokploy | প্যানেলের ডোমেইন আর GitHub সংযোগ |
| ৭ | Dokploy | প্রজেক্ট ডিপ্লয় |
| ৮ | নিজের কম্পিউটার | পরের বার থেকে শুধু পুশ |
| ৯ | Dokploy | ড্যাশবোর্ড আর container চেনা |
| ১০ | Dokploy + AI | কিছু ভাঙলে ঠিক করা |

**উদাহরণে যা ধরে নেওয়া হয়েছে** (নিজের মান বসিয়ে নেবেন):

| জিনিস | মান |
| --- | --- |
| প্রজেক্ট | `myshop` |
| অ্যাপের ডোমেইন | `shop.mybiz.com` |
| প্যানেলের ডোমেইন | `panel.mybiz.com` |
| সার্ভারের IP | `203.0.113.10` |
| সার্ভারের ইউজার | `ubuntu` (AWS-এর ডিফল্ট) |

> 💡 **`sudo` কোথায়:** সার্ভারের সব কমান্ডে `sudo` আছে। নিজের কম্পিউটারের `pip`, `git`, `python` কমান্ডে `sudo` দেবেন না।

---

## ধাপ ১: ছোট Django প্রজেক্ট

নিজের কম্পিউটারের টার্মিনালে:

```bash
mkdir myshop
cd myshop
python -m venv venv
```

venv চালু করুন:

```bash
# Mac / Linux
source venv/bin/activate
# Windows
venv\Scripts\activate
```

Django ইনস্টল করে প্রজেক্ট বানান:

```bash
pip install django
django-admin startproject config .
python manage.py startapp products
python manage.py runserver
```

`http://127.0.0.1:8000`-এ রকেটের ছবি দেখালে ঠিক আছে। `Ctrl+C` চেপে বন্ধ করে `myshop` ফোল্ডারটা AI এডিটরে খুলুন।

---

## ধাপ ২: AI দিয়ে Docker ফাইল বানানো

এডিটরের AI চ্যাট বা Agent মোডে এটা পেস্ট করুন:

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

AI শেষে যে **environment variable-এর তালিকা** দেবে, সেটা কপি করে রাখুন। ধাপ ৭-এ লাগবে।

> 🪤 `.env` ফাইল থাকলে সেটা যেন `.gitignore`-এ থাকে। না থাকলে AI-কে বলুন: `Add .env to .gitignore`।

---

## ধাপ ৩: GitHub-এ পুশ

1. GitHub-এ **New repository** → নাম `myshop` → **Private** → README যোগ **করবেন না** → Create।
2. নিজের কম্পিউটারের টার্মিনালে:

```bash
git init
git add .
git status
```

তালিকায় `.env` বা `venv` দেখালে থামুন আর `.gitignore` ঠিক করুন। না দেখালে:

```bash
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/myshop.git
git push -u origin main
```

---

## ধাপ ৪: DNS আর ফায়ারওয়াল

**VPS:** Ubuntu 24.04, অন্তত 2 GB RAM (Chatwoot-ও চালাতে চাইলে 4 GB)। পোর্ট 80, 443 আর 3000 খালি থাকতে হবে।

**DNS** (ডোমেইন প্যানেলে A রেকর্ড):

| ডোমেইন | IP |
| --- | --- |
| `panel.mybiz.com` | 203.0.113.10 |
| `shop.mybiz.com` | 203.0.113.10 |

**ফায়ারওয়াল** (AWS-এ Security Group):

| পোর্ট | কার জন্য |
| --- | --- |
| 22 | শুধু আপনার IP |
| 80, 443 | সবার জন্য |
| 3000 | শুধু আপনার IP, পরে বন্ধ |

> 🪤 Cloudflare হলে শুরুতে ধূসর মেঘ (DNS only) রাখুন, নইলে HTTPS সার্টিফিকেট আসবে না।

---

## ধাপ ৫: সার্ভার প্রস্তুত আর Dokploy ইনস্টল

```bash
ssh -i key.pem ubuntu@203.0.113.10

sudo apt update && sudo apt upgrade -y
sudo timedatectl set-timezone Asia/Dhaka

# Swap (build-এর সময় RAM শেষ হয়ে যাওয়া ঠেকাতে)
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# Dokploy ইনস্টল
curl -sSL https://dokploy.com/install.sh | sudo sh
```

> 🪤 `sudo` বসবে `|`-এর **পরে**: `| sudo sh`। `sudo curl ... | sh` লিখলে ইনস্টল ব্যর্থ হয়।

৫–১০ মিনিট পর "Congratulations, Dokploy is installed!" দেখাবে। যাচাই:

```bash
sudo docker ps | grep dokploy
```

---

## ধাপ ৬: প্যানেলের ডোমেইন আর GitHub সংযোগ

### প্যানেল

1. `http://203.0.113.10:3000` খুলে **অ্যাডমিন অ্যাকাউন্ট** বানান।
2. **Settings → Web Server** → ডোমেইন `panel.mybiz.com` → HTTPS চালু → Let's Encrypt → Save।
3. `https://panel.mybiz.com` খুলে লগইন করে দেখুন।
4. কাজ করলে **Disable Port 3000** চাপুন, ফায়ারওয়াল থেকেও 3000 মুছে দিন।

আটকে গেলে পোর্ট আবার খোলার কমান্ড:

```bash
sudo docker service update --publish-add published=3000,target=3000,mode=host dokploy
```

### GitHub (ডোমেইন সেট করার পরে)

1. **Settings → Git Providers → GitHub** → **Create Github App** → অনন্য নাম দিন → আবার **Create Github App**।
2. GitHub-এ অ্যাপটা **Install** → **Only select repositories** → `myshop` টিক দিন।

নতুন রিপো পরে যোগ করতে: GitHub → **Settings → Applications → Installed GitHub Apps → Configure**।

---

## ধাপ ৭: Dokploy-তে ডিপ্লয়

1. **Projects → Create Project** → নাম `myshop`।
2. **Create Service → Compose**।
3. **Compose Type: Docker Compose** ("Stack" নয়)।
4. **Provider:** GitHub → `myshop` → Branch `main` → Compose Path `./docker-compose.yml` → **Save**।
5. **Environment** ট্যাবে AI-এর দেওয়া তালিকার নামগুলো দিয়ে মান বসান, তারপর Save। সাধারণত এরকম হয়:

   ```text
   DJANGO_SECRET_KEY=লম্বা-র‍্যান্ডম-লেখা
   ALLOWED_HOSTS=shop.mybiz.com
   CSRF_TRUSTED_ORIGINS=https://shop.mybiz.com
   DB_NAME=myshop
   DB_USER=myshop
   DB_PASSWORD=শক্ত-পাসওয়ার্ড
   ```

   SECRET_KEY বানাতে নিজের কম্পিউটারে চালান:

   ```bash
   python -c "import secrets; print(secrets.token_urlsafe(50))"
   ```

6. **Domains** ট্যাব → Host `shop.mybiz.com` → Service `web` → Port `8000` → HTTPS চালু → Let's Encrypt।
7. **General → Deploy**।
8. **Deployments** ট্যাবে অগ্রগতি দেখুন (প্রথমবার ২–৫ মিনিট)।
9. `https://shop.mybiz.com` খুলুন। 🎉

**অ্যাডমিন ইউজার বানানো** (সার্ভারে):

```bash
sudo docker ps --format '{{.Names}}' | grep web
sudo docker exec -it CONTAINER_NAME python manage.py createsuperuser
```

`CONTAINER_NAME`-এর জায়গায় প্রথম কমান্ডে পাওয়া নামটা বসান।

> 🪤 প্রথম ডিপ্লয়ের পর `DB_PASSWORD` বদলাবেন না। Postgres পাসওয়ার্ড সেট করে শুধু প্রথমবার।

---

## ধাপ ৮: পরের বার থেকে শুধু পুশ

সার্ভিসের সেটিংসে **Autodeploy** চালু করুন। এরপর:

```text
AI দিয়ে কোড বদলান → git add . → git commit -m "..." → git push
      ↓
Dokploy নিজে নতুন ভার্সন ডিপ্লয় করে
```

> 💡 ক্লায়েন্টের প্রজেক্টে `dev` ব্রাঞ্চে কাজ করে টেস্ট করুন, তারপর `main`-এ merge করুন।

---

## ধাপ ৯: ড্যাশবোর্ড আর container চেনা

**গঠন:**

```text
Project (myshop)
 └── Service (Compose)
      └── Containers (web, db, redis)
```

**বাম পাশের মেনু:**

| মেনু | কাজ |
| --- | --- |
| **Projects** | সব প্রজেক্ট — ৯০% কাজ এখানেই |
| **Monitoring** | সার্ভারের CPU, RAM, ডিস্ক |
| **Docker** | সার্ভারের সব container, লগ আর টার্মিনাল |
| **Settings → Web Server** | প্যানেলের ডোমেইন, Docker cleanup, Dokploy আপডেট |
| **Settings → Git Providers** | GitHub সংযোগ |
| **Settings → Notifications** | ডিপ্লয় ফেল করলে Telegram বা ইমেইলে খবর |
| **Settings → Users** | টিমের সদস্য আর রোল |

**একটা সার্ভিসের ট্যাব:**

| ট্যাব | কাজ |
| --- | --- |
| **General** | Deploy, Reload, Stop, Start |
| **Environment** | পাসওয়ার্ড আর সেটিং — বদলানোর পর আবার **Deploy** |
| **Domains** | ডোমেইন, পোর্ট, HTTPS |
| **Deployments** | build-এর ইতিহাস আর লগ |
| **Logs** | container বেছে লাইভ লগ |
| **Monitoring** | এই সার্ভিসের RAM আর CPU |

**টার্মিনাল থেকে container দেখা:**

```bash
sudo docker ps                                  # সব চলমান container
sudo docker logs -f --tail 100 CONTAINER_NAME   # লাইভ লগ (বের হতে Ctrl+C)
sudo docker restart CONTAINER_NAME              # রিস্টার্ট
sudo docker stats                               # কে কত RAM নিচ্ছে
```

> ⚠️ `sudo docker volume rm` বা `docker compose down -v` চালালে ডেটা চিরতরে মুছে যায়।

---

## ধাপ ১০: কিছু ভাঙলে

**কোথায় দেখবেন:** **Deployments** ট্যাব (build ফেল করলে), তারপর **Logs → web** (অ্যাপ ক্র্যাশ করলে)।

লালরঙা এরর কপি করে AI এডিটরে দিন:

```text
My Django app on Dokploy shows: <যা দেখছেন>
Logs:
<লগ পেস্ট করুন>
Find the cause and fix it.
```

AI-এর ঠিক করা কোড পুশ করুন। Environment বদলাতে বললে Dokploy-তে বদলে **Deploy** চাপুন।

| যা দেখছেন | সাধারণত কারণ |
| --- | --- |
| `404 page not found` | Domains-এ Service `web` বা Port `8000` ভুল, অথবা DNS এখনো আসেনি |
| `Bad Gateway` | অ্যাপ ক্র্যাশ করছে (Logs দেখুন) |
| `Bad Request (400)` | `ALLOWED_HOSTS`-এ ডোমেইন নেই |
| অ্যাডমিন লগইনে `CSRF failed` | `CSRF_TRUSTED_ORIGINS`-এ `https://` নেই |
| Build `Killed` | RAM শেষ — swap আছে কিনা দেখুন |
| Environment বদলালাম, কিছু হলো না | Save-এর পর **Deploy** চাপা হয়নি |
| `permission denied` (টার্মিনালে) | কমান্ডের শুরুতে `sudo` দেওয়া হয়নি |

---

## বোনাস: Chatwoot (কোড ছাড়া)

1. DNS-এ `chat.mybiz.com` → `203.0.113.10`।
2. প্রজেক্ট → **Create Service → Template** → `chatwoot` → **Create**।
3. **Domains:** `chat.mybiz.com`, Service rails (যেমন `chatwoot-rails`), Port `3000`, HTTPS চালু।
4. **Environment:** `FRONTEND_URL` থাকলে `https://chat.mybiz.com` করুন।
5. **Deploy** → ৫ মিনিট অপেক্ষা → `https://chat.mybiz.com` খুলে অ্যাডমিন অ্যাকাউন্ট বানান।

---

## মনে রাখার সূত্র

**AI ফাইল বানায় → আপনি পুশ করেন → Dokploy-তে প্রথমবার Environment, Domain, Deploy → এরপর শুধু পুশ। সমস্যা হলে Logs।**

একাধিক সার্ভার আর ব্যাকআপ দরকার হলে পরের টিউটোরিয়াল: [৩ সার্ভারে প্র্যাক্টিক্যাল ডিপ্লয়](/docker/three-server)।
