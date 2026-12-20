---
title: "ধাপ ৪: GitHub-এ পুশ"
description: "প্রাইভেট রিপো বানিয়ে কোড পুশ করা, .env যেন না যায়।"
icon: GitBranch
---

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

**পরের ধাপ →** [ধাপ ৫: সার্ভারে Dokploy ইনস্টল](/docs/docker/basic/install-dokploy)
