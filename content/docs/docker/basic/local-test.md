---
title: "ধাপ ৩: নিজের কম্পিউটারে টেস্ট"
description: "docker-compose.dev.yml দিয়ে লোকালি চালিয়ে দেখা অ্যাপ আর ডাটাবেস কাজ করছে কিনা।"
icon: Laptop
---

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

**পরের ধাপ →** [ধাপ ৪: GitHub-এ পুশ](/docs/docker/basic/github-push)
