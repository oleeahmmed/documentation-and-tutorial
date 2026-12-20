---
title: ৩ সার্ভারে প্র্যাক্টিক্যাল ডিপ্লয়
description: এক অফিস সার্ভারে Dokploy, দুই সার্ভারে চারটা Django প্রজেক্ট — প্রাইভেট GitHub, অটো-ডিপ্লয়, ব্যাকআপ আর ট্রাবলশুটিংসহ সব ধাপ এক পাতায়।
icon: Network
---

একটা বাস্তব ব্যবসার গল্প ধরে এগোবো: **একটা সার্ভারে শুধু Dokploy ড্যাশবোর্ড (অফিস), আর দুটো সার্ভারে ক্লায়েন্টদের প্রজেক্ট (রান্নাঘর)।** সব নিয়ন্ত্রণ হবে একটাই প্যানেল থেকে।

> নতুন হলে আগে [Dokploy Basic](/docker) একবার করে নিন।
>
> **শেখার পরামর্শ:** খরচ কমাতে প্রথমে শুধু VPS-1 আর VPS-2 দিয়ে `shop` প্রজেক্টটা শেষ পর্যন্ত চালান। কাজ করলে বাকি প্রজেক্ট আর VPS-3 যোগ করা একই ধাপের পুনরাবৃত্তি।

## গল্প আর মানচিত্র

রাহাতের ব্যবসার ডোমেইন `mybiz.com`। তার তিনটা VPS (IP-গুলো উদাহরণ):

| VPS | নাম | IP | RAM | কাজ |
| --- | --- | --- | --- | --- |
| VPS-1 | **অফিস** | 203.0.113.10 | 2 GB | শুধু Dokploy ড্যাশবোর্ড |
| VPS-2 | **Server-1** | 203.0.113.20 | 4 GB | `shop` আর `school` |
| VPS-3 | **Server-2** | 203.0.113.30 | 4 GB | `travel` আর `restaurant` |

চারটা প্রজেক্টই Django, প্রতিটার নিজের Postgres আর Redis। কোড GitHub-এর প্রাইভেট রিপোতে: `rahat/shop`, `rahat/school`, `rahat/travel`, `rahat/restaurant`।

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

**অফিস শুধু নির্দেশ দেয়, রান্না হয় রান্নাঘরে।** কাস্টমারের রিকোয়েস্ট সরাসরি Server-1 বা Server-2-তে যায়।

**কাজের ক্রম:**

| পর্ব | কী করবেন |
| --- | --- |
| ১ | প্রতিটা প্রজেক্টে AI দিয়ে Docker ফাইল, তারপর পুশ |
| ২ | DNS আর ফায়ারওয়াল |
| ৩ | তিন সার্ভারের প্রস্তুতি |
| ৪ | শুধু অফিসে Dokploy |
| ৫ | প্রাইভেট GitHub সংযোগ |
| ৬ | Server-1 আর Server-2 যুক্ত করা |
| ৭ | চারটা প্রজেক্ট ডিপ্লয় |
| ৮ | কোথায় কী চলছে, অটো-ডিপ্লয়, খারাপ দিন |
| ৯ | ব্যাকআপ |
| ১০ | সমস্যা ও সমাধান + চেকলিস্ট |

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

**কেন `ports:` থাকবে না:** একই সার্ভারে `shop` আর `school` দুটোই ভেতরে 8000-এ চলে। বাইরে পোর্ট খুললে দুটো একই পোর্ট নিয়ে মারামারি করত। Dokploy-র Traefik ডোমেইন দেখে ভেতর থেকেই ঠিক অ্যাপে পৌঁছে যায়, তাই পোর্ট খোলার দরকারই নেই।

তারপর প্রতিটা প্রজেক্ট GitHub-এর প্রাইভেট রিপোতে পুশ করুন:

```bash
git add .
git status          # .env তালিকায় থাকলে থামুন!
git commit -m "Docker files"
git push origin main
```

---

## পর্ব ২: DNS আর ফায়ারওয়াল

### DNS: ঠিকানা কোন বাড়িতে যাবে

**অ্যাপ যে সার্ভারে চলে, ডোমেইন সেই সার্ভারের IP-তে যাবে। অফিসের IP-তে নয়।**

| ডোমেইন | A রেকর্ড |
| --- | --- |
| `panel.mybiz.com` | 203.0.113.10 (অফিস) |
| `shop.mybiz.com` | 203.0.113.20 (Server-1) |
| `school.mybiz.com` | 203.0.113.20 (Server-1) |
| `travel.mybiz.com` | 203.0.113.30 (Server-2) |
| `restaurant.mybiz.com` | 203.0.113.30 (Server-2) |

যাচাই: `ping shop.mybiz.com` চালালে `203.0.113.20` দেখানো উচিত।

> 🪤 DNS ঠিক না থাকলে HTTPS সার্টিফিকেট আসে না। Cloudflare হলে শুরুতে ধূসর মেঘ (DNS only) রাখুন।

### ফায়ারওয়াল (AWS Security Group বা ক্লাউড ফায়ারওয়াল)

| VPS | 22 (SSH) | 80, 443 | 3000 |
| --- | --- | --- | --- |
| VPS-1 অফিস | আপনার IP | সবার জন্য | আপনার IP, পরে বন্ধ |
| VPS-2 Server-1 | আপনার IP **+ 203.0.113.10** | সবার জন্য | বন্ধ |
| VPS-3 Server-2 | আপনার IP **+ 203.0.113.10** | সবার জন্য | বন্ধ |

> 🪤 Server-1 আর Server-2-এ অফিসের IP থেকে SSH খোলা না থাকলে Dokploy ঢুকতে পারবে না।

---

## পর্ব ৩: তিন সার্ভারের প্রস্তুতি

**তিনটাতেই** (Ubuntu 24.04, প্রতিটায় নিজের IP দিয়ে):

```bash
ssh -i key.pem ubuntu@203.0.113.10
sudo apt update && sudo apt upgrade -y
sudo timedatectl set-timezone Asia/Dhaka
```

**শুধু VPS-2 আর VPS-3-এ swap** (Docker image build হয় এখানেই, তাই RAM বেশি লাগে):

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h      # Swap: 2.0Gi দেখাবে
```

---

## পর্ব ৪: শুধু অফিসে (VPS-1) Dokploy

```bash
ssh -i key.pem ubuntu@203.0.113.10
curl -sSL https://dokploy.com/install.sh | sudo sh
sudo docker ps | grep dokploy      # ইনস্টল যাচাই
```

> 🪤 VPS-2 আর VPS-3-এ এই কমান্ড চালাবেন না। ওগুলোতে Dokploy নিজেই দরকারি জিনিস বসাবে (পর্ব ৬)।

তারপর:

1. `http://203.0.113.10:3000` খুলে **অ্যাডমিন অ্যাকাউন্ট** বানান।
2. **Settings → Web Server** → `panel.mybiz.com` → HTTPS → Let's Encrypt → Save।
3. `https://panel.mybiz.com` কাজ করলে **Disable Port 3000**, আর ফায়ারওয়াল থেকেও 3000 মুছে দিন।

আটকে গেলে পোর্ট আবার খোলার কমান্ড:

```bash
sudo docker service update --publish-add published=3000,target=3000,mode=host dokploy
```

> 🪤 GitHub সংযোগ (পর্ব ৫) **ডোমেইন সেট করার পরে** করবেন। আগে করে পরে ডোমেইন বদলালে অটো-ডিপ্লয় কাজ নাও করতে পারে।

---

## পর্ব ৫: প্রাইভেট GitHub সংযোগ

অফিস সার্ভারে GitHub লগইনের দরকার নেই। আপনি GitHub-কে অনুমতি দেবেন যে Dokploy আপনার নির্দিষ্ট রিপোগুলো **শুধু পড়তে** পারবে।

1. **Settings → Git Providers → GitHub** → **Create Github App** → অনন্য নাম (যেমন `rahat-dokploy`) → আবার **Create Github App**।
2. GitHub-এ অ্যাপটা **Install** → **Only select repositories** → চারটা রিপো টিক দিন।

> 🪤 পরে কোনো রিপো তালিকায় না দেখালে GitHub → **Settings → Applications → Installed GitHub Apps → Configure**-এ গিয়ে রিপোটা যোগ করুন।
>
> 🪤 রিপো কোনো Organization-এর হলে অ্যাপটা সেই Organization-এ install করতে হবে।

---

## পর্ব ৬: Server-1 আর Server-2 যুক্ত করা

**ধাপ ক — অফিসে চাবি বানানো:** **Settings → SSH Keys → Create** → নাম `office-key` → public key কপি করুন (`ssh-ed25519 AAAA...` দিয়ে শুরু)।

**ধাপ খ — দুই সার্ভারে চাবি বসানো** (Dokploy `root` হিসেবে ঢোকে):

```bash
ssh -i key.pem ubuntu@203.0.113.20
sudo mkdir -p /root/.ssh
echo "ssh-ed25519 AAAA...xyz" | sudo tee -a /root/.ssh/authorized_keys
sudo chmod 700 /root/.ssh
sudo chmod 600 /root/.ssh/authorized_keys
exit
```

VPS-3-এও (`203.0.113.30`) হুবহু একই কাজ।

**ধাপ গ — প্যানেলে যোগ করা:** **Settings → Remote Servers → Add Server**

| ঘর | Server-1 | Server-2 |
| --- | --- | --- |
| Name | `server-1` | `server-2` |
| IP | 203.0.113.20 | 203.0.113.30 |
| Port | 22 | 22 |
| User | root | root |
| SSH Key | office-key | office-key |

**ধাপ ঘ — Setup:** প্রতিটা সার্ভারের তিন-ডট মেনু → **Setup Server**। Dokploy নিজেই Docker আর Traefik বসাবে। শেষে ভ্যালিডেশনে সব সবুজ টিক থাকতে হবে।

> 🪤 Setup ব্যর্থ হলে দেখুন: (১) অফিসের IP থেকে পোর্ট 22 খোলা কিনা, (২) `sudo cat /root/.ssh/authorized_keys`-এ key আছে কিনা।
>
> 💡 পরে আরও সার্ভার লাগলে একই কাজ: নতুন VPS → চাবি বসানো → Add Server → Setup। নতুন Dokploy ইনস্টল নয় — **ড্যাশবোর্ড একটাই, সার্ভার যত খুশি।**

---

## পর্ব ৭: চারটা প্রজেক্ট ডিপ্লয়

### `shop` (Server-1-এ)

1. **Projects → Create Project** → `shop`।
2. **Create Service → Compose** → **Compose Type: Docker Compose** ("Stack" নয়)।
3. **Server: `server-1`** — সবচেয়ে গুরুত্বপূর্ণ ক্লিক। না বাছলে অফিস সার্ভারেই চলে যাবে।
4. **Provider:** GitHub → `rahat/shop` → `main` → Compose Path `./docker-compose.yml` → Save।
5. **Environment:** AI-এর তালিকার নামগুলো দিয়ে মান বসান, যেমন:

   ```text
   DJANGO_SECRET_KEY=লম্বা-র‍্যান্ডম-লেখা
   ALLOWED_HOSTS=shop.mybiz.com
   CSRF_TRUSTED_ORIGINS=https://shop.mybiz.com
   DB_NAME=shop
   DB_USER=shop
   DB_PASSWORD=শক্ত-পাসওয়ার্ড
   ```

6. **Domains:** `shop.mybiz.com` → Service `web` → Port `8000` → HTTPS চালু।
7. **Deploy** → **Deployments** ট্যাবে অগ্রগতি দেখুন।

**সুপারইউজার** (VPS-2-এ):

```bash
ssh -i key.pem ubuntu@203.0.113.20
sudo docker ps --format '{{.Names}}' | grep shop | grep web
sudo docker exec -it CONTAINER_NAME python manage.py createsuperuser
```

