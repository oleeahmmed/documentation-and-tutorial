---
title: "তিন সার্ভারের নিরাপত্তা কঠিন করা"
description: "AWS Security Group, UFW, Swap, fail2ban এবং unattended-upgrades দিয়ে তিনটি সার্ভারকে ধারাবাহিকভাবে সুরক্ষিত করার বাস্তব গাইড।"
icon: ShieldCheck
---

এই গাইডে তিনটি সার্ভারকে নিরাপদ করার কাজ ধাপে ধাপে দেখানো হয়েছে:

| সার্ভার | রোল | Public IP (উদাহরণ) | Private IP (উদাহরণ) |
| --- | --- | --- | --- |
| Server 1 | Dokploy host | `18.60.112.10` | `10.0.1.5` |
| Server 2 | Django + React deploy target | `13.233.98.44` | `10.0.1.6` |
| Server 3 | Hostinger VPS | `195.35.14.77` | Hostinger-এ সাধারণত নেই |

উদাহরণে আমার অফিস/বাসার Public IP ধরা হয়েছে `103.197.45.12`। এটি শুধু demo। নিজের আসল IP বসিয়ে নেবেন।

> ⚠️ `103.197.45.12`-এর বদলে নিজের Public IP দিন। ভুল IP দিলে নিজের SSH connection আটকে যেতে পারে। আগে কোনো SSH session খুলে রাখলে তা বন্ধ না করে নিয়মগুলো পরীক্ষা করা নিরাপদ।

---

## ১. Security Group: Server 1

AWS Console → **EC2 → Security Groups**-এ `sg-dokploy-host` নামের Group বানান।

| Type | Protocol | Port | Source | উদ্দেশ্য |
| --- | --- | --- | --- | --- |
| SSH | TCP | 22 | `103.197.45.12/32` | শুধু আমার IP থেকে SSH |
| HTTP | TCP | 80 | `0.0.0.0/0` | সবার জন্য ওয়েবসাইট |
| HTTPS | TCP | 443 | `0.0.0.0/0` | সবার জন্য secure ওয়েবসাইট |
| Custom TCP | TCP | 3000 | `103.197.45.12/32` | শুধু আমার IP থেকে Dokploy admin UI |

`/32` মানে ঠিক একটি IP ঠিকানা। তাই `103.197.45.12/32` দিয়ে শুধু সেই IP-কে অনুমতি দেওয়া হয়েছে।

### কেন 3000 পোর্ট সবার জন্য খোলা নেই

ধরুন 3000 পোর্ট সবাই জন্য খুলে রাখা হলো। অটোমেটিক স্ক্যানার সার্ভারের এই পোর্টটি পেয়ে Dokploy login page দেখতে পারে। Weak password থাকলে তারা প্যানেলের নিয়ন্ত্রণ নিতে পারে।

শুধু আমার IP-তে সীমাবদ্ধ রাখলে অন্য কেউ 3000 পোর্টে TCP connection করতে পারবে না। এতে attack surface অনেক কমে যায়।

---

## ২. Security Group: Server 2

AWS Console-এ `sg-app-server` নামের Group বানান।

| Type | Protocol | Port | Source | উদ্দেশ্য |
| --- | --- | --- | --- | --- |
| SSH | TCP | 22 | `103.197.45.12/32` | আমার IP থেকে manual debug |
| SSH | TCP | 22 | `10.0.1.5/32` | Dokploy host-এর private IP |
| HTTP | TCP | 80 | `0.0.0.0/0` | সবার জন্য |
| HTTPS | TCP | 443 | `0.0.0.0/0` | সবার জন্য |

Server 1 ও Server 2 একই AWS VPC-তে থাকলে `10.0.1.5/32` ব্যবহার করা নিরাপদ। এতে Dokploy-এর SSH ট্রাফিক AWS network-এর ভেতরেই থাকে।

> ⚠️ Server 1 ও Server 2 একই VPC-তে না থাকলে Private IP ব্যবহার করা যাবে না। সেক্ষেত্রে Server 1-এর Public IP অথবা VPN/bastion-host-এর নিয়ম ব্যবহার করতে হবে।

---

## ৩. Server 3: Hostinger VPS-এ UFW

Hostinger VPS-এ AWS Security Group নেই। তাই OS-level firewall হিসেবে **UFW** ব্যবহার করা হবে।

```bash
ssh root@195.35.14.77
sudo apt update
sudo apt install ufw -y
```

