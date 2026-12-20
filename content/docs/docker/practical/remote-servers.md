---
title: "পর্ব ৫: Server-1 আর Server-2 যুক্ত করা"
description: অফিসের SSH চাবি দুই রান্নাঘরে বসানো, Remote Servers-এ যোগ করা আর Setup Server দিয়ে প্রস্তুত করা।
icon: Cable
---

মনে রাখুন: **VPS-2 আর VPS-3-এ Dokploy ইনস্টল করবেন না।** শুধু অফিসের চাবি বসাবেন, বাকিটা Dokploy নিজে করবে।

## ৫.১ অফিসে চাবি বানানো

Dokploy-তে **Settings → SSH Keys → Create** বা **Generate**। নাম দিন `office-key`। Public key কপি করুন, দেখতে এরকম:

```text
ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAA...xyz
```

## ৫.২ রান্নাঘরের দরজায় তালা বসানো

Dokploy রিমোট সার্ভারে `root` হিসেবে ঢোকে, তাই চাবিটা root-এর ফাইলে বসাতে হবে।

**VPS-2-এ:**

```bash
ssh -i key.pem ubuntu@203.0.113.20
sudo mkdir -p /root/.ssh
echo "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAA...xyz" | sudo tee -a /root/.ssh/authorized_keys
sudo chmod 700 /root/.ssh
sudo chmod 600 /root/.ssh/authorized_keys
exit
```

**VPS-3-এও হুবহু একই কাজ** (IP `203.0.113.30`)।

> 💡 AWS root-এর `authorized_keys` ফাইলে নিজের key-এর আগে একটা ব্লক করার লাইন রাখে। আমরা আলাদা লাইনে নতুন key যোগ করছি, তাই এটা কাজ করবে।

## ৫.৩ প্যানেলে সার্ভার যোগ করা

**Settings → Remote Servers → Add Server** (ভার্সনভেদে মেনুর নাম সামান্য আলাদা হতে পারে):

| ঘর | Server-1 | Server-2 |
| --- | --- | --- |
| Name | `server-1` | `server-2` |
| Type | Deploy Server | Deploy Server |
| IP | 203.0.113.20 | 203.0.113.30 |
| Port | 22 | 22 |
| User | root | root |
| SSH Key | office-key | office-key |

## ৫.৪ Setup আর যাচাই

প্রতিটা সার্ভারের পাশের তিন-ডট মেনু থেকে **Setup Server** চাপুন। কয়েক মিনিট লাগবে — Dokploy নিজেই ওখানে Docker, Traefik আর দরকারি টুল বসিয়ে নেয়।

তারপর ভ্যালিডেশন দেখুন — সব সবুজ টিক থাকতে হবে।

> 🪤 Setup ব্যর্থ হলে তিনটা জিনিস দেখুন:
> 1. ফায়ারওয়ালে অফিসের IP (`203.0.113.10`) থেকে পোর্ট 22 খোলা আছে কিনা
> 2. public key `/root/.ssh/authorized_keys`-এ ঠিকমতো বসেছে কিনা: `sudo cat /root/.ssh/authorized_keys`
> 3. SSH পোর্ট 22 ছাড়া অন্য কিছু করা আছে কিনা

## এক অফিস, অনেক রান্নাঘর

পরে নতুন সার্ভার লাগলে একই কাজ: নতুন VPS → চাবি বসানো → Remote Servers-এ যোগ → Setup। নতুন Dokploy ইনস্টল নয়। **ড্যাশবোর্ড একটাই থাকবে, সার্ভার যত খুশি বাড়বে।**

---

**পরের ধাপ →** [পর্ব ৬: চারটা প্রজেক্ট ডিপ্লয়](/docs/docker/practical/deploy-projects)