### বাকি তিনটা

একই ধাপ, শুধু এগুলো বদলাবে:

| প্রজেক্ট | Server | রিপো | Domain ও ALLOWED_HOSTS |
| --- | --- | --- | --- |
| school | **server-1** | rahat/school | school.mybiz.com |
| travel | **server-2** | rahat/travel | travel.mybiz.com |
| restaurant | **server-2** | rahat/restaurant | restaurant.mybiz.com |

প্রতিটার `CSRF_TRUSTED_ORIGINS` হবে `https://` + নিজের ডোমেইন। আর প্রতিটা প্রজেক্টের `DJANGO_SECRET_KEY` আর `DB_PASSWORD` আলাদা রাখবেন।

> 🪤 প্রথম ডিপ্লয়ের পর `DB_PASSWORD` বদলাবেন না, Postgres পাসওয়ার্ড সেট করে শুধু প্রথমবার।
>
> 🪤 একই সার্ভারে দুটো প্রজেক্ট একসাথে ডিপ্লয় করলে দ্বিতীয়টা "queued" থাকে। এটা এরর নয়, একটার পর একটা build হয়।

---

## পর্ব ৮: কোথায় কী চলছে

### প্রতিটা সার্ভারে `sudo docker ps --format '{{.Names}}'`

| সার্ভার | যা দেখবেন |
| --- | --- |
| VPS-1 অফিস | শুধু `dokploy`, `dokploy-postgres`, `dokploy-redis`, `dokploy-traefik` |
| VPS-2 Server-1 | `dokploy-traefik` + shop-এর web/db/redis + school-এর web/db/redis |
| VPS-3 Server-2 | `dokploy-traefik` + travel আর restaurant-এর container |

Dokploy নামের মাঝে একটা র‍্যান্ডম অংশ যোগ করে (যেমন `shop-x7k2ab-web-1`)। কমান্ডে নাম লাগলে আগে `sudo docker ps` দেখে নিন।

### কাস্টমারের রিকোয়েস্টের পথ

```text
shop.mybiz.com → DNS → VPS-2 → Traefik (HTTPS) → shop-এর web :8000 → shop-এর db
```

এই পথে অফিস (VPS-1) নেই।

### অটো-ডিপ্লয়

প্রতিটা সার্ভিসে **Autodeploy** চালু করুন। এরপর `git push` করলে Dokploy নিজে সঠিক সার্ভারে নতুন ভার্সন build করে চালায়, ডাটাবেস যেমন ছিল তেমন থাকে।

> 💡 ক্লায়েন্টের প্রজেক্টে `dev` ব্রাঞ্চে কাজ করে টেস্ট করুন, তারপর `main`-এ merge করুন।

### খারাপ দিনে কী হয়

| ঘটনা | ফলাফল |
| --- | --- |
| অফিস (VPS-1) ক্র্যাশ | সাইটগুলো সাধারণত চলতে থাকে। শুধু নতুন ডিপ্লয় করা যায় না |
| Server-1 ক্র্যাশ | shop আর school ডাউন। travel আর restaurant একদম ঠিক |
| এক প্রজেক্টের বাগ সব RAM খেয়ে ফেলল | একই সার্ভারের অন্য প্রজেক্টও ধীর হয়ে যায় — Monitoring দেখুন |
| কোনো সার্ভার পুরো হারিয়ে গেল | নতুন VPS → Add Server → আবার ডিপ্লয় → ব্যাকআপ থেকে ডাটাবেস → DNS নতুন IP-তে |

---

## পর্ব ৯: ব্যাকআপ

প্রতিটা ডিপ্লয় সার্ভারে (VPS-2, VPS-3) প্রতিদিনের ডাটাবেস ব্যাকআপ S3-এ।

**ক) rclone সেট করা** (AWS-এ এমন একটা IAM ইউজার বানান যার শুধু `mybiz-backups` bucket-এ লেখার অনুমতি আছে):

```bash
sudo apt install -y rclone
sudo rclone config
# n → name: s3backup → Storage: s3 → AWS → access key/secret → region
```

**খ) স্ক্রিপ্ট:**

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

for c in $(docker ps --format '{{.Names}}' | grep -E -- '-db-1$'); do
  docker exec "$c" sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' \
    | gzip > "$DIR/${c}_${DATE}.sql.gz"
done

find "$DIR" -name '*.sql.gz' -mtime +7 -delete
rclone copy "$DIR" "s3backup:mybiz-backups/$(hostname)/"
```

**গ) চালু করা:**

```bash
sudo chmod +x /opt/backup/pg_backup.sh
sudo /opt/backup/pg_backup.sh        # একবার হাতে চালিয়ে দেখুন
ls -lh /opt/backup/files
sudo crontab -e
```

cron-এ এই লাইন যোগ করুন (প্রতিদিন রাত ২টায়):

```text
0 2 * * * /opt/backup/pg_backup.sh >> /var/log/pg_backup.log 2>&1
```

**ঘ) রিস্টোর পরীক্ষা (মাসে একবার):**

```bash
gunzip -c /opt/backup/files/BACKUP_FILE.sql.gz | sudo docker exec -i DB_CONTAINER psql -U shop -d shop
```

> 💡 স্ক্রিপ্টে ডাটাবেস container চেনা হয় নামের শেষে `-db-1` দেখে, তাই compose-এ সার্ভিসের নাম `db` রাখা জরুরি।
>
> 🪤 যে ব্যাকআপ কখনো রিস্টোর করে দেখা হয়নি, তার ওপর ভরসা করা যায় না।

---

## পর্ব ১০: সমস্যা ও সমাধান

**দেখার ক্রম:** Deployments ট্যাব → Logs (web) → Monitoring।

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
| `Bad Gateway` | অ্যাপ ক্র্যাশ করছে (Logs দেখুন) |
| `Bad Request (400)` | `ALLOWED_HOSTS`-এ ডোমেইন নেই |
| অ্যাডমিন লগইনে `CSRF failed` | `CSRF_TRUSTED_ORIGINS`-এ `https://` নেই |
| `password authentication failed` | প্রথম ডিপ্লয়ের পর `DB_PASSWORD` বদলানো হয়েছে |
| Build `Killed` | RAM শেষ — swap আছে কিনা দেখুন |
| প্রজেক্ট অফিস সার্ভারে চলে গেছে | Server ড্রপডাউন বাছা হয়নি — সার্ভিস মুছে আবার বানান |
| রিপো তালিকায় নেই | GitHub App-কে ওই রিপোর অনুমতি দেওয়া হয়নি |
| Remote Server Setup ব্যর্থ | অফিসের IP থেকে 22 বন্ধ, অথবা key ভুল জায়গায় |
| পুশ করলেও ডিপ্লয় হয় না | Autodeploy বন্ধ |
| Environment বদলালাম, কিছু হলো না | Save-এর পর **Deploy** চাপা হয়নি |
| `permission denied` (টার্মিনালে) | কমান্ডের শুরুতে `sudo` দেওয়া হয়নি |

## শেষ চেকলিস্ট

- [ ] প্রতিটা প্রজেক্টের compose-এ কোনো `ports:` নেই, আর `.env` GitHub-এ যায়নি
- [ ] Dokploy শুধু VPS-1-এ, প্যানেল HTTPS-এ চলে, পোর্ট 3000 বন্ধ
- [ ] GitHub App শুধু নির্দিষ্ট রিপোর অনুমতি পেয়েছে
- [ ] Server-1 আর Server-2-এর ভ্যালিডেশন সব সবুজ, দুটোতেই swap আছে
- [ ] প্রতিটা প্রজেক্টে সঠিক Server বাছা হয়েছে, আর DNS সেই সার্ভারের IP-তে
- [ ] Autodeploy চালু
- [ ] ব্যাকআপ cron চালু, আর অন্তত একবার রিস্টোর পরীক্ষা করা হয়েছে