প্রথমে সব incoming বন্ধ করে outgoing খুলে রাখি:

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
```

তারপর প্রয়োজনীয় নিয়মগুলো যোগ করি:

```bash
sudo ufw allow from 103.197.45.12 to any port 22
sudo ufw allow 80
sudo ufw allow 443
```

শেষে firewall চালু করি:

```bash
sudo ufw enable
sudo ufw status verbose
```

`sudo ufw allow from 103.197.45.12 to any port 22` মানে শুধু আমার IP থেকে SSH permitted।

---

## ৪. Server 1-এর প্রস্তুতি ও Swap

Server 1-এ SSH করি:

```bash
ssh ubuntu@18.60.112.10
sudo apt update && sudo apt upgrade -y
```

### কেন Swap দরকার

RAM শেষ হয়ে গেলে Linux `OOM Killer` চালু করে কোনো প্রসেস বন্ধ করে RAM খালি করতে পারে। Dokploy build বা database-এর প্রসেসও বন্ধ হতে পারে।

2 GB swap যোগ করলে RAM কমে গেলে disk-এর অংশ সাময়িকভাবে memory হিসেবে ব্যবহার করা যায়:

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

যাচাই:

```bash
free -h
```

আউটপুটের `Swap:` row-তে `2.0Gi` দেখা উচিত।

---

## ৫. fail2ban: SSH brute-force আটকানো

অনেক automated bot সার্ভারের 22 পোর্টে বারবার username/password চেষ্টা করে। এটি **brute-force attack**।

লগ দেখতে:

```bash
sudo tail -f /var/log/auth.log
```

উদাহরণ লগ:

```text
Failed password for root from 185.220.101.47 port 51223 ssh2
Failed password for invalid user admin from 185.220.101.47 port 51230 ssh2
```

### fail2ban ইনস্টল

```bash
sudo apt install fail2ban -y
sudo nano /etc/fail2ban/jail.local
```

ফাইলে লিখি:

```ini
[sshd]
enabled = true
port = 22
filter = sshd
logpath = /var/log/auth.log
maxretry = 5
findtime = 600
bantime = 3600
```

- `maxretry = 5`: একই IP থেকে ৫ বার ভুল চেষ্টা
- `findtime = 600`: এই ৫ বার ১০ মিনিটের ভেতরে হতে হবে
- `bantime = 3600`: IP-টি ১ ঘণ্টা ban থাকবে

Service চালু ও restart করি:

```bash
sudo systemctl enable --now fail2ban
sudo systemctl restart fail2ban
```

Status দেখি:

```bash
sudo fail2ban-client status sshd
```

আউটপুটে `Banned IP list`-এ IP দেখা গেলে সে IP firewall-এর মাধ্যমে temporarily blocked।

একটি IP manual unblock করতে:

```bash
sudo fail2ban-client set sshd unbanip 185.220.101.47
```

> ⚠️ নিজের IP ভুলে ban হয়ে গেলে আগে থেকে open SSH session ব্যবহার করে unban করুন। SSH connection বন্ধ হয়ে গেলে cloud provider-এর console/access method দিয়ে ফিরে আসতে হতে পারে।

---

## ৬. unattended-upgrades

Security patch না করলে পুরনো vulnerability দীর্ঘদিন ধরে সার্ভারে থাকতে পারে। Ubuntu-এর `unattended-upgrades` security update নিজে থেকে ইনস্টল করে।

```bash
sudo apt install unattended-upgrades -y
sudo dpkg-reconfigure --priority=low unattended-upgrades
```

প্রশ্নে **Automatically download and install stable updates?**-এর জন্য **Yes** দিন।

Config দেখি:

```bash
sudo nano /etc/apt/apt.conf.d/50unattended-upgrades
```

এই অংশটি active রাখি:

```text
Unattended-Upgrade::Allowed-Origins {
    "${distro_id}:${distro_codename}-security";
};

Unattended-Upgrade::Remove-Unused-Dependencies "true";
Unattended-Upgrade::Automatic-Reboot "false";
```

`Automatic-Reboot "false"` রাখলে security patch ইনস্টল হবে, কিন্তু সার্ভার নিজে reboot করবে না। Kernel patch-এর পর reboot দরকার হলে পরিকল্পিত সময়ে manual reboot করব।

Log দেখা:

```bash
sudo cat /var/log/unattended-upgrades/unattended-upgrades.log
```

---

## ৭. Server 2 ও Server 3-এ একই কাজ

### Server 2

```bash
ssh ubuntu@13.233.98.44
```

Server 2-এ একই swap, fail2ban ও unattended-upgrades setup চালাবেন।

### Server 3

```bash
ssh root@195.35.14.77
```

Server 3-এ swap, fail2ban ও unattended-upgrades চালাবেন। তারপর UFW-এর নিয়মগুলো বসাবেন।

> UFW চালু করার আগে 22 পোর্টের allow rule বসানো জরুরি। না হলে বর্তমান SSH session cut হয়ে যেতে পারে।

---

## ৮. শেষ যাচাই

| সার্ভার | Swap | fail2ban | unattended-upgrades | Firewall |
| --- | --- | --- | --- | --- |
| Server 1 | ✅ | ✅ | ✅ | AWS Security Group |
| Server 2 | ✅ | ✅ | ✅ | AWS Security Group |
| Server 3 | ✅ | ✅ | ✅ | UFW |

প্রতিটা সার্ভারে পরীক্ষা:

```bash
free -h
sudo systemctl status fail2ban
sudo fail2ban-client status sshd
sudo cat /var/log/unattended-upgrades/unattended-upgrades.log
```

Server 3-এর জন্য:

```bash
sudo ufw status verbose
```

সব কনফিগ ঠিক থাকলে তিনটি সার্ভারের মূল attack surface ছোট হবে। এরপরও password ব্যবহার না করে SSH key ও 2FA ব্যবহার করা উচিত।
