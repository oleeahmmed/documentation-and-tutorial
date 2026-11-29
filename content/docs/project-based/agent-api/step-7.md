---
title: "ধাপ ৭ — AgentJob মডেল"
description: "প্রতিটা কাজের অবস্থা ও ফলাফল ডাটাবেসে রাখার মডেল আর অ্যাডমিন প্যানেল তৈরি করো।"
icon: Database
---

## লক্ষ্য

প্রতিটি কাজের অবস্থা ও ফলাফল ডাটাবেসে রাখব, যাতে ক্লায়েন্ট পরে যেকোনো সময় রেজাল্ট নিতে পারে।

`agents_app/models.py`:

```python
import uuid
from django.db import models


class AgentJob(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('RUNNING', 'Running'),
        ('COMPLETED', 'Completed'),
        ('FAILED', 'Failed'),
    ]

    job_id = models.UUIDField(default=uuid.uuid4, editable=False, unique=True)
    topic = models.CharField(max_length=255)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    result = models.TextField(blank=True, default='')
    error = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.topic} [{self.status}]'
```

`agents_app/admin.py` (অ্যাডমিন প্যানেলে জবগুলো দেখার জন্য):

```python
from django.contrib import admin
from .models import AgentJob


@admin.register(AgentJob)
class AgentJobAdmin(admin.ModelAdmin):
    list_display = ('job_id', 'topic', 'status', 'created_at', 'finished_at')
    list_filter = ('status',)
    search_fields = ('topic', 'job_id')
```

## মাইগ্রেশন ও সুপারইউজার

```bash
python manage.py makemigrations agents_app
python manage.py migrate
python manage.py createsuperuser
```

## চেকপয়েন্ট

```bash
python manage.py runserver
```

`http://127.0.0.1:8000/admin/`-এ লগইন করে **Agent jobs** মডেলটি দেখা যাচ্ছে কি না নিশ্চিত করো।

## সমস্যা হলে

| সমস্যা | কারণ | সমাধান |
| --- | --- | --- |
| `No changes detected` | অ্যাপ নাম ভুল | `python manage.py makemigrations agents_app` |
| অ্যাডমিনে মডেল নেই | `admin.py` আপডেট হয়নি | `@admin.register` অংশ ঠিক আছে কি না দেখো |
| `no such table: agents_app_agentjob` | migrate চালানো হয়নি | `python manage.py migrate` |

## চেকলিস্ট

- [ ] `AgentJob` মডেলে `job_id` ও `status` আছে
- [ ] migration সফল
- [ ] অ্যাডমিনে **Agent jobs** দেখা যাচ্ছে

➡️ পরের ধাপ: [ধাপ ৮ — Redis ও Celery](/docs/project-based/agent-api/step-8)