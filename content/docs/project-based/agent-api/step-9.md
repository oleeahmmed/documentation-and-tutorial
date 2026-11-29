---
title: "ধাপ ৯ — Celery টাস্ক"
description: "job_id নিয়ে ডাটাবেস থেকে জব তুলে CrewAI চালাও, সফল/ব্যর্থ সব অবস্থায় স্ট্যাটাস সেভ করো।"
icon: Play
---

## লক্ষ্য

Celery worker-এর ভেতরে `run_research_crew` চালানো এবং জবের অবস্থা ডাটাবেসে আপডেট করা।

`agents_app/tasks.py`:

```python
from celery import shared_task
from celery.exceptions import SoftTimeLimitExceeded
from django.utils import timezone

from crew_core.research_crew import run_research_crew
from .models import AgentJob


@shared_task
def execute_crew_task(job_id):
    try:
        job = AgentJob.objects.get(job_id=job_id)
    except AgentJob.DoesNotExist:
        return

    job.status = 'RUNNING'
    job.save(update_fields=['status'])

    try:
        job.result = run_research_crew(job.topic)
        job.status = 'COMPLETED'
    except SoftTimeLimitExceeded:
        job.error = 'নির্ধারিত সময়ের মধ্যে কাজ শেষ হয়নি।'
        job.status = 'FAILED'
    except Exception as e:
        job.error = str(e)
        job.status = 'FAILED'
    finally:
        job.finished_at = timezone.now()
        job.save()
```

## ব্যাখ্যা

- টাস্কে শুধু `job_id` (স্ট্রিং) পাঠানো হয়, পুরো অবজেক্ট নয়। Celery মেসেজে সবসময় সহজ ডেটা পাঠানো ভালো।
- ডাটাবেস থেকে জব তুলে `RUNNING` করা হয়, ফলে ক্লায়েন্ট পোলিং করলে বুঝতে পারে কাজ চলছে।
- যেকোনো ব্যর্থতায় `FAILED` ও `error` সেভ হয়, তাই ক্লায়েন্ট কখনো অনন্তকাল অপেক্ষা করবে না।
- `finally` ব্লকে সময় রেকর্ড করা হয় সফল বা ব্যর্থ — দুই ক্ষেত্রেই।

## চেকপয়েন্ট (Django shell থেকে সরাসরি পরীক্ষা)

এক টার্মিনালে Celery worker চালু রাখো (`celery -A config worker --loglevel=info`), অন্যটিতে:

```bash
python manage.py shell
```

```python
from agents_app.models import AgentJob
from agents_app.tasks import execute_crew_task

job = AgentJob.objects.create(topic='বাংলাদেশে ই-কমার্সের ভবিষ্যৎ')
execute_crew_task.delay(str(job.job_id))
```

worker টার্মিনালে টাস্ক রিসিভ হবে। ১-২ মিনিট পর শেলে `job.refresh_from_db(); print(job.status)` দিলে `COMPLETED` দেখা উচিত।

## সমস্যা হলে

| সমস্যা | কারণ | সমাধান |
| --- | --- | --- |
| টাস্ক রিসিভ হচ্ছে না | worker বা Redis বন্ধ | দুটোই চালু আছে কি না দেখো |
| `AgentJob.DoesNotExist` | ডাটাবেসে জব নেই বা ভুল `job_id` | জব তৈরি করার পর স্ট্রিং আইডি পাঠাও |
| সবসময় `RUNNING` | LLM কলে আটকে আছে | `CELERY_TASK_TIME_LIMIT` কাজ করছে কি না দেখো |
| `FAILED` + key error | `.env` worker-এ লোড হয়নি | worker যে ফোল্ডার থেকে চলছে সেখানে `.env` আছে কি না দেখো |

## চেকলিস্ট

- [ ] `agents_app/tasks.py` তৈরি
- [ ] worker চালু, shell থেকে `.delay()` কাজ করেছে
- [ ] কিছুক্ষণ পর `job.status == 'COMPLETED'`
- [ ] ব্যর্থ হলে `error` সেভ হচ্ছে

➡️ পরের ধাপ: [ধাপ ১০ — API এন্ডপয়েন্ট ও টেস্ট](/docs/project-based/agent-api/step-10)