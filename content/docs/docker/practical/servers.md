---
title: "পর্ব ২: VPS, DNS, ফায়ারওয়াল আর প্রস্তুতি"
description: তিনটা VPS কেনা, ডোমেইন ঠিক সার্ভারে পাঠানো, ফায়ারওয়াল, আপডেট আর swap।
icon: Server
---

## ২.১ তিনটা VPS

তিনটাতেই **Ubuntu 24.04**, একদম নতুন আর খালি। অন্য কিছু ইনস্টল করবেন না।

| VPS | নাম | IP | RAM |
| --- | --- | --- | --- |
| VPS-1 | অফিস | 203.0.113.10 | 2 GB |
| VPS-2 | Server-1 | 203.0.113.20 | 4 GB |
| VPS-3 | Server-2 | 203.0.113.30 | 4 GB |

## ২.২ DNS: ঠিকানা কোন বাড়িতে যাবে

**অ্যাপ যে সার্ভারে চলে, ডোমেইন সেই সার্ভারের IP-তে যাবে। অফিসের IP-তে নয়।**

| ডোমেইন | A রেকর্ড |
| --- | --- |
| `panel.mybiz.com` | 203.0.113.10 (অফিস) |
| `shop.mybiz.com` | 203.0.113.20 (Server-1) |
| `school.mybiz.com` | 203.0.113.20 (Server-1) |
| `travel.mybiz.com` | 203.0.113.30 (Server-2) |
| `restaurant.mybiz.com` | 203.0.113.30 (Server-2) |

ভাবুন এভাবে: অফিসের ঠিকানায় চিঠি পাঠালে কেউ রান্নাঘরের খাবার পায় না। খাবারের অর্ডার সরাসরি রান্নাঘরে যায়।

যাচাই করুন:

```bash
ping shop.mybiz.com      # 203.0.113.20 দেখানো উচিত
```

> 🪤 DNS সঠিক IP-তে না গেলে Let's Encrypt সার্টিফিকেট দেয় না, ফলে সাইটে "Not secure" দেখায়। DNS বদলানোর পর কয়েক মিনিট থেকে কয়েক ঘণ্টা লাগতে পারে।
>
> 🪤 Cloudflare ব্যবহার করলে শুরুতে ধূসর মেঘ (DNS only) রাখুন। সার্টিফিকেট পাওয়ার পর কমলা মেঘ চালু করতে পারেন, তখন SSL মোড রাখবেন "Full (strict)"।

## ২.৩ ফায়ারওয়াল (AWS Security Group বা VPS কোম্পানির ক্লাউড ফায়ারওয়াল)

| VPS | 22 (SSH) | 80, 443 | 3000 |
| --- | --- | --- | --- |
| VPS-1 অফিস | আপনার IP | সবার জন্য | আপনার IP, পরে বন্ধ |
| VPS-2 Server-1 | আপনার IP **+ 203.0.113.10** | সবার জন্য | বন্ধ |
| VPS-3 Server-2 | আপনার IP **+ 203.0.113.10** | সবার জন্য | বন্ধ |

> 🪤 Server-1 আর Server-2-এ অফিসের IP থেকে SSH খোলা না রাখলে Dokploy ঢুকতে পারবে না, "Setup Server" ব্যর্থ হবে।
>
> 🪤 Docker নিজে iptables বদলায়, তাই সার্ভারের ভেতরের UFW-এর ওপর ভরসা করবেন না। আসল ফায়ারওয়াল হলো ক্লাউড প্রোভাইডারেরটা।

## ২.৪ সব সার্ভারে (VPS-1, 2, 3)

```bash
ssh -i key.pem ubuntu@203.0.113.10        # প্রতিটা সার্ভারে নিজের IP দিয়ে

sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git nano
sudo timedatectl set-timezone Asia/Dhaka
```

## ২.৫ শুধু VPS-2 আর VPS-3-এ: Swap

Docker image build হয় অ্যাপ যে সার্ভারে চলবে সেখানেই। Build-এর সময় RAM হঠাৎ বেড়ে গেলে সার্ভার প্রসেস মেরে ফেলে (`exit code 137` বা "Killed")। Swap এটা ঠেকায়:

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h      # Swap: 2.0Gi দেখাবে
```

> 🪤 ফাইলে লেখার সময় `sudo echo "x" >> /etc/fstab` কাজ করে না। লিখতে হয় `echo "x" | sudo tee -a /etc/fstab`।

## ২.৬ শেল bash কিনা

Dokploy bash ধরে নিয়ে বানানো। Ubuntu-তে root-এর শেল এমনিতেই bash। যাচাই:

```bash
sudo getent passwd root | cut -d: -f7     # /bin/bash দেখাবে
```

---

**পরের ধাপ →** [পর্ব ৩: অফিসে Dokploy](/docs/docker/practical/office-dokploy)
