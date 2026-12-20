---
title: "পর্ব ৮: ব্যাকআপ"
description: প্রতিটা ডিপ্লয় সার্ভারে প্রতিদিন Postgres dump নিয়ে S3-এ পাঠানো, আর রিস্টোর পরীক্ষা।
icon: DatabaseBackup
---

এটা বাদ দিলে একদিন বিপদে পড়বেন। নিচের কাজ প্রতিটা ডিপ্লয় সার্ভারে (VPS-2, VPS-3) করুন।

## ৮.১ S3-এর জন্য rclone

AWS-এ একটা IAM ইউজার বানান যার শুধু একটা bucket (`mybiz-backups`)-এ লেখার অনুমতি আছে। তারপর:

```bash
sudo apt install -y rclone
sudo rclone config
# n → name: s3backup → Storage: s3 → provider: AWS → access key/secret দিন → region দিন
```

## ৮.২ স্ক্রিপ্ট

```bash
sudo mkdir -p /opt/backup/files
sudo nano /opt/backup/pg_backup.sh
```

ভেতরে পেস্ট করুন:

```bash
#!/bin/bash
set -e
BACKUP_DIR=/opt/backup/files
DATE=$(date +%F_%H%M)
mkdir -p "$BACKUP_DIR"

# এই সার্ভারের সব Postgres container খুঁজে dump করা
for c in $(docker ps --format '{{.Names}}' | grep -E -- '-db-1$'); do
  docker exec "$c" sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' \
    | gzip > "$BACKUP_DIR/${c}_${DATE}.sql.gz"
done

# ৭ দিনের পুরনো লোকাল ফাইল মুছে ফেলা
find "$BACKUP_DIR" -name '*.sql.gz' -mtime +7 -delete

# S3-এ পাঠানো
rclone copy "$BACKUP_DIR" "s3backup:mybiz-backups/$(hostname)/"
```

চালু করা:

```bash
sudo chmod +x /opt/backup/pg_backup.sh
sudo /opt/backup/pg_backup.sh            # একবার হাতে চালিয়ে দেখুন
ls -lh /opt/backup/files                 # .sql.gz ফাইল দেখা যাচ্ছে কিনা
sudo crontab -e
```

cron-এ এই লাইন যোগ করুন (প্রতিদিন রাত ২টায়):

```text
0 2 * * * /opt/backup/pg_backup.sh >> /var/log/pg_backup.log 2>&1
```

> 💡 `sudo crontab -e` দিলে স্ক্রিপ্ট root হিসেবে চলে, তাই স্ক্রিপ্টের ভেতরের `docker` কমান্ডে `sudo` লাগে না। শুধু `crontab -e` দিলে আপনার ইউজারের cron-এ যায়, সেখানে docker অনুমতি পায় না।

## ৮.৩ রিস্টোর পরীক্ষা (মাসে একবার)

```bash
gunzip -c /opt/backup/files/BACKUP_FILE.sql.gz \
  | sudo docker exec -i TEST_DB_CONTAINER psql -U shop -d shop
```

> 🪤 যে ব্যাকআপ কখনো রিস্টোর করে দেখা হয়নি, সেটা আসলে ব্যাকআপ নয়, শুধু আশা।
>
> 🪤 `media` volume-এ ইউজারের আপলোড করা ফাইল থাকে — এগুলোরও ব্যাকআপ লাগে। এগুলো থাকে `/var/lib/docker/volumes/`-এর ভেতরে `...-media/_data` ফোল্ডারে; একই স্ক্রিপ্টে `rclone sync` দিয়ে S3-এ পাঠান।

---

**পরের ধাপ →** [পর্ব ৯: সমস্যা ও সমাধান + চেকলিস্ট](/docs/docker/practical/troubleshooting)
