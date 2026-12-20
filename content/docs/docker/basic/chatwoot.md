---
title: "বোনাস: Chatwoot ইনস্টল"
description: "Dokploy-র Template দিয়ে কোনো কোড ছাড়াই Chatwoot চালু করা।"
icon: MessagesSquare
---

1. DNS-এ `chat.mybiz.com` → `203.0.113.10`।
2. Dokploy → প্রজেক্ট → **Create Service → Template** → `chatwoot` সার্চ করে → **Create**।
3. **Domains**: `chat.mybiz.com`, Service rails (যেমন `chatwoot-rails`), Port `3000`, HTTPS চালু।
4. **Environment**: `FRONTEND_URL` থাকলে সেটা `https://chat.mybiz.com` করুন।
5. **Deploy** চাপুন, ৫ মিনিটের মতো অপেক্ষা করুন, তারপর `https://chat.mybiz.com` খুলে অ্যাডমিন অ্যাকাউন্ট বানান।

---

**পুরো সারাংশ →** [Dokploy Basic শুরুর পাতা](/docs/docker/basic)
