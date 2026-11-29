---
title: "ধাপ ১০ — API এন্ডপয়েন্ট ও টেস্ট"
description: "API key সুরক্ষা, start-agent/job-status এন্ডপয়েন্ট, rate limit আর পুরো সিস্টেমের হাতে-কলমে টেস্ট।"
icon: Network
---

## লক্ষ্য

এই API ইন্টারনেটে খোলা থাকবে এবং প্রতিটি কলে তোমার LLM বিল বাড়বে। তাই শুরু থেকেই API key ও rate limit রাখছি।

## ১০.১ `agents_app/permissions.py` (নতুন ফাইল)

```python
import hmac
from django.conf import settings
from rest_framework.permissions import BasePermission


class HasAPIKey(BasePermission):
    message = 'Invalid or missing API key.'

    def has_permission(self, request, view):
        expected = settings.AGENT_API_KEY
        provided = request.headers.get('X-API-Key', '')
        return bool(expected) and hmac.compare_digest(provided, expected)
```

## ১০.২ `agents_app/views.py`

```python
from django.db import transaction
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import AgentJob
from .permissions import HasAPIKey
from .tasks import execute_crew_task


class StartAgentView(APIView):
    permission_classes = [HasAPIKey]

    def post(self, request):
        topic = str(request.data.get('topic', '')).strip()
        if not topic:
            return Response({'error': 'topic is required'}, status=status.HTTP_400_BAD_REQUEST)
        if len(topic) > 200:
            return Response({'error': 'topic must be 200 characters or fewer'}, status=status.HTTP_400_BAD_REQUEST)

        job = AgentJob.objects.create(topic=topic)

        # ডাটাবেসে কমিট হওয়ার পরেই টাস্ক পাঠানো হয়, যাতে ওয়ার্কার জব খুঁজে পায়
        transaction.on_commit(lambda: execute_crew_task.delay(str(job.job_id)))

        return Response(
            {'job_id': str(job.job_id), 'status': job.status},
            status=status.HTTP_202_ACCEPTED,
        )


class JobStatusView(APIView):
    permission_classes = [HasAPIKey]

    def get(self, request, job_id):
        try:
            job = AgentJob.objects.get(job_id=job_id)
        except AgentJob.DoesNotExist:
            return Response({'error': 'Job not found'}, status=status.HTTP_404_NOT_FOUND)

        return Response({
            'job_id': str(job.job_id),
            'topic': job.topic,
            'status': job.status,
            'result': job.result,
            'error': job.error,
            'created_at': job.created_at,
            'finished_at': job.finished_at,
        })
```

## ১০.৩ `agents_app/urls.py` (নতুন ফাইল)

```python
from django.urls import path
from .views import StartAgentView, JobStatusView

urlpatterns = [
    path('start-agent/', StartAgentView.as_view()),
    path('job-status/<uuid:job_id>/', JobStatusView.as_view()),
]
```

## ১০.৪ `config/urls.py`

```python
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('agents_app.urls')),
]
```

## ১০.৫ Rate Limit (`settings.py`-র শেষে)

```python
REST_FRAMEWORK = {
    'DEFAULT_THROTTLE_CLASSES': ['rest_framework.throttling.AnonRateThrottle'],
    'DEFAULT_THROTTLE_RATES': {'anon': '30/hour'},
}
```

এতে একই IP থেকে ঘণ্টায় ৩০টির বেশি রিকোয়েস্ট ব্লক হবে। সংখ্যাটি নিজের প্রয়োজনমতো বদলাও।

## ১০.৬ সম্পূর্ণ সিস্টেম টেস্ট

তিনটি আলাদা টার্মিনাল খোলো (প্রতিটিতে `source venv/bin/activate` করে):

```bash
# টার্মিনাল ১: Redis চালু আছে কিনা দেখো
redis-cli ping

# টার্মিনাল ২: Celery ওয়ার্কার
celery -A config worker --loglevel=info

# টার্মিনাল ৩: Django সার্ভার
python manage.py runserver
```

চতুর্থ টার্মিনালে কাজ শুরু করো (তোমার `.env`-এর `AGENT_API_KEY` বসাও):

```bash
curl -X POST http://127.0.0.1:8000/api/start-agent/ -H "Content-Type: application/json" -H "X-API-Key: আপনার-গোপন-এপিআই-কী" -d '{"topic": "AI Trends 2026"}'
```

উত্তর আসবে `{"job_id": "a1b2c3...", "status": "PENDING"}`। এবার ওই `job_id` দিয়ে রেজাল্ট দেখো:

```bash
curl http://127.0.0.1:8000/api/job-status/আপনার-জব-আইডি/ -H "X-API-Key: আপনার-গোপন-এপিআই-কী"
```

প্রথমে `RUNNING`, ১-২ মিনিট পর `COMPLETED` ও `result`-এ পূর্ণ রিপোর্ট পাবে। API key ছাড়া কল করলে `403` পাওয়া উচিত — সেটিও একবার পরীক্ষা করে দেখো।

## চেকপয়েন্ট

**পর্ব ২ শেষ** — লোকাল মেশিনে সম্পূর্ণ সিস্টেম চলছে। এবার এটি সার্ভারে তোলার পালা।

## সমস্যা হলে

| সমস্যা | কারণ | সমাধান |
| --- | --- | --- |
| `403` সব কলে | `X-API-Key` ভুল বা `AGENT_API_KEY` খালি | `.env` ও header মিলাও |
| `404` status-এ | `job_id` ভুল | POST-এর উত্তরের `job_id` ব্যবহার করো |
| জব `PENDING`-তে আটকে | worker/Redis বন্ধ | `redis-cli ping` আর worker টার্মিনাল দেখো |
| `topic is required` | JSON body ভুল | `-d '{"topic": "..."}'` ঠিক করে দাও |

## চেকলিস্ট

- [ ] `HasAPIKey` কাজ করছে (key ছাড়া 403)
- [ ] POST `job_id` ফেরত দিচ্ছে
- [ ] status শেষে `COMPLETED` ও `result` দিচ্ছে
- [ ] rate limit সেট করা

➡️ পরের ধাপ: [ধাপ ১১ — VPS প্রস্তুতি](/docs/project-based/agent-api/step-11)