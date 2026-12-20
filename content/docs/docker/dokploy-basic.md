---
title: Dokploy Basic
description: AI এডিটর দিয়ে Docker ফাইল বানিয়ে, কপি-পেস্ট আর কয়েকটি ক্লিকে Dokploy-তে Django ডিপ্লয় করার সহজ গাইড।
icon: Sparkles
---

এই গাইডে মূল ভাবনা হলো: **কোড আর Docker ফাইল লেখার কাজ করবে AI এডিটর (Cursor, VS Code Copilot, Claude Code ইত্যাদি), আর আপনি শুধু কপি-পেস্ট করবেন, পুশ করবেন আর Dokploy-তে ক্লিক করবেন।**

> আরো বিস্তারিত/ম্যানুয়াল সেটআপ (মাল্টি-VPS, ব্যাকআপ, ট্রাবলশুটিংসহ) দেখতে চাইলে দেখুন: [Dokploy দিয়ে Django ডিপ্লয়](/docs/docker/dokploy)।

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

উদাহরণে ধরে নিচ্ছি: প্রজেক্টের নাম `myshop`, ডোমেইন `shop.mybiz.com`, সার্ভারের IP `203.0.113.10`।

> 💡 **`sudo` কোথায় লাগবে:** সার্ভারের সব কমান্ডে `sudo` দেওয়া আছে। কিন্তু **নিজের কম্পিউটারের** কমান্ডে (`pip`, `git`, `python`) `sudo` দেবেন না। ওখানে `sudo` দিলে ফাইলের মালিকানা আর GitHub লগইন গোলমাল হয়ে যায়।

---

## ① নিজের কম্পিউটারে ছোট Django প্রজেক্ট

টার্মিনাল খুলে (VS Code বা Cursor-এর ভেতরের টার্মিনালেও চলবে):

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

ব্রাউজারে `http://127.0.0.1:8000` খুলে রকেটের ছবি দেখালেই প্রথম ধাপ শেষ। এরপর `Ctrl+C` চেপে বন্ধ করুন।

> 💡 প্রজেক্টের ভেতরের ফোল্ডারের নাম `config` রেখেছি (শেষে `.` সহ)। সব প্রজেক্টে একই নাম থাকলে Dockerfile-এ সবসময় `config.wsgi` লিখলেই চলবে, বদলাতে হবে না।

এখন `myshop` ফোল্ডারটা আপনার AI এডিটরে খুলুন।

---

## ② AI এডিটরকে প্রম্পট দেওয়া

### প্রম্পট ১: সব ফাইল একবারে বানানো

এডিটরের AI চ্যাট বা Agent মোডে পুরোটা কপি করে পেস্ট করুন:

```text
This is a fresh Django project. Project package is "config", app is "products".
Prepare it for production deployment on Dokploy using Docker Compose.

1. Small demo so I can test the database:
   - In products: a Product model (name, price, created_at), register it in admin.
   - A homepage view at "/" that shows "Hello from Docker" and the number of products.
   - Add "products" to INSTALLED_APPS.

2. settings.py — read everything from environment variables:
   - DJANGO_SECRET_KEY, DEBUG (default "0"), ALLOWED_HOSTS and CSRF_TRUSTED_ORIGINS
     (comma-separated, ignore empty values)
   - PostgreSQL: DB_NAME, DB_USER, DB_PASSWORD, DB_HOST (default "localhost"), DB_PORT (default "5432")
   - REDIS_URL (default "redis://localhost:6379/0")
   - SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
   - WhiteNoise for static files (middleware right after SecurityMiddleware),
     STATIC_ROOT = BASE_DIR / "staticfiles", MEDIA_ROOT = BASE_DIR / "media"

3. requirements.txt: Django, gunicorn, psycopg[binary], redis, whitenoise

4. entrypoint.sh: if RUN_MIGRATIONS=1, run "migrate --noinput" and
   "collectstatic --noinput", then exec "$@". Use LF line endings.

5. Dockerfile: python:3.12-slim, install requirements, copy code,
   fix CRLF in entrypoint.sh with sed and chmod +x it,
   ENTRYPOINT entrypoint.sh,
   CMD gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 3

6. docker-compose.yml (FOR DOKPLOY / PRODUCTION):
   - services: db (postgres:16), redis (redis:7), web (build: .)
   - NO "ports:" anywhere. NO "container_name:" anywhere.
   - db: env POSTGRES_DB/USER/PASSWORD from ${DB_NAME}/${DB_USER}/${DB_PASSWORD},
     named volume for data, healthcheck with pg_isready (use $$ to escape variables)
   - web: all env vars from ${...}, DB_HOST=db, REDIS_URL=redis://redis:6379/0,
     RUN_MIGRATIONS=1, depends_on db with condition service_healthy,
     named volume for /app/media, restart unless-stopped, memory limit 512m
   - restart: unless-stopped on all services

7. docker-compose.dev.yml (FOR MY LOCAL COMPUTER ONLY):
   - same services, but web uses "python manage.py runserver 0.0.0.0:8000",
     ports "8000:8000", DEBUG=1, mounts code with ".:/app",
     hard-coded simple dev passwords are OK here

8. .dockerignore and .gitignore: .env, venv/, .venv/, __pycache__/, *.pyc,
   db.sqlite3, staticfiles/, media/, .git (only in .dockerignore)

9. .env.example listing every variable with empty values (no real secrets).

Do not put any real secret in any file. When done, list every file you
created or changed with one line explaining each.
```

> 💡 চাইলে প্রম্পটটা বাংলাতেও লিখতে পারেন, AI বুঝবে। তবে কোডের কাজে ইংরেজি প্রম্পটে ফল সাধারণত বেশি নির্ভুল আসে।

### প্রম্পট ২: AI-কে দিয়ে নিজের কাজ নিজে যাচাই করানো

AI কাজ শেষ করার পর এটা পাঠান:

```text
Check your work against this list and fix anything that fails:
- docker-compose.yml has no "ports:" and no "container_name:"
- gunicorn binds to 0.0.0.0:8000, not 127.0.0.1
- healthcheck uses $$ not $
- .env is in .gitignore
- WhiteNoise middleware is right after SecurityMiddleware
- CSRF_TRUSTED_ORIGINS and ALLOWED_HOSTS ignore empty strings
- entrypoint.sh has LF line endings
Reply with PASS/FAIL for each line.
```

শেষে ফোল্ডারে এই ফাইলগুলো থাকার কথা:

```text
myshop/
├── config/            (settings.py বদলানো)
├── products/          (model, view, admin)
├── manage.py
├── requirements.txt
├── entrypoint.sh
├── Dockerfile
├── docker-compose.yml        ← সার্ভারের জন্য
├── docker-compose.dev.yml    ← নিজের কম্পিউটারের জন্য
├── .dockerignore
├── .gitignore
└── .env.example
```

**দুটো compose ফাইলের পার্থক্য এক লাইনে:** dev ফাইলে `ports: 8000:8000` থাকে যাতে আপনি ব্রাউজারে খুলতে পারেন। প্রোডাকশন ফাইলে কোনো `ports` থাকে না, কারণ সেখানে Dokploy-এর Traefik ডোমেইন দিয়ে ভেতর থেকেই অ্যাপের কাছে পৌঁছে যায়।

---

## ③ নিজের কম্পিউটারে চালিয়ে দেখা

কম্পিউটারে Docker Desktop (Windows বা Mac) অথবা Docker (Linux) ইনস্টল করা থাকতে হবে।

```bash
docker compose -f docker-compose.dev.yml up --build
```

1. `http://localhost:8000` খুলুন। "Hello from Docker" দেখালে কাজ হচ্ছে।
2. নতুন একটা টার্মিনাল খুলে অ্যাডমিন ইউজার বানান:
   ```bash
   docker compose -f docker-compose.dev.yml exec web python manage.py createsuperuser
   ```
3. `http://localhost:8000/admin` খুলে একটা Product যোগ করুন, তারপর হোমপেজে গিয়ে দেখুন সংখ্যা বেড়েছে কিনা। বাড়লে ডাটাবেসও ঠিকমতো কাজ করছে।
4. বন্ধ করতে প্রথম টার্মিনালে `Ctrl+C` চাপুন।

> 💡 Linux ল্যাপটপে `docker` কমান্ডে permission error এলে সামনে `sudo` দিন।

**কোনো এরর এলে** AI-কে এভাবে লিখুন:

```text
I ran "docker compose -f docker-compose.dev.yml up --build" and got this error:
<এখানে এররটা পেস্ট করুন>
Find the cause and fix it.
```

---

## ④ GitHub-এ পুশ (প্রাইভেট রিপো)

1. GitHub-এ **New repository** → নাম দিন `myshop` → **Private** বেছে নিন → README যোগ **করবেন না** → Create।
2. নিজের কম্পিউটারের টার্মিনালে:

```bash
git init
git add .
git status
```

তালিকায় `.env` বা `venv` দেখালে **থামুন**, `.gitignore` ঠিক করে নিন। না দেখালে:

```bash
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/myshop.git
git push -u origin main
```

GitHub-এ রিপোটা খুলে দেখে নিন যে ফাইলগুলো আছে, কিন্তু `.env` নেই।

---

## ⑤ সার্ভারে Dokploy ইনস্টল (জীবনে একবার)

### ৫.১ সার্ভারের আগে তিনটা কাজ

- **VPS:** Ubuntu 24.04, অন্তত 2 GB RAM (Chatwoot-ও চালাতে চাইলে 4 GB)। ইনস্টলের জন্য পোর্ট 80, 443 আর 3000 খালি থাকতে হবে, যেকোনো একটা ব্যবহৃত থাকলে ইনস্টল ব্যর্থ হয়।
- **DNS:** `panel.mybiz.com` আর `shop.mybiz.com`, দুটোরই A রেকর্ড দিন → `203.0.113.10`। Cloudflare হলে ধূসর মেঘ (DNS only) রাখুন।
- **ফায়ারওয়াল** (AWS-এ Security Group): পোর্ট 22 শুধু আপনার IP থেকে, 80 আর 443 সবার জন্য, 3000 শুধু আপনার IP থেকে।

### ৫.২ সার্ভারে কমান্ড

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

> 🪤 এখানে `sudo` বসবে `|`-এর **পরে**: `| sudo sh`।

ইনস্টল শেষে যাচাই করুন:

```bash
sudo docker ps | grep dokploy
```

### ৫.৩ প্যানেল সেটআপ

1. ব্রাউজারে `http://203.0.113.10:3000` খুলে **অ্যাডমিন অ্যাকাউন্ট** বানান।
2. **Settings → Web Server** → ডোমেইন `panel.mybiz.com`, HTTPS চালু, Let's Encrypt → Save।
3. `https://panel.mybiz.com` খুলে লগইন করে দেখুন কাজ করছে কিনা।
4. কাজ করলে **Disable Port 3000** চাপুন, তারপর ফায়ারওয়াল থেকেও 3000 মুছে দিন।

প্যানেলে আটকে গেলে পোর্ট আবার খোলার কমান্ড:

```bash
sudo docker service update --publish-add published=3000,target=3000,mode=host dokploy
```

### ৫.৪ GitHub যুক্ত করা (একবারই)

1. **Settings → Git Providers → GitHub**।
2. Create Github App চাপুন, একটা অনন্য নাম দিন, আবার Create Github App চাপুন। এরপর Dokploy-তে ফেরত আসবেন।
3. GitHub-এ অ্যাপটা **Install** করুন → **Only select repositories** → `myshop` টিক দিন।

নতুন রিপো বানালে পরে GitHub-এর **Settings → Applications → Installed GitHub Apps → Configure**-এ গিয়ে যোগ করে নেবেন।

---

## ⑥ Dokploy-তে ডিপ্লয় (শুধু ক্লিক)

1. **Projects → Create Project** → নাম `myshop`।
2. প্রজেক্টের ভেতরে **Create Service → Compose**।
3. **Compose Type: Docker Compose** বেছে নিন, "Stack" **নয়**।
4. **Provider:** GitHub → Repository `myshop` → Branch `main` → Compose Path `./docker-compose.yml` → **Save**।
5. **Environment** ট্যাবে এগুলো দিয়ে Save করুন:

   ```text
   DJANGO_SECRET_KEY=এখানে-লম্বা-র‍্যান্ডম-লেখা
   DEBUG=0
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

6. **Domains** ট্যাব → Add Domain:
   - Host: `shop.mybiz.com`
   - Service: `web`
   - Port: `8000`
   - HTTPS চালু, Certificate: Let's Encrypt
7. **General → Deploy** চাপুন।
8. **Deployments** ট্যাবে build-এর অগ্রগতি দেখুন (প্রথমবার ২ থেকে ৫ মিনিট লাগে)।
9. `https://shop.mybiz.com` খুলুন। "Hello from Docker" দেখালে ডিপ্লয় সফল 🎉

**অ্যাডমিন ইউজার বানানো** (সার্ভারে):

```bash
sudo docker ps --format '{{.Names}}' | grep web
sudo docker exec -it <ওপরের-কমান্ডে-পাওয়া-নাম> python manage.py createsuperuser
```

এরপর `https://shop.mybiz.com/admin` খুলে লগইন করুন।

> 🪤 প্রথম ডিপ্লয়ের পর `DB_PASSWORD` বদলাবেন না। Postgres পাসওয়ার্ড সেট করে শুধু প্রথমবার, পরে বদলালে অ্যাপ আর ডাটাবেসে ঢুকতে পারবে না।

---

## ⑦ পরের বার থেকে: শুধু পুশ

সার্ভিসের সেটিংসে **Autodeploy** চালু করে দিন। এরপর রোজকার কাজ মাত্র তিন ধাপ:

```text
AI দিয়ে কোড বদলান
   ↓
git add . && git commit -m "নতুন ফিচার" && git push
   ↓
Dokploy নিজে থেকে নতুন ভার্সন ডিপ্লয় করে (migrate-ও নিজেই চালায়)
```

> 💡 ক্লায়েন্টের প্রজেক্টে `dev` ব্রাঞ্চে কাজ করুন, নিজের কম্পিউটারে টেস্ট করুন, তারপর `main`-এ merge করুন। তাহলে ভুল কোড সরাসরি লাইভ সাইটে যাবে না।

---

## ⑧ কিছু ভাঙলে: AI-কে দিয়ে ঠিক করানো

**ধাপ ১:** Dokploy-তে কোথায় দেখবেন:

- **Deployments** ট্যাব: build ফেল করলে এরর এখানে থাকে
- **Logs** ট্যাব → `web`: অ্যাপ চালু হয়েও ক্র্যাশ করলে এরর এখানে থাকে

**ধাপ ২:** লালরঙা এরর অংশটা কপি করে AI এডিটরে এই প্রম্পট দিন:

```text
My Django app is deployed on Dokploy using docker-compose.yml.
Domain: shop.mybiz.com. Problem: <যা দেখছেন, যেমন "Bad Gateway">
Here are the logs:
<এখানে লগ পেস্ট করুন>
Find the cause and fix it. Keep these rules:
no "ports:" and no "container_name:" in docker-compose.yml,
gunicorn must bind 0.0.0.0:8000.
```

**ধাপ ৩:** AI যা ঠিক করল সেটা পুশ করুন। Environment বদলাতে বললে সেটা Dokploy-র Environment ট্যাবে বদলে **Deploy** চাপুন।

**সবচেয়ে বেশি হওয়া ৬টা সমস্যা:**

| যা দেখছেন | সাধারণত কারণ |
|---|---|
| `404 page not found` | Domains-এ Service `web` বা Port `8000` ভুল, অথবা DNS এখনো আসেনি |
| `Bad Gateway` | অ্যাপ ক্র্যাশ করছে (Logs দেখুন), অথবা gunicorn `127.0.0.1`-এ চলছে |
| `Bad Request (400)` | `ALLOWED_HOSTS`-এ ডোমেইন নেই |
| অ্যাডমিন লগইনে `CSRF failed` | `CSRF_TRUSTED_ORIGINS`-এ `https://` নেই |
| Build `Killed` | RAM শেষ, তাই swap দরকার |
| Environment বদলালাম, কিছু হলো না | Save করার পর আবার **Deploy** চাপা হয়নি |

---

## ⑨ বোনাস: Chatwoot (কোনো কোড ছাড়াই)

1. DNS-এ `chat.mybiz.com` → `203.0.113.10`।
2. Dokploy → প্রজেক্ট → **Create Service → Template** → `chatwoot` সার্চ করে → **Create**।
3. **Domains**: `chat.mybiz.com`, Service rails (যেমন `chatwoot-rails`), Port `3000`, HTTPS চালু।
4. **Environment**: `FRONTEND_URL` থাকলে সেটা `https://chat.mybiz.com` করুন।
5. **Deploy** চাপুন, ৫ মিনিটের মতো অপেক্ষা করুন, তারপর `https://chat.mybiz.com` খুলে অ্যাডমিন অ্যাকাউন্ট বানান।

---

## ⑩ সার্ভারে container দেখা (দরকার হলে)

```bash
sudo docker ps                              # সব চলমান container
sudo docker logs -f --tail 100 <নাম>         # লাইভ লগ (বের হতে Ctrl+C)
sudo docker restart <নাম>                    # রিস্টার্ট
sudo docker stats                           # কে কত RAM নিচ্ছে
```

তবে বেশিরভাগ সময় এগুলো লাগবে না। Dokploy-র **Logs** আর **Monitoring** ট্যাবেই সব দেখা যায়।

---

## মনে রাখার সূত্র

**AI ফাইল বানায় → আপনি লোকালে টেস্ট করে পুশ করেন → Dokploy-তে প্রথমবার Environment, Domain আর Deploy সেট করেন → এরপর শুধু পুশ।**