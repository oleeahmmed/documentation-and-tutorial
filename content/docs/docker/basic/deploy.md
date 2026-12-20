---
title: "ধাপ ৬: Dokploy-তে ডিপ্লয়"
description: "Compose সার্ভিস, Environment, Domain আর Deploy — তারপর শুধু git push।"
icon: Rocket
---

1. **Projects → Create Project** → নাম `myshop`।
2. প্রজেক্টের ভেতরে **Create Service → Compose**।
3. **Compose Type: Docker Compose** বেছে নিন, "Stack" **নয়**।
4. **Provider:** GitHub → Repository `myshop` → Branch `main` → Compose Path `./docker-compose.yml` → **Save**।
5. **Environment** ট্যাবে এগুলো দিয়ে Save করুন:

   ```text
   DJANGO_SECRET_KEY=এখানে-লম্বা-র‍্যান্ডম-লেখা
   DEBUG=0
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

6. **Domains** ট্যাব → Add Domain:
   - Host: `shop.mybiz.com`
   - Service: `web`
   - Port: `8000`
   - HTTPS চালু, Certificate: Let's Encrypt
7. **General → Deploy** চাপুন।
8. **Deployments** ট্যাবে build-এর অগ্রগতি দেখুন (প্রথমবার ২ থেকে ৫ মিনিট লাগে)।
9. `https://shop.mybiz.com` খুলুন। "Hello from Docker" দেখালে ডিপ্লয় সফল 🎉

**অ্যাডমিন ইউজার বানানো** (সার্ভারে):

```bash
sudo docker ps --format '{{.Names}}' | grep web
sudo docker exec -it <ওপরের-কমান্ডে-পাওয়া-নাম> python manage.py createsuperuser
```

এরপর `https://shop.mybiz.com/admin` খুলে লগইন করুন।

> 🪤 প্রথম ডিপ্লয়ের পর `DB_PASSWORD` বদলাবেন না। Postgres পাসওয়ার্ড সেট করে শুধু প্রথমবার, পরে বদলালে অ্যাপ আর ডাটাবেসে ঢুকতে পারবে না।

## পরের বার থেকে: শুধু পুশ

সার্ভিসের সেটিংসে **Autodeploy** চালু করে দিন। এরপর রোজকার কাজ মাত্র তিন ধাপ:

```text
AI দিয়ে কোড বদলান
   ↓
git add . && git commit -m "নতুন ফিচার" && git push
   ↓
Dokploy নিজে থেকে নতুন ভার্সন ডিপ্লয় করে (migrate-ও নিজেই চালায়)
```

> 💡 ক্লায়েন্টের প্রজেক্টে `dev` ব্রাঞ্চে কাজ করুন, নিজের কম্পিউটারে টেস্ট করুন, তারপর `main`-এ merge করুন। তাহলে ভুল কোড সরাসরি লাইভ সাইটে যাবে না।

---

**পরের ধাপ →** [ড্যাশবোর্ড আর container চেনা](/docs/docker/basic/dashboard)
