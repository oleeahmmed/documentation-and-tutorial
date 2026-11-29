---
title: "ধাপ ১১ — VPS প্রস্তুতি ও নিরাপত্তা"
description: "Ubuntu VPS-এ deploy ইউজার, SSH key, firewall, swap আর দরকারি প্যাকেজ তৈরি করো।"
icon: ShieldCheck
---

> **পর্ব ৩ — VPS Deploy** শুরু। এখান থেকে সব কাজ সার্ভারে।

## লক্ষ্য

একটা পরিষ্কার Ubuntu সার্ভার নিরাপদভাবে প্রস্তুত করা। প্রোডাকশন স্ট্যাক হবে: **Nginx** (সামনের দরজা) → **Gunicorn** (Django) ← **Redis** → **Celery Worker** (CrewAI), সব **systemd** দিয়ে নিয়ন্ত্রিত, ডাটাবেস **PostgreSQL**।

## ১১.১ VPS কিনুন

Ubuntu 22.04 বা 24.04 নাও। CrewAI-র ডিপেন্ডেন্সি ভারী, তাই **কমপক্ষে 2 GB RAM** (আরামে চালাতে 4 GB) রাখো। কেনার পর একটা IP ঠিকানা ও root পাসওয়ার্ড পাবে।

## ১১.২ প্রথমবার লগইন ও আপডেট

নিজের কম্পিউটারের টার্মিনাল থেকে (`SERVER_IP`-এর জায়গায় তোমার IP):

```bash
ssh root@SERVER_IP
apt update && apt upgrade -y
```

## ১১.৩ সাধারণ ইউজার তৈরি (root দিয়ে সবসময় কাজ করা বিপজ্জনক)

```bash
adduser deploy
usermod -aG sudo deploy
```

নিজের কম্পিউটার থেকে SSH key কপি করো (নতুন টার্মিনালে):

```bash
ssh-copy-id deploy@SERVER_IP
ssh deploy@SERVER_IP
```

পাসওয়ার্ড ছাড়া `deploy` ইউজারে ঢুকতে পারলে পরের ধাপে যাও। এখন থেকে সব কাজ `deploy` ইউজারে।

## ১১.৪ ফায়ারওয়াল

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
sudo ufw status
```

`OpenSSH` অনুমতি দেওয়ার আগে `ufw enable` করো না, নাহলে নিজেই সার্ভার থেকে লক হয়ে যাবে। Redis (6379) ও PostgreSQL (5432) পোর্ট ইচ্ছে করেই খোলা হয়নি।

## ১১.৫ (সুপারিশকৃত) root লগইন ও পাসওয়ার্ড লগইন বন্ধ

আগে নিশ্চিত হও `deploy` ইউজারে key দিয়ে লগইন কাজ করছে। তারপর:

```bash
sudo nano /etc/ssh/sshd_config
```

ফাইলে এই দুটি লাইনের মান বদলাও (বা না থাকলে যোগ করো):

```text
PermitRootLogin no
PasswordAuthentication no
```

```bash
sudo systemctl restart ssh
```

পুরনো সেশন খোলা রেখে নতুন টার্মিনালে আবার লগইন করে দেখো; সব ঠিক থাকলে পুরনো সেশন বন্ধ করো।

## ১১.৬ Swap তৈরি (ছোট RAM-এর সার্ভারে ক্র্যাশ ঠেকাতে)

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h
```

## ১১.৭ দরকারি সফটওয়্যার ইনস্টল

```bash
sudo apt install -y python3-venv python3-dev build-essential libpq-dev git nginx redis-server postgresql postgresql-contrib
python3 --version
```

Python 3.10 থেকে 3.13-এর মধ্যে হলেই CrewAI চলবে (Ubuntu 22.04-এ 3.10, 24.04-এ 3.12)।

## চেকপয়েন্ট

```bash
redis-cli ping
sudo systemctl status postgresql nginx --no-pager
```

Redis `PONG` দেবে এবং PostgreSQL ও Nginx `active` দেখাবে।

## সমস্যা হলে

| সমস্যা | কারণ | সমাধান |
| --- | --- | --- |
| SSH লক আউট | UFW-তে SSH allow করা হয়নি | হোস্টিং প্যানেলের console দিয়ে ঢুকে `ufw allow OpenSSH` |
| `Permission denied` | deploy ইউজারে key যায়নি | `ssh-copy-id deploy@SERVER_IP` আবার |
| `redis-cli` পাওয়া যাচ্ছে না | redis-tools নেই | `sudo apt install redis-tools` |
| মেমোরি শেষ | CrewAI ভারী | swap আছে কি না দেখো; 2 GB-র নিচে সার্ভার নিও না |

## চেকলিস্ট

- [ ] `deploy` ইউজার key দিয়ে লগইন করে
- [ ] UFW-তে 22, 80, 443 খোলা
- [ ] swap চালু (`free -h`-এ Swap)
- [ ] Redis `PONG`, PostgreSQL ও Nginx `active`
- [ ] Python 3.10–3.13

➡️ পরের ধাপ: [ধাপ ১২ — PostgreSQL ও কোড আপলোড](/docs/project-based/agent-api/step-12)