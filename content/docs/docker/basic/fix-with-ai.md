---
title: "কিছু ভাঙলে: AI দিয়ে ঠিক করানো"
description: "Deployments আর Logs থেকে এরর নিয়ে AI এডিটরকে দিয়ে সমাধান, আর সবচেয়ে বেশি হওয়া সমস্যা।"
icon: Wrench
---

## কোথায় দেখবেন আর কীভাবে ঠিক করাবেন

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

## সার্ভারে container দেখা (দরকার হলে)

```bash
sudo docker ps                              # সব চলমান container
sudo docker logs -f --tail 100 <নাম>         # লাইভ লগ (বের হতে Ctrl+C)
sudo docker restart <নাম>                    # রিস্টার্ট
sudo docker stats                           # কে কত RAM নিচ্ছে
```

তবে বেশিরভাগ সময় এগুলো লাগবে না। Dokploy-র **Logs** আর **Monitoring** ট্যাবেই সব দেখা যায়।

---

**পরের ধাপ →** [বোনাস: Chatwoot ইনস্টল](/docs/docker/basic/chatwoot)
