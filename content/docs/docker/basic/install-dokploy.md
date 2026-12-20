---
title: "ধাপ ৫: সার্ভারে Dokploy ইনস্টল"
description: "DNS, ফায়ারওয়াল, swap, Dokploy ইনস্টল, প্যানেলের ডোমেইন আর GitHub সংযোগ।"
icon: Server
---

## ৫.১ সার্ভারের আগে তিনটা কাজ

- **VPS:** Ubuntu 24.04, অন্তত 2 GB RAM (Chatwoot-ও চালাতে চাইলে 4 GB)। ইনস্টলের জন্য পোর্ট 80, 443 আর 3000 খালি থাকতে হবে, যেকোনো একটা ব্যবহৃত থাকলে ইনস্টল ব্যর্থ হয়।
- **DNS:** `panel.mybiz.com` আর `shop.mybiz.com`, দুটোরই A রেকর্ড দিন → `203.0.113.10`। Cloudflare হলে ধূসর মেঘ (DNS only) রাখুন।
- **ফায়ারওয়াল** (AWS-এ Security Group): পোর্ট 22 শুধু আপনার IP থেকে, 80 আর 443 সবার জন্য, 3000 শুধু আপনার IP থেকে।

## ৫.২ সার্ভারে কমান্ড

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

## ৫.৩ প্যানেল সেটআপ

1. ব্রাউজারে `http://203.0.113.10:3000` খুলে **অ্যাডমিন অ্যাকাউন্ট** বানান।
2. **Settings → Web Server** → ডোমেইন `panel.mybiz.com`, HTTPS চালু, Let's Encrypt → Save।
3. `https://panel.mybiz.com` খুলে লগইন করে দেখুন কাজ করছে কিনা।
4. কাজ করলে **Disable Port 3000** চাপুন, তারপর ফায়ারওয়াল থেকেও 3000 মুছে দিন।

প্যানেলে আটকে গেলে পোর্ট আবার খোলার কমান্ড:

```bash
sudo docker service update --publish-add published=3000,target=3000,mode=host dokploy
```

## ৫.৪ GitHub যুক্ত করা (একবারই)

1. **Settings → Git Providers → GitHub**।
2. Create Github App চাপুন, একটা অনন্য নাম দিন, আবার Create Github App চাপুন। এরপর Dokploy-তে ফেরত আসবেন।
3. GitHub-এ অ্যাপটা **Install** করুন → **Only select repositories** → `myshop` টিক দিন।

নতুন রিপো বানালে পরে GitHub-এর **Settings → Applications → Installed GitHub Apps → Configure**-এ গিয়ে যোগ করে নেবেন।

---

**পরের ধাপ →** [ধাপ ৬: Dokploy-তে ডিপ্লয়](/docs/docker/basic/deploy)
