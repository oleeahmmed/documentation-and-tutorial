---
title: Dokploy Basic — এক সার্ভারে প্রথম ডিপ্লয়
description: সার্ভারে Dokploy ইনস্টল, প্রথম লগইনের পর দরকারি সব সেটআপ (ডোমেইন, ইমেইল, নোটিফিকেশন, GitHub, ব্যাকআপ), তারপর AI দিয়ে Docker ফাইল বানিয়ে Django ডিপ্লয় — সব এক পাতায়।
icon: Container
---

এই গাইড তিন ভাগে সাজানো, আর ক্রমটা গুরুত্বপূর্ণ:

1. **সার্ভার আর ইনস্টল** — জীবনে একবার
2. **প্রথম লগইনের পর প্রাথমিক সেটআপ** — একবার, কাজ শুরুর আগেই
3. **প্রজেক্ট বানিয়ে ডিপ্লয়** — প্রতিটা নতুন প্রজেক্টে

তারপর Dokploy-র সব মেনুর গাইড, সমস্যা হলে কী করবেন, আর বোনাস হিসেবে Chatwoot।

Docker ফাইল লেখার কাজ করবে **AI এডিটর** (Cursor, VS Code Copilot, Claude Code ইত্যাদি)। আপনার কাজ শুধু সেটআপ, পুশ আর Dokploy-তে ক্লিক।

**উদাহরণে যা ধরে নেওয়া হয়েছে** (নিজের মান বসিয়ে নেবেন):

| জিনিস | মান |
| --- | --- |
| সার্ভারের IP | `203.0.113.10` |
| সার্ভারের ইউজার | `ubuntu` (AWS-এর ডিফল্ট) |
| প্যানেলের ডোমেইন | `panel.mybiz.com` |
| অ্যাপের ডোমেইন | `shop.mybiz.com` |
| প্রজেক্ট | `myshop` |
| আপনার ইমেইল | `you@mybiz.com` |

> 💡 **`sudo` কোথায়:** সার্ভারের সব কমান্ডে `sudo` আছে। নিজের কম্পিউটারের `pip`, `git`, `python` কমান্ডে `sudo` দেবেন না।

---

## ভাগ ১: সার্ভার আর ইনস্টল

### ধাপ ১: সার্ভার, DNS আর ফায়ারওয়াল

**VPS:** Ubuntu 24.04, একদম নতুন। অন্তত 2 GB RAM, তবে অ্যাপ বা Chatwoot চালাতে 4 GB নিন। আগে থেকে nginx বা Apache থাকবে না, কারণ পোর্ট 80, 443 আর 3000 খালি থাকতে হবে।

**DNS** (ডোমেইন প্যানেলে A রেকর্ড):

| ডোমেইন | IP |
| --- | --- |
| `panel.mybiz.com` | 203.0.113.10 |
| `shop.mybiz.com` | 203.0.113.10 |

**ফায়ারওয়াল** (AWS-এ Security Group, অন্য VPS-এ ক্লাউড ফায়ারওয়াল):

| পোর্ট | কার জন্য |
| --- | --- |
| 22 (SSH) | শুধু আপনার IP |
| 80, 443 | সবার জন্য |
| 3000 | শুধু আপনার IP, ধাপ ৫-এ বন্ধ করবেন |

> 🪤 Cloudflare ব্যবহার করলে শুরুতে **ধূসর মেঘ (DNS only)** রাখুন। নইলে HTTPS সার্টিফিকেট আসবে না।

### ধাপ ২: সার্ভার প্রস্তুত করা

```bash
ssh -i key.pem ubuntu@203.0.113.10

sudo apt update && sudo apt upgrade -y
sudo timedatectl set-timezone Asia/Dhaka
```

**Swap যোগ করুন** — build-এর সময় RAM শেষ হয়ে গেলে সার্ভার প্রসেস মেরে ফেলে, swap এটা ঠেকায়:

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h      # Swap: 2.0Gi দেখাবে
```

### ধাপ ৩: Dokploy ইনস্টল

```bash
curl -sSL https://dokploy.com/install.sh | sudo sh
```

> 🪤 `sudo` বসবে `|`-এর **পরে**। `sudo curl ... | sh` লিখলে ইনস্টল ব্যর্থ হয়।

৫–১০ মিনিট পর "Congratulations, Dokploy is installed!" দেখাবে। যাচাই:

```bash
sudo docker ps | grep dokploy
```

---

## ভাগ ২: প্রথম লগইনের পর প্রাথমিক সেটআপ

কোনো প্রজেক্ট বানানোর **আগে** এই কাজগুলো একবার করে নিন। পরে এগুলোই আপনার সব প্রজেক্টে কাজে লাগবে।

| # | কাজ | কোথায় | জরুরি? |
| --- | --- | --- | --- |
| ৪ | অ্যাডমিন অ্যাকাউন্ট | প্রথম পেজ | ✅ অবশ্যই |
| ৫ | প্যানেলের ডোমেইন, HTTPS, পোর্ট 3000 বন্ধ | Settings → Web Server | ✅ অবশ্যই |
| ৬ | অ্যাকাউন্ট সুরক্ষা (2FA) | Settings → Profile | ✅ অবশ্যই |
| ৭ | ইমেইল বা Telegram নোটিফিকেশন | Settings → Notifications | ✅ অবশ্যই |
| ৮ | GitHub সংযোগ | Settings → Git Providers | ✅ অবশ্যই |
| ৯ | ব্যাকআপের জায়গা (S3) | Settings → S3 Destinations | ⭐ খুব দরকারি |
| ১০ | জায়গা খালি রাখার ব্যবস্থা | Settings → Web Server | ⭐ দরকারি |
| ১১ | টিমের সদস্যকে ইমেইলে ইনভাইট | Settings → Users | দরকার হলে |

> ভার্সনভেদে কোনো মেনুর নাম সামান্য আলাদা হতে পারে।

### ধাপ ৪: অ্যাডমিন অ্যাকাউন্ট

ব্রাউজারে `http://203.0.113.10:3000` খুলুন। প্রথমবার একটা signup পেজ আসবে:

- **Email:** আসল ইমেইল দিন — লগইন আর নোটিফিকেশন এখানেই আসবে
- **Password:** শক্ত পাসওয়ার্ড, অন্য কোথাও ব্যবহার করা নয়

এটাই প্যানেলের মালিকের (owner) অ্যাকাউন্ট। পরে অন্য কাউকে এই অ্যাকাউন্ট না দিয়ে আলাদা ইউজার বানাবেন (ধাপ ১১)।

### ধাপ ৫: প্যানেলের ডোমেইন আর HTTPS

**Settings → Web Server**-এ Server Domain অংশে:

| ঘর | কী দেবেন |
| --- | --- |
| Domain | `panel.mybiz.com` |
| Let's Encrypt Email | `you@mybiz.com` (সার্টিফিকেটের মেয়াদ নিয়ে খবর আসবে) |
| HTTPS | চালু |
| Certificate | Let's Encrypt |

**Save** চাপুন, তারপর নতুন ট্যাবে `https://panel.mybiz.com` খুলে লগইন করে দেখুন।

কাজ করলে ওই পেজেই **Disable Port 3000** চাপুন, আর ফায়ারওয়াল থেকেও 3000 মুছে দিন। এখন থেকে প্যানেলে ঢুকবেন শুধু `https://panel.mybiz.com` দিয়ে।

> ⚠️ ডোমেইন ঠিকমতো কাজ করছে নিশ্চিত না হয়ে 3000 বন্ধ করবেন না। আটকে গেলে এই কমান্ডে আবার খুলবে:
>
> ```bash
> sudo docker service update --publish-add published=3000,target=3000,mode=host dokploy
> ```

### ধাপ ৬: অ্যাকাউন্ট সুরক্ষা (2FA)

**Settings → Profile**-এ:

1. **Two-Factor Authentication** চালু করুন। ফোনের Google Authenticator বা Authy দিয়ে QR কোড স্ক্যান করে কোড দিন।
2. যে **backup code** দেখায়, সেগুলো নিরাপদ জায়গায় লিখে রাখুন। ফোন হারালে এগুলো দিয়েই ঢুকবেন।
3. এখানেই ছবি, ইমেইল বা পাসওয়ার্ড বদলানো যায়।

কেন জরুরি: এই প্যানেল দিয়ে আপনার সব সার্ভার আর সব ক্লায়েন্টের ডেটা নিয়ন্ত্রণ হয়। পাসওয়ার্ড ফাঁস হলেও 2FA থাকলে কেউ ঢুকতে পারবে না।

### ধাপ ৭: নোটিফিকেশন (ইমেইল বা Telegram)

ডিপ্লয় ফেল করলে বা ব্যাকআপ না হলে যেন সাথে সাথে খবর পান। **Settings → Notifications → Add Notification**।

তিনটা সহজ উপায় আছে। অন্তত একটা সেট করুন। **টিমের সদস্যকে ইমেইলে ইনভাইট পাঠাতে চাইলে (ধাপ ১১) ইমেইলের উপায় — ক বা খ — অবশ্যই লাগবে।**

#### উপায় ক: ইমেইল (Gmail SMTP দিয়ে)

আগে Gmail-এ **2-Step Verification** চালু করে **App Password** বানিয়ে নিন (Google Account → Security → App passwords)। তারপর Dokploy-তে **Email** বেছে নিয়ে:

| ঘর | কী দেবেন |
| --- | --- |
| Name | `Gmail alerts` |
| SMTP Server | `smtp.gmail.com` |
| SMTP Port | `587` |
| Username | আপনার Gmail ঠিকানা |
| Password | App Password (সাধারণ পাসওয়ার্ড নয়) |
| From Address | আপনার Gmail ঠিকানা |
| To Address | যে ঠিকানায় খবর যাবে |

অন্য ইমেইল কোম্পানি (Zoho, Brevo, Amazon SES ইত্যাদি) হলেও একই ঘর — শুধু তাদের SMTP তথ্য বসাবেন।

#### উপায় খ: Resend (নিজের ডোমেইন থেকে ইমেইল)

Resend-এ অ্যাকাউন্ট খুলে API Key বানান আর নিজের ডোমেইন verify করুন। Dokploy-তে **Resend** বেছে নিয়ে API Key, From Address (verify করা ডোমেইনের ঠিকানা) আর To Address দিন।

#### উপায় গ: Telegram (সবচেয়ে দ্রুত চোখে পড়ে)

1. Telegram-এ **@BotFather**-কে `/newbot` লিখে একটা বট বানান → **Bot Token** পাবেন।
2. বটটাকে একটা মেসেজ পাঠান, তারপর **@userinfobot** থেকে নিজের **Chat ID** নিন।
3. Dokploy-তে **Telegram** বেছে নিয়ে Bot Token আর Chat ID দিন।

#### যেকোনো উপায়ে শেষ কাজ

- কোন ঘটনায় খবর আসবে টিক দিন — অন্তত **build error** আর **database backup** রাখুন।
- **Test** বাটন চেপে দেখুন মেসেজ আসে কিনা, তারপর **Save**।

### ধাপ ৮: GitHub সংযোগ

প্রাইভেট রিপো থেকে কোড আনার জন্য। সার্ভারে GitHub লগইন লাগে না — আপনি GitHub-কে অনুমতি দেবেন যে Dokploy আপনার নির্দিষ্ট রিপোগুলো শুধু পড়তে পারবে।

1. **Settings → Git Providers → GitHub** → **Create Github App**।
2. একটা অনন্য নাম দিন (যেমন `mybiz-dokploy`) → আবার **Create Github App**।
3. GitHub-এ অ্যাপটা **Install** করতে বলবে → **Only select repositories** বেছে নিন। এখনই রিপো না থাকলে পরে যোগ করবেন।

পরে নতুন রিপো যোগ করতে: GitHub → **Settings → Applications → Installed GitHub Apps → আপনার অ্যাপ → Configure**।

> 🪤 এই কাজ ধাপ ৫-এর (প্যানেলের ডোমেইন) **পরে** করবেন। আগে করে পরে ডোমেইন বদলালে অটো-ডিপ্লয় কাজ নাও করতে পারে।

### ধাপ ৯: ব্যাকআপের জায়গা (S3)

ব্যাকআপ সার্ভারের বাইরে কোথাও রাখতে হয় — সার্ভার নষ্ট হলে সার্ভারের ভেতরের ব্যাকআপও যায়।

1. AWS S3, Cloudflare R2 বা Backblaze B2-তে একটা bucket বানান (যেমন `mybiz-backups`), আর শুধু ওই bucket-এর অনুমতি আছে এমন একটা Access Key নিন।
2. Dokploy-তে **Settings → S3 Destinations → Add**:

| ঘর | কী দেবেন |
| --- | --- |
| Name | `main-backup` |
| Access Key / Secret Key | bucket-এর key |
| Bucket | `mybiz-backups` |
| Region | bucket-এর region (যেমন `ap-south-1`) |
| Endpoint | AWS হলে ফাঁকা বা ডিফল্ট; R2/B2 হলে তাদের দেওয়া endpoint |

3. **Test Connection** চেপে সফল হলে **Save**।

**Dokploy-র নিজের ব্যাকআপও চালু করুন:** Dokploy-র ব্যাকআপ অংশে (Web Server সেটিংসের ভেতরে বা আলাদা Backups মেনুতে) এই destination বেছে নিয়ে প্রতিদিনের সময়সূচি দিন। এতে Dokploy-র সব সেটিং, প্রজেক্টের তালিকা আর Environment ভেরিয়েবল সংরক্ষিত থাকে।

### ধাপ ১০: জায়গা খালি রাখার ব্যবস্থা

প্রতিটা ডিপ্লয়ে পুরনো Docker image জমে, কয়েক মাসে ডিস্ক ভরে যায়। **Settings → Web Server**-এ Docker cleanup অপশন চালু রাখুন বা মাঝে মাঝে চালান। হাতে করতে চাইলে:

```bash
sudo docker image prune -a -f      # ব্যবহার হচ্ছে না এমন পুরনো image মোছা
sudo docker system df              # Docker কত জায়গা নিচ্ছে
```

### ধাপ ১১: টিমের সদস্যকে ইনভাইট করা (ইমেইলে)

কর্মচারী বা অন্য ডেভেলপারকে নিজের পাসওয়ার্ড কখনো দেবেন না। প্রত্যেককে আলাদা অ্যাকাউন্ট দিন, আর শুধু যে প্রজেক্ট দরকার সেটার অনুমতি দিন।

#### আগে দুটো জিনিস লাগবে

| শর্ত | কেন | কোথায় করেছেন |
| --- | --- | --- |
| প্যানেলের ডোমেইন HTTPS-এ চালু | ইনভাইটের লিংক এই ডোমেইন দিয়েই তৈরি হয়। IP:3000 দিয়ে চালালে লিংক কাজ নাও করতে পারে | ধাপ ৫ |
| **ইমেইল** নোটিফিকেশন (Email SMTP বা Resend) | নিজে চালানো (self-hosted) Dokploy ইনভাইটের ইমেইল পাঠায় এই প্রোভাইডার দিয়েই | ধাপ ৭ |

> 🪤 শুধু Telegram সেট করা থাকলে ইনভাইট ইমেইল যাবে না, কারণ Telegram ইমেইল পাঠাতে পারে না। ইনভাইটের জন্য ধাপ ৭-এর উপায় ক (Gmail SMTP) বা উপায় খ (Resend) অবশ্যই সেট করুন।

#### রোল: কাকে কতটা ক্ষমতা

| রোল | কী করতে পারে | কাকে দেবেন |
| --- | --- | --- |
| **Owner** | সব কিছু — এটা আপনি নিজে (প্রথম signup করা অ্যাকাউন্ট) | কাউকে না |
| **Admin** | প্রায় সব: প্রজেক্ট, সার্ভার, সেটিং, ইউজার | বিশ্বস্ত পার্টনার বা সিনিয়র ডেভেলপার |
| **Member** | শুধু আপনি যেটুকু অনুমতি দেবেন | কর্মচারী, ক্লায়েন্টের ডেভেলপার |

> 💡 নিজের ইচ্ছামতো রোল বানানো (Custom Roles) আর অডিট লগ Dokploy-র পেইড (Enterprise) ভার্সনে। ফ্রি ভার্সনে এই তিনটা রোলই যথেষ্ট।

#### ইনভাইট পাঠানোর ধাপ

1. **Settings → Users**-এ যান (কোনো ভার্সনে নাম Team বা Members হতে পারে)।
2. **Add User** বা **Invite** চাপুন।
3. নতুন ইউজারের **ইমেইল** লিখুন, **রোল** বেছে নিন (Admin বা Member), তারপর ইনভাইট তৈরি করুন।
4. ইমেইল পাঠানোর অপশনে **ধাপ ৭-এ বানানো ইমেইল প্রোভাইডার** (যেমন `Gmail alerts`) বেছে নিয়ে **Send** চাপুন।
5. ইমেইল না গেলে বা দেরি হলে ইনভাইটের **লিংক কপি** করে নিজেই WhatsApp বা মেসেজে পাঠিয়ে দিতে পারেন।

ইনভাইট **৪৮ ঘণ্টা** পর্যন্ত কাজ করে। এর মধ্যে নতুন ইউজার:

1. ইমেইলের **Accept Invitation** লিংকে ক্লিক করবে
2. নিজের পাসওয়ার্ড দিয়ে অ্যাকাউন্ট তৈরি করবে
3. `https://panel.mybiz.com` দিয়ে লগইন করবে, আর অবশ্যই নিজের 2FA চালু করবে (ধাপ ৬-এর মতো)

#### Member-কে অনুমতি দেওয়া

Member-এর অ্যাকাউন্ট তৈরি হওয়ার পর **Settings → Users**-এ তার নামের পাশের মেনু থেকে অনুমতি দিন:

| অনুমতি | মানে |
| --- | --- |
| Create Projects | নতুন প্রজেক্ট বানাতে পারবে |
| Delete Projects | প্রজেক্ট মুছতে পারবে — সাধারণত দেবেন না |
| নির্দিষ্ট প্রজেক্ট বা সার্ভিসে অ্যাক্সেস | শুধু টিক দেওয়া প্রজেক্টগুলো দেখতে আর চালাতে পারবে |
| অন্যান্য (Traefik, Docker, SSH Keys, API ইত্যাদি) | কাজ না লাগলে বন্ধ রাখুন |

**নিয়ম:** যার যতটুকু দরকার, ঠিক ততটুকু। যেমন ক্লায়েন্ট A-র ডেভেলপার শুধু `client-a` প্রজেক্ট পাবে, Delete পাবে না।

#### ইনভাইট নিয়ে সমস্যা

| সমস্যা | সমাধান |
| --- | --- |
| ইমেইল আসেনি | স্প্যাম ফোল্ডার দেখুন। Notifications-এ ইমেইল প্রোভাইডারের **Test** চালিয়ে দেখুন। না হলে লিংক কপি করে পাঠান |
| লিংকে ক্লিক করলে "Invalid Origin" বা এরর | প্যানেল IP:3000 দিয়ে চালানো হচ্ছে বা ডোমেইন ভুল — ধাপ ৫ ঠিক করে নতুন ইনভাইট পাঠান |
| "Already invited" দেখাচ্ছে | পুরনো ইনভাইট বাতিল করে নতুন পাঠান |
| ৪৮ ঘণ্টা পার হয়ে গেছে | নতুন ইনভাইট পাঠান |
| কর্মচারী চাকরি ছেড়েছে | সাথে সাথে **Settings → Users** থেকে তাকে Remove করুন |

✅ **প্রাথমিক সেটআপ শেষ।** এখন থেকে প্রজেক্টের কাজ।

---

## ভাগ ৩: প্রজেক্ট বানিয়ে ডিপ্লয়

### ধাপ ১২: ছোট Django প্রজেক্ট (নিজের কম্পিউটারে)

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

```bash
pip install django
django-admin startproject config .
python manage.py startapp products
python manage.py runserver
```

`http://127.0.0.1:8000`-এ রকেটের ছবি দেখালে ঠিক আছে। `Ctrl+C` চেপে বন্ধ করে ফোল্ডারটা AI এডিটরে খুলুন।

### ধাপ ১৩: AI দিয়ে Docker ফাইল

এডিটরের AI চ্যাট বা Agent মোডে পেস্ট করুন:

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

AI শেষে যে **environment variable-এর তালিকা** দেবে, সেটা কপি করে রাখুন — ধাপ ১৫-এ লাগবে।

> 💡 `ports:` কেন থাকবে না: Dokploy-র Traefik ডোমেইন দেখে ভেতর থেকেই অ্যাপের কাছে পৌঁছায়। পোর্ট খুললে একই সার্ভারে দুটো প্রজেক্ট একই পোর্ট নিয়ে সংঘর্ষ করবে।

### ধাপ ১৪: GitHub-এ পুশ

1. GitHub-এ **New repository** → নাম `myshop` → **Private** → README যোগ **করবেন না** → Create।
2. ধাপ ৮-এ বানানো GitHub App-এ এই রিপোর অনুমতি দিন (**Configure** → `myshop` টিক)।
3. নিজের কম্পিউটারের টার্মিনালে:

```bash
git init
git add .
git status
```

তালিকায় `.env` বা `venv` দেখালে থামুন, AI-কে বলুন `Add .env and venv to .gitignore`। না দেখালে:

```bash
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/myshop.git
git push -u origin main
```

### ধাপ ১৫: Dokploy-তে ডিপ্লয়

1. **Projects → Create Project** → নাম `myshop`।
2. প্রজেক্টের ভেতরে **Create Service → Compose**।
3. **Compose Type: Docker Compose** বেছে নিন ("Stack" নয়)।
4. **Provider:** GitHub → `myshop` → Branch `main` → Compose Path `./docker-compose.yml` → **Save**।
5. **Environment** ট্যাবে AI-এর তালিকার নামগুলো দিয়ে মান বসান, তারপর **Save**। সাধারণত এরকম হয়:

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

`CONTAINER_NAME`-এর জায়গায় প্রথম কমান্ডে পাওয়া নাম বসান।

> 🪤 প্রথম ডিপ্লয়ের পর `DB_PASSWORD` বদলাবেন না। Postgres পাসওয়ার্ড সেট করে শুধু প্রথমবার, পরে বদলালে অ্যাপ ডাটাবেসে ঢুকতে পারবে না।

### ধাপ ১৬: অটো-ডিপ্লয় আর প্রজেক্টের ব্যাকআপ

**অটো-ডিপ্লয়:** সার্ভিসের সেটিংসে **Autodeploy** চালু করুন। এরপর:

```text
AI দিয়ে কোড বদলান → git add . → git commit -m "..." → git push
      ↓
Dokploy নিজে নতুন ভার্সন ডিপ্লয় করে
```

**প্রজেক্টের ব্যাকআপ:** সার্ভিসের **Volume Backups** অংশে ধাপ ৯-এর destination বেছে নিন, তারপর ডাটাবেস আর আপলোড ফাইলের volume-এর জন্য প্রতিদিনের সময়সূচি দিন।

> 💡 চলমান ডাটাবেসের ফাইল কপি সবসময় নিখুঁত হয় না। ক্লায়েন্টের গুরুত্বপূর্ণ প্রজেক্টে [৩ সার্ভারের টিউটোরিয়ালের](/docker/three-server) `pg_dump` স্ক্রিপ্টও চালু রাখুন, আর মাসে একবার রিস্টোর করে পরীক্ষা করুন।
>
> 💡 ক্লায়েন্টের প্রজেক্টে `dev` ব্রাঞ্চে কাজ করে টেস্ট করুন, তারপর `main`-এ merge করুন।

---

## Dokploy মেনু গাইড

এই অংশে Dokploy-র প্রায় সব মেনু আছে: কোনটা কী, কখন লাগবে, আর কীভাবে ব্যবহার করবেন। ভার্সনভেদে কোনো মেনুর নাম বা জায়গা সামান্য আলাদা হতে পারে।

**গঠনটা মনে রাখুন:**

```text
Project (myshop)
 └── Service (Compose / Application / Database)
      └── Containers (web, db, redis)
```

### এক নজরে সব মেনু

| মেনু | কী আছে | কতটা লাগবে |
| --- | --- | --- |
| **Home / Dashboard** | প্রজেক্ট, সার্ভিস আর সাম্প্রতিক ডিপ্লয়ের সারাংশ | প্রতিদিন |
| **Projects** | সব প্রজেক্ট আর তাদের সার্ভিস | প্রতিদিন — ৯০% কাজ |
| **Monitoring** | সার্ভারের CPU, RAM, ডিস্ক, নেটওয়ার্ক | প্রায়ই |
| **Schedules** | নির্দিষ্ট সময়ে নিজে থেকে কমান্ড চালানো (cron) | দরকার হলে |
| **Requests** | সাইটে কে কখন কোন পেজে ঢুকছে | মাঝে মাঝে |
| **Docker** | সার্ভারের সব container, image, volume | সমস্যা খুঁজতে |
| **Swarm** | একাধিক সার্ভার একসাথে জোড়া (cluster) | শুরুতে লাগবে না |
| **Traefik File System** | Traefik-এর কনফিগ ফাইল | হাত দেবেন না |
| **Settings → Web Server** | প্যানেলের ডোমেইন, সার্ভার আর Traefik রিস্টার্ট, জায়গা খালি করা, আপডেট | মাঝে মাঝে |
| **Settings → Profile** | ইমেইল, পাসওয়ার্ড, 2FA, API key | একবার |
| **Settings → Users** | টিমের সদস্য আর অনুমতি | দরকার হলে |
| **Settings → Notifications** | ইমেইল, Telegram ইত্যাদি | একবার |
| **Settings → Git Providers** | GitHub, GitLab | একবার |
| **Settings → SSH Keys** | চাবি — রিমোট সার্ভার আর Git-এর জন্য | দরকার হলে |
| **Settings → S3 Destinations** | ব্যাকআপের জায়গা | একবার |
| **Settings → Remote Servers** | অন্য VPS যোগ করা | একাধিক সার্ভার হলে |
| **Settings → Registry** | Docker image রাখার প্রাইভেট জায়গা | শুরুতে লাগবে না |
| **Settings → Certificates** | নিজের কেনা SSL সার্টিফিকেট আপলোড | খুব কম |
| **Settings → Audit Logs / Custom Roles** | কে কী করেছে / নিজের রোল | পেইড ভার্সনে |

### Monitoring

সার্ভার কতটা চাপের মধ্যে আছে তা দেখার জায়গা।

- **বাম মেনুর Monitoring:** পুরো সার্ভারের CPU, RAM, ডিস্ক আর নেটওয়ার্ক — এখন আর সময়ের সাথে গ্রাফে।
- **সার্ভিসের ভেতরের Monitoring ট্যাব:** শুধু ওই প্রজেক্টের container কত RAM আর CPU নিচ্ছে।

**কীভাবে পড়বেন:**

| যা দেখছেন | মানে | কী করবেন |
| --- | --- | --- |
| RAM সবসময় ৮০–৯০%-এর ওপরে | সার্ভার ছোট হয়ে গেছে | বড় সার্ভার নিন বা প্রজেক্ট অন্য সার্ভারে সরান |
| ডিস্ক ৮০%-এর ওপরে | পুরনো image বা লগ জমেছে | Web Server → Space থেকে cleanup চালান |
| এক প্রজেক্টের RAM বাড়তেই থাকে | কোডে memory leak হতে পারে | Logs দেখুন, AI-কে দিয়ে পরীক্ষা করান |
| ডিপ্লয়ের সময় CPU ১০০% | build চলছে — স্বাভাবিক | কিছু করার নেই |

### Schedules (নির্দিষ্ট সময়ে কাজ)

যে কাজ প্রতিদিন বা প্রতি ঘণ্টায় নিজে থেকে চালাতে চান — Linux-এর cron-এর মতো। প্রতিটা চালানোর লগও রাখা হয়।

**চার ধরনের Schedule:**

| ধরন | কোথায় চলে | উদাহরণ |
| --- | --- | --- |
| Application | একটা অ্যাপের container-এর ভেতরে | — |
| Compose | Compose-এর কোনো সার্ভিসের (যেমন `web`) ভেতরে | Django-র পুরনো session মোছা |
| Server | রিমোট সার্ভারের ওপর সরাসরি | সার্ভারে কোনো স্ক্রিপ্ট চালানো |
| Dokploy Server | Dokploy-র নিজের container-এ | পুরনো Docker image মোছা |

**উদাহরণ: প্রতিদিন রাত ৩টায় Django-র পুরনো session মোছা**

1. প্রজেক্ট → সার্ভিস খুলুন → **Schedules** ট্যাব → **Add Schedule**।
2. ঘরগুলো এভাবে ভরুন:

| ঘর | মান |
| --- | --- |
| Name | `clear-sessions` |
| Service | `web` |
| Cron | `0 3 * * *` |
| Command | `python manage.py clearsessions` |

3. Save করে **Run** চেপে একবার হাতে চালিয়ে দেখুন। লগে কোনো এরর না থাকলে ঠিক আছে।

**cron লেখার সহজ নিয়ম** (মিনিট ঘণ্টা দিন মাস সপ্তাহের-দিন):

| cron | মানে |
| --- | --- |
| `0 3 * * *` | প্রতিদিন রাত ৩টায় |
| `*/15 * * * *` | প্রতি ১৫ মিনিটে |
| `0 * * * *` | প্রতি ঘণ্টায় |
| `0 9 * * 1` | প্রতি সোমবার সকাল ৯টায় |
| `0 2 1 * *` | প্রতি মাসের ১ তারিখ রাত ২টায় |

> 🪤 সার্ভারের সময় UTC হলে বাংলাদেশের সময়ের চেয়ে ৬ ঘণ্টা পিছিয়ে থাকে। ধাপ ২-এ `timedatectl` দিয়ে Asia/Dhaka সেট করে থাকলে চিন্তা নেই, তবে Schedule-এ timezone অপশন থাকলে সেখানেও দেখে নিন।

### Requests

সাইটে আসা রিকোয়েস্টের হিসাব: কোন ঠিকানা, কোন স্ট্যাটাস (200, 404, 500), কত সময় লাগল।

- প্রথমবার এখানে request logging চালু করতে হয়।
- কাজে লাগে যখন: সাইট ধীর মনে হচ্ছে, কোন পেজে 500 এরর আসছে খুঁজছেন, বা কেউ অস্বাভাবিক অনেক রিকোয়েস্ট পাঠাচ্ছে।
- লগ সময়ের সাথে বড় হয়। Web Server সেটিংসে এর cleanup-এর সময়সূচি দেওয়া যায় — চালু রাখুন।

### Docker

সার্ভারে যা চলছে তার সরাসরি তালিকা — Dokploy-র বাইরে বানানো container সহ।

- **Containers:** প্রতিটার লগ, টার্মিনাল আর কনফিগ। `createsuperuser`-এর মতো কমান্ড এখান থেকেই টার্মিনাল খুলে চালাতে পারেন।
- **Images / Volumes:** কী কী জমে আছে।

> ⚠️ এখান থেকে volume মুছলে ডেটা চিরতরে চলে যায়।

### Settings → Web Server

Dokploy যে মেশিনে বসানো, তার রক্ষণাবেক্ষণ। ডোমেইন ছাড়াও তিনটা মেনু থাকে:

| মেনু | যা আছে | কখন |
| --- | --- | --- |
| **Server** | Reload (Dokploy রিস্টার্ট), Terminal (সার্ভারের শেল), View Logs | প্যানেল অদ্ভুত আচরণ করলে |
| **Traefik** | Reload, View Logs | ডোমেইন বা HTTPS কাজ না করলে |
| **Space** | পুরনো image, volume, build cache মোছা | ডিস্ক ভরে গেলে |

এখানেই **Dokploy-র আপডেট** অপশন। আপডেটের আগে Dokploy-র নিজের ব্যাকআপ (ধাপ ৯) হয়েছে কিনা দেখে নিন।

### Settings → Profile

ইমেইল, পাসওয়ার্ড, ছবি, **2FA**, আর **API key**। API key দিয়ে Jenkins বা স্ক্রিপ্ট থেকে Dokploy চালানো যায় — দরকার না হলে বানাবেন না, আর বানালে কাউকে দেখাবেন না।

### Settings → SSH Keys

Dokploy-র চাবির আলমারি। তিন জায়গায় লাগে:

| কাজ | কীভাবে |
| --- | --- |
| **রিমোট সার্ভার যোগ** | এখানে key বানিয়ে public key নতুন সার্ভারে বসান — বিস্তারিত [৩ সার্ভারের টিউটোরিয়ালে](/docker/three-server) |
| **GitHub App ছাড়া Git** | এখানে key বানিয়ে GitHub রিপোর Deploy keys-এ বসান, আর রিপোর SSH URL (`git@github.com:...`) ব্যবহার করুন |
| **Web Server-এর Terminal** | সার্ভারের শেল খুলতে key লাগতে পারে |

**key বানানো:** **Settings → SSH Keys → Create** → নাম দিন → **Generate** → public key কপি করে যেখানে দরকার বসান। private key কখনো কাউকে দেবেন না।

### Settings → Registry

Docker image রাখার প্রাইভেট জায়গা (Docker Hub, GitHub Container Registry ইত্যাদি)। লাগে শুধু তখন, যখন আলাদা build server ব্যবহার করবেন বা প্রাইভেট image থেকে ডিপ্লয় করবেন। এই টিউটোরিয়ালের পদ্ধতিতে লাগবে না।

### Settings → Certificates

নিজের কেনা SSL সার্টিফিকেট আপলোড করার জায়গা। সাধারণত লাগে না — Let's Encrypt নিজেই ফ্রি সার্টিফিকেট দেয় আর নিজেই নবায়ন করে।

### Swarm আর Traefik File System

- **Swarm:** অনেকগুলো সার্ভারকে এক cluster বানানো। শুরুতে লাগবে না; একাধিক সার্ভারের জন্য Remote Servers পদ্ধতিই সহজ।
- **Traefik File System:** Traefik-এর কাঁচা কনফিগ ফাইল। ভুল এডিট করলে সব সাইট বন্ধ হয়ে যেতে পারে — না জেনে হাত দেবেন না।

### একটা সার্ভিসের ভেতরের ট্যাব

| ট্যাব | কাজ |
| --- | --- |
| **General** | Deploy, Reload, Stop, Start, সোর্স (GitHub ইত্যাদি), Autodeploy |
| **Environment** | পাসওয়ার্ড আর সেটিং — বদলানোর পর আবার **Deploy** |
| **Domains** | ডোমেইন, পোর্ট, HTTPS |
| **Deployments** | build-এর ইতিহাস আর লগ — ডিপ্লয় ফেল করলে প্রথমে এখানে |
| **Logs** | container বেছে লাইভ লগ — অ্যাপ ক্র্যাশ করলে এখানে |
| **Monitoring** | এই সার্ভিসের RAM আর CPU |
| **Schedules** | এই সার্ভিসের ভেতরে নির্দিষ্ট সময়ে কমান্ড |
| **Volume Backups** | ডাটাবেস আর আপলোড ফাইলের ব্যাকআপ |
| **Advanced** | volume, রিসোর্স লিমিট, compose এডিট — না বুঝে বদলাবেন না |

### টার্মিনাল থেকে container দেখা

```bash
sudo docker ps                                  # সব চলমান container
sudo docker logs -f --tail 100 CONTAINER_NAME   # লাইভ লগ (বের হতে Ctrl+C)
sudo docker restart CONTAINER_NAME              # রিস্টার্ট
sudo docker stats                               # কে কত RAM নিচ্ছে
```

> ⚠️ `sudo docker volume rm` বা `docker compose down -v` চালালে ডেটা চিরতরে মুছে যায়।

---

## কিছু ভাঙলে

**কোথায় দেখবেন:** **Deployments** ট্যাব (build ফেল করলে), তারপর **Logs → web** (অ্যাপ ক্র্যাশ করলে)। নোটিফিকেশন চালু থাকলে ফেল হওয়ার খবর ইমেইল বা Telegram-এই পাবেন।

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
| প্যানেল বা সাইটে "Not secure" | DNS এখনো আসেনি, বা Cloudflare-এর কমলা মেঘ চালু |
| `404 page not found` | Domains-এ Service `web` বা Port `8000` ভুল, অথবা DNS ভুল |
| `Bad Gateway` | অ্যাপ ক্র্যাশ করছে (Logs দেখুন) |
| `Bad Request (400)` | `ALLOWED_HOSTS`-এ ডোমেইন নেই |
| অ্যাডমিন লগইনে `CSRF failed` | `CSRF_TRUSTED_ORIGINS`-এ `https://` নেই |
| Build `Killed` | RAM শেষ — swap আছে কিনা দেখুন |
| রিপো তালিকায় নেই | GitHub App-কে ওই রিপোর অনুমতি দেওয়া হয়নি |
| টেস্ট ইমেইল আসে না | Gmail-এ সাধারণ পাসওয়ার্ড দেওয়া হয়েছে, App Password নয় |
| Environment বদলালাম, কিছু হলো না | Save-এর পর **Deploy** চাপা হয়নি |
| প্যানেলে ঢুকতে পারছি না | পোর্ট 3000 বন্ধ কিন্তু ডোমেইন কাজ করছে না — ধাপ ৫-এর কমান্ড |
| `permission denied` (টার্মিনালে) | কমান্ডের শুরুতে `sudo` দেওয়া হয়নি |

---

## বোনাস: Chatwoot (কোড ছাড়া)

1. DNS-এ `chat.mybiz.com` → `203.0.113.10`।
2. প্রজেক্ট → **Create Service → Template** → `chatwoot` → **Create**।
3. **Domains:** `chat.mybiz.com`, Service rails (যেমন `chatwoot-rails`), Port `3000`, HTTPS চালু।
4. **Environment:** `FRONTEND_URL` থাকলে `https://chat.mybiz.com` করুন। এজেন্টদের আমন্ত্রণ আর পাসওয়ার্ড রিসেটের ইমেইলের জন্য এখানেই SMTP তথ্য দিন (ধাপ ৭-এর মতো একই Gmail বা অন্য SMTP)।
5. **Deploy** → ৫ মিনিট অপেক্ষা → `https://chat.mybiz.com` খুলে অ্যাডমিন অ্যাকাউন্ট বানান।

---

## মনে রাখার সূত্র

**ইনস্টল → প্রাথমিক সেটআপ (ডোমেইন, 2FA, নোটিফিকেশন, GitHub, S3) → AI দিয়ে Docker ফাইল → পুশ → Environment, Domain, Deploy → এরপর শুধু পুশ। সমস্যা হলে Logs।**

একাধিক সার্ভার আর বিস্তারিত ব্যাকআপ দরকার হলে পরের টিউটোরিয়াল: [৩ সার্ভারে প্র্যাক্টিক্যাল ডিপ্লয়](/docker/three-server)।
