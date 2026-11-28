---
title: "রুমি — ইউনিভার্সাল MCP সার্ভার: স্ক্র্যাচ থেকে কাস্টমার পর্যন্ত"
description: ডেস্কটপের প্রজেক্ট ফোল্ডারে রুমি (WooCommerce MCP সার্ভার) বানানো, নিজে টেস্ট, Claude Desktop-এ কানেক্ট, একই সার্ভার CrewAI-তে ব্যবহার আর কাস্টমারের জন্য .mcpb ইনস্টলার — সব একটানা গল্পে।
icon: PlugZap
---

## গল্পটা এক নজরে

তোমার বন্ধুর একটা WooCommerce দোকান আছে। তুমি চাও Claude-কে জিজ্ঞেস করলেই সে দোকানের আসল তথ্য এনে দেবে — "কোন প্রোডাক্টের স্টক কম?", "আজ কয়টা অর্ডার?"

সমস্যা — Claude আর দোকান **দুই ভাষায়** কথা বলে। Claude বোঝে সাধারণ কথা, দোকান বোঝে শুধু তার টেকনিক্যাল ভাষা (API)। তাই একজন **দোভাষী** দরকার — নাম দিলাম **রুমি**। রুমিকে কয়েকটা নির্দিষ্ট কাজ শেখানো হবে, এর বাইরে সে কিছু বানিয়ে বলবে না। **এই রুমিই MCP Server।**

আর এই টিউটোরিয়ালটা কাল্পনিক নয় — তুমি সত্যিই তোমার **Desktop**-এ `rumi_mcp_server` নামের একটা ফোল্ডার বানাবে, সেখানে ফাইল বানাবে, টেস্ট করবে, আর শেষে একটা সিল করা বাক্স কাস্টমারের হাতে ধরিয়ে দেবে। **প্রতিটা ফাইলের পূর্ণ লোকেশন** পেজে লেখা থাকবে — কোন কোড কোন ফোল্ডারে বসাচ্ছ, নিয়ে কোনো ধোঁয়াশা থাকবে না।

## প্রজেক্ট স্ট্রাকচার — চূড়ান্ত চেহারা

শুরুতেই দেখে নাও পুরো জিনিসটা শেষে কেমন দেখাবে। এটা তোমার "অফিসের নকশা":

```text
~/Desktop/rumi_mcp_server/          ← প্রজেক্ট রুট (তোমার অফিস)
├── .env                            ← গোপন key (git-এ যাবে না) — পর্ব ৪
├── .gitignore                      ← .env, venv বাদ — পর্ব ৪
├── requirements.txt                ← ইনস্টল হওয়া লাইব্রেরির তালিকা — পর্ব ৩
├── server.py                       ← রুমির চাকরির বর্ণনা (MCP সার্ভার) — পর্ব ৫
├── crew_with_rumi.py               ← তানভীর (CrewAI এজেন্ট) — পর্ব ৮
├── venv/                           ← প্রজেক্টের আলাদা Python ঘর — পর্ব ৩
├── server/                         ← শুধু প্যাকিংয়ের সময় — পর্ব ৯
│   ├── main.py                     ← server.py-র কপি
│   └── lib/                        ← বাক্সের ভেতরের লাইব্রেরি
├── manifest.json                   ← বাক্সের পরিচয়পত্র — পর্ব ৯
└── rumi-woocommerce.mcpb           ← সিল করা বাক্স — পর্ব ৯
```

| ফাইল / ফোল্ডার | কখন তৈরি হবে | কাজ |
| --- | --- | --- |
| `venv/` | পর্ব ৩ | রুমির আলাদা Python পরিবেশ |
| `requirements.txt` | পর্ব ৩ | কোন লাইব্রেরি লাগবে তার তালিকা |
| `.env` | পর্ব ৪ | দোকানের URL আর key |
| `server.py` | পর্ব ৫ | রুমি নিজে — ৩টা টুল |
| `crew_with_rumi.py` | পর্ব ৮ | তানভীর, যে রুমিকে ডাকে |
| `server/`, `manifest.json`, `.mcpb` | পর্ব ৯ | কাস্টমারের জন্য ইনস্টলার |

> **Windows-এ পাথ:** `C:\Users\<তোমার-নাম>\Desktop\rumi_mcp_server`। এই পেজে `~/Desktop/...` মানে তোমার home ফোল্ডারের ভেতরের Desktop। Mac/Linux-এ `~/Desktop` হুবহু এটাই।

---

## পর্ব ১ — গল্প দিয়ে বোঝা: MCP আসলে কী

ভাবো, তোমার বন্ধু একটা দোকান চালায়। তুমি তার কাছে গিয়ে বললে — "আজ কত বিক্রি হলো?" — সে সাথে সাথে বলে দিতে পারে, কারণ তোমরা **এক ভাষায়** কথা বলো।

কিন্তু AI (Claude, বা CrewAI-এর কোনো এজেন্ট) তো তোমার দোকানের কর্মী নয়। সে সাধারণ ভাষায় কথা বলে, আর দোকান বোঝে শুধু তার নিজস্ব টেকনিক্যাল ভাষা — API, ডাটাবেস কোয়েরি, ফাইল পাথ। এই দুই ভাষার মাঝে একজন **অনুবাদক** লাগবে, যে দুই ভাষাই বোঝে, আর শুধু নির্দিষ্ট কিছু "কাজ" করতে জানে — এর বাইরে কিছু বানিয়ে বলে না।

এই অনুবাদককেই আমরা নাম দিলাম **রুমি**। রুমিই আমাদের **MCP Server**।

**MCP মানে Model Context Protocol** — এটা একটা স্ট্যান্ডার্ড (নিয়মের বই), যা ঠিক করে দেয় AI আর অনুবাদকের (রুমির) মধ্যে কথোপকথন কোন নিয়মে হবে। এই নিয়মটা **সার্বজনীন** — Claude এই নিয়ম মানে, CrewAI-এর এজেন্টও মানে, Cursor-এর মতো কোড এডিটরও মানে।

| প্রশ্ন | উত্তর |
| --- | --- |
| MCP কী? | Model Context Protocol — AI আর সার্ভারের কথাবার্তার নিয়মের বই |
| MCP Server কে? | রুমি — দুই ভাষার অনুবাদক |
| রুমি কী জানে? | শুধু তার শেখানো ৩টা কাজ — প্রোডাক্ট, কম-স্টক, অর্ডার |
| রুমিকে কে ডাকতে পারে? | Claude Desktop, CrewAI এজেন্ট, Cursor — যে কেউ নিয়মটা মানে |
| আলাদা ক্লায়েন্টের জন্য আলাদা সার্ভার? | **না** — একই রুমি সবাইকে সার্ভিস দেয় |

> এটাই এই গাইডের মূল কথা: **একবার সঠিক নিয়মে রুমি বানালে, সে যেকোনো MCP-সাপোর্টেড AI-এর সাথে কথা বলতে পারবে।** তাই শেষে তোমাকে দুটো আলাদা জিনিস বানাতে হবে না — শুধু দুই জায়গায় রুমির ঠিকানা বলে দেবে।

## পর্ব ২ — প্রস্তুতি

রুমিকে কাজে নামানোর আগে টেবিলে যা যা সাজিয়ে রাখতে হবে:

| জিনিস | কেন লাগবে | না থাকলে |
| --- | --- | --- |
| Python 3.10+ | রুমির ভাষা | python.org থেকে ইনস্টল |
| একটা টার্মিনাল | সব কমান্ড এখানে | নিচের টেবিল দেখো |
| Node.js | `mcp dev` (Inspector) আর `mcpb pack`-এর জন্য | nodejs.org (শুধু **তোমার** লাগবে, কাস্টমারের না) |
| WooCommerce API key | দোকানে ঢোকার আইডি-কার্ড | পর্ব ৪-এ বানাবে |
| একটা LLM API key | পর্ব ৮-এ CrewAI এজেন্ট চালাতে | OpenAI/Groq/Gemini |

**Python আছে কিনা চেক করো:**

```bash
python3 --version
```

`Python 3.11.5`-এর মতো আউটপুট এলেই রেডি। Windows-এ `python3` না চললে `python --version`।

**টার্মিনাল কোথায় পাবে:**

| OS | টার্মিনাল খোলার উপায় |
| --- | --- |
| Mac | Spotlight (Cmd+Space) → "Terminal" |
| Windows | Start মেনু → "PowerShell" (বা Git Bash) |
| Linux | Ctrl+Alt+T |

> এই টিউটোরিয়ালে সব কমান্ড **প্রজেক্ট রুট** (`~/Desktop/rumi_mcp_server`) থেকে চালাবে, যদি না আলাদা করে বলা থাকে।

## পর্ব ৩ — প্রজেক্ট সেটআপ

এবার রুমির অফিস বানানোর পালা। অফিসটা হবে তোমার Desktop-এ — যাতে চোখের সামনে থাকে, আর সত্যিকারের প্রজেক্টের মতো মনে হয়।

### ধাপ ১ — Desktop-এ অফিস ফোল্ডার

```bash
cd ~/Desktop
mkdir rumi_mcp_server
cd rumi_mcp_server
pwd
```

Windows PowerShell-এ:

```powershell
cd $HOME\Desktop
mkdir rumi_mcp_server
cd rumi_mcp_server
pwd
```

`pwd` যে পূর্ণ পাথ দেখাবে (যেমন `/Users/tomar-naam/Desktop/rumi_mcp_server` বা `C:\Users\tomar-naam\Desktop\rumi_mcp_server`) — **এটা লিখে রাখো**। পর্ব ৭ আর পর্ব ৮-এ হুবহু এই পাথই লাগবে।

### ধাপ ২ — venv বানাও ও অ্যাক্টিভেট করো

```bash
python3 -m venv venv
source venv/bin/activate        # Windows PowerShell: venv\Scripts\Activate.ps1
```

| শেল | চালু করার কমান্ড |
| --- | --- |
| macOS / Linux / Git Bash | `source venv/bin/activate` |
| Windows PowerShell | `venv\Scripts\Activate.ps1` |
| Windows CMD | `venv\Scripts\activate.bat` |

সফল হলে প্রম্পটে `(venv)` দেখবে। **প্রতিবার এই ফোল্ডারে কাজ করতে বসলে আগে এই কমান্ড চালাতে হবে** — নইলে রুমি তার টুলবক্স খুঁজে পাবে না।

### ধাপ ৩ — টুলবক্স ইনস্টল করো

```bash
pip install --upgrade pip
pip install "mcp[cli]" requests python-dotenv
pip freeze > requirements.txt
```

| প্যাকেজ | গল্পের ভাষায় | কাজ |
| --- | --- | --- |
| `mcp[cli]` | MCP-র নিয়মের কিতাব + টেস্ট করার যন্ত্র | FastMCP সার্ভার, `mcp dev` |
| `requests` | দোকানের দরজায় নক করার হাতিয়ার | WooCommerce REST API কল |
| `python-dotenv` | গোপন তথ্য পড়ার যন্ত্র | `.env` থেকে key লোড |

`requirements.txt` এখনই বানিয়ে রাখা হচ্ছে — পর্ব ৯-এ বাক্সের ভেতরে ঠিক এই তালিকার লাইব্রেরিগুলোই ভরবে।

### এখন পর্যন্ত ফোল্ডার স্ট্রাকচার

```text
~/Desktop/rumi_mcp_server/
├── requirements.txt        ← এইমাত্র তৈরি
└── venv/                   ← রুমির আলাদা Python ঘর
```

> রুমি এখনো জন্মায়নি — শুধু তার অফিস আর টুলবক্স তৈরি। পরের দুই পর্বে আসবে দোকানের চাবি আর রুমি নিজে।

## পর্ব ৪ — দোকানের "আইডি কার্ড" জোগাড় করা

রুমি দোকানে ঢুকবে, কিন্তু চাবি ছাড়া নয়। বন্ধুর WordPress অ্যাডমিন প্যানেলে:

1. **WooCommerce → Settings → Advanced → REST API**
2. **Add key** → Description-এ নাম দাও (যেমন "Rumi Assistant")
3. Permissions: **Read** (শুধু দেখার অনুমতি, নিরাপদ)
4. **Generate API key**

`Consumer key` (`ck_...`) ও `Consumer secret` (`cs_...`) এখনই কপি করে রাখো — পেজ বন্ধ করলে আর দেখাবে না।

| জিনিস | মানে |
| --- | --- |
| `Consumer key` | `ck_` দিয়ে শুরু — দোকানকে বলে "কে ঢুকছে" |
| `Consumer secret` | `cs_` দিয়ে শুরু — পাসওয়ার্ডের মতো, কাউকে দিও না |
| Permissions: **Read** | রুমি শুধু পড়বে — প্রোডাক্ট/অর্ডার বদলাতে পারবে না |

> এখানে ইচ্ছে করেই **Read** রাখা হয়েছে — রুমির ৩টা কাজের কোনোটাই দোকানে কিছু লেখে না। ভবিষ্যতে অর্ডার বানানোর মতো কাজ যোগ করলে তখনই আলাদা write key নিও।

### `.env` — গোপন পকেট

**📍 ফাইল:** `~/Desktop/rumi_mcp_server/.env` (প্রজেক্ট রুট)

```bash
cat > .env << 'EOF'
WOO_URL=https://তোমার-বন্ধুর-দোকানের-url.com
WOO_CONSUMER_KEY=ck_এখানে_বসাও
WOO_CONSUMER_SECRET=cs_এখানে_বসাও
EOF
```

> Windows-এ heredoc না চললে এডিটরে `.env` বানিয়ে একই তিন লাইন বসাও। `WOO_URL`-এ `https://` রাখো, শেষে বাড়তি `/` দিও না।

**📍 ফাইল:** `~/Desktop/rumi_mcp_server/.gitignore` (প্রজেক্ট রুট) — `.env` যেন কখনো git-এ না যায়:

```text
.env
venv/
__pycache__/
```

## পর্ব ৫ — রুমির "চাকরির বর্ণনা" (`server.py`)

এবার রুমির জন্ম। এই একটা ফাইলই রুমির পুরো ব্যক্তিত্ব — সে কী জানে, দোকানের সাথে কীভাবে কথা বলে, আর বাইরের দুনিয়ার সাথে কীভাবে মেশে।

**📍 ফাইল:** `~/Desktop/rumi_mcp_server/server.py` (প্রজেক্ট রুট — নতুন ফাইল)

```python
"""
রুমি — WooCommerce MCP Server
যেকোনো MCP-সাপোর্টেড ক্লায়েন্টের সাথে কাজ করবে, কারণ এটা
mcp.server.fastmcp দিয়ে বানানো — MCP-র স্ট্যান্ডার্ড নিয়ম মেনে চলে।
"""
import os
import requests
from requests.auth import HTTPBasicAuth
from dotenv import load_dotenv
from mcp.server.fastmcp import FastMCP

load_dotenv()

WOO_URL = os.getenv("WOO_URL", "").rstrip("/")
CONSUMER_KEY = os.getenv("WOO_CONSUMER_KEY")
CONSUMER_SECRET = os.getenv("WOO_CONSUMER_SECRET")

mcp = FastMCP("rumi-woocommerce")


def woo_get(endpoint: str, params: dict | None = None):
    """রুমির দোকানের দরজায় নক করার পদ্ধতি"""
    url = f"{WOO_URL}/wp-json/wc/v3/{endpoint}"
    resp = requests.get(
        url, auth=HTTPBasicAuth(CONSUMER_KEY, CONSUMER_SECRET),
        params=params, timeout=15,
    )
    resp.raise_for_status()
    return resp.json()


@mcp.tool()
def list_products(limit: int = 10) -> str:
    """দোকানের সর্বশেষ প্রোডাক্ট লিস্ট আনে, নাম-দাম-স্টক সহ।"""
    products = woo_get("products", {"per_page": limit})
    if not products:
        return "কোনো প্রোডাক্ট পাওয়া যায়নি।"
    return "\n".join(
        f"- {p['name']} | দাম: {p['price']} টাকা | স্টক: {p.get('stock_quantity', 'N/A')}"
        for p in products
    )


@mcp.tool()
def get_low_stock_products(threshold: int = 5) -> str:
    """থ্রেশহোল্ডের নিচে স্টক আছে এমন প্রোডাক্ট দেখায় (ডিফল্ট ৫ পিস)।"""
    products = woo_get("products", {"per_page": 100, "stock_status": "instock"})
    low = [p for p in products if p.get("stock_quantity") is not None and p["stock_quantity"] <= threshold]
    if not low:
        return "স্টক নিয়ে এখনই চিন্তার কিছু নেই।"
    return "\n".join(f"- {p['name']}: মাত্র {p['stock_quantity']} পিস বাকি" for p in low)


@mcp.tool()
def list_recent_orders(limit: int = 5) -> str:
    """সাম্প্রতিক অর্ডারগুলোর স্ট্যাটাস ও টোটাল অ্যামাউন্ট দেখায়।"""
    orders = woo_get("orders", {"per_page": limit, "orderby": "date", "order": "desc"})
    if not orders:
        return "কোনো অর্ডার নেই।"
    return "\n".join(
        f"- অর্ডার #{o['id']} | স্ট্যাটাস: {o['status']} | টোটাল: {o['total']} {o['currency']}"
        for o in orders
    )


if __name__ == "__main__":
    mcp.run()
```

**লক্ষ্য করো:** এই ফাইলে কোথাও "Claude" বা "CrewAI" লেখা নেই। রুমি শুধু জানে — MCP-র নিয়ম, তার ৩টা কাজ, আর দোকানের সাথে কীভাবে কথা বলতে হয়। **এই জন্যই সে ইউনিভার্সাল।**

### রুমি কী কী পারে

| টুল | গল্পের ভাষায় | কে ডাকবে |
| --- | --- | --- |
| `list_products` | "দোকানে কী কী আছে দেখাও" | Claude বা CrewAI এজেন্ট |
| `get_low_stock_products` | "কোন জিনিস শেষ হয়ে যাচ্ছে?" | "স্টক কম?" প্রশ্নে |
| `list_recent_orders` | "আজ কী কী বেচা গেল?" | "অর্ডার কয়টা?" প্রশ্নে |

> **`woo_get` কেন আলাদা helper?** URL, authentication আর error handling এক জায়গায় — তিনটা টুলই এটাই ব্যবহার করে। WooCommerce কিছু ভুল পেলে এখানেই `raise_for_status()` ধরে ফেলবে, তাই ভুলটা ধরতে সুবিধা।

> **`mcp.run()` কেন stdio?** ডিফল্ট transport **stdio** — Claude Desktop বা CrewAI রুমিকে চাইল্ড প্রসেস হিসেবে চালাবে, আর stdin/stdout দিয়ে কথা বলবে। কোনো পোর্ট খোলা লাগবে না, নেটওয়ার্কে রুমি উঁকিও দেবে না।

> **`.env` কোথা থেকে পড়ছে?** `load_dotenv()` প্রজেক্ট রুটের `.env` খোঁজে। তাই `server.py` যে ফোল্ডার থেকে চালাবে, `.env`-ও সেখানেই থাকতে হবে — আমরা সবসময় প্রজেক্ট রুট থেকেই চালাবো।

### প্রথম MCP তৈরি — এখন ফোল্ডার স্ট্রাকচার

```text
~/Desktop/rumi_mcp_server/
├── .env                    ← দোকানের key
├── .gitignore
├── requirements.txt
├── server.py               ← রুমি তৈরি!
└── venv/
```

রুমি এখন তৈরি, কিন্তু এখনো কেউ তাকে ডাকেনি। পরের পর্বে **কোনো AI ছাড়াই** নিজে ডেকে দেখবে সে ঠিকঠাক কাজ করে কিনা।

## পর্ব ৬ — নিজে টেস্ট করা (কারো ওপর নির্ভর না করে)

ভাবো, রুমি অফিসে বসে আছে। Claude বা CrewAI দিয়ে ডাকার আগে তুমি নিজে গিয়ে একবার জিজ্ঞেস করে দেখবে — সব ঠিক আছে তো? এর জন্য আছে **MCP Inspector**।

`(venv)` অ্যাক্টিভেট থাকা অবস্থায়, **প্রজেক্ট রুট থেকে**:

```bash
mcp dev server.py
```

একটা ব্রাউজার ট্যাব খুলবে — **MCP Inspector**।

1. **Tools** ট্যাবে `list_products`, `get_low_stock_products`, `list_recent_orders` দেখবে
2. একটায় ক্লিক করে ফর্ম পূরণ করো, **Run Tool** চাপো

**ফলাফল:**

| যা দেখলে | মানে |
| --- | --- |
| ✅ আসল দোকানের ডাটা | রুমি ঠিকঠাক কাজ করছে, পরের পর্বে যাও |
| ❌ `401 Unauthorized` | key ভুল বা Permission ভুল — পর্ব ৪ দেখো |
| ❌ `Connection Error` / `Timeout` | `WOO_URL` ভুল বা সাইট ডাউন |
| ❌ Inspector-ই খুলছে না | `(venv)` আছে কিনা, `mcp[cli]` ইনস্টল কিনা, Node.js আছে কিনা |
| ❌ `404` | URL-এ `/wp-json` বা `https://` বাদ পড়েছে কিনা |

> **Inspector কেন জরুরি?** এখানে Claude বা CrewAI নেই — শুধু তুমি আর রুমি। তাই ভুল হলে বুঝবে ভুলটা **রুমির ভেতরে** (key/URL/কোড) — ক্লায়েন্টের দিকে খোঁজার দরকার নেই। এই আলাদা করে দেখাটাই পরে সময় বাঁচায়।

## পর্ব ৭ — Claude Desktop-এ কানেক্ট করা

রুমি নিজে কাজ করছে। এবার তাকে Claude-এর অফিসে নিয়ে যাওয়া হবে — যাতে চ্যাটেই তাকে ডাকা যায়।

### কনফিগ ফাইল কোথায়

**📍 ফাইল:** `claude_desktop_config.json` — এটা **প্রজেক্ট ফোল্ডারে নয়**, Claude Desktop-এর নিজের ফোল্ডারে:

| OS | পূর্ণ পাথ |
| --- | --- |
| Mac | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Windows | `%APPDATA%\Claude\claude_desktop_config.json` |

ফাইলটা না থাকলে বানাও। ভেতরে লেখো:

```json
{
  "mcpServers": {
    "rumi-woocommerce": {
      "command": "/পূর্ণ/পাথ/rumi_mcp_server/venv/bin/python",
      "args": ["/পূর্ণ/পাথ/rumi_mcp_server/server.py"],
      "env": {
        "WOO_URL": "https://তোমার-বন্ধুর-দোকানের-url.com",
        "WOO_CONSUMER_KEY": "ck_xxxx",
        "WOO_CONSUMER_SECRET": "cs_xxxx"
      }
    }
  }
}
```

**পূর্ণ পাথ বের করতে:** পর্ব ৩-এ `pwd` যেটা দেখিয়েছিল সেটাই। যেমন Mac-এ `command` হবে `/Users/tomar-naam/Desktop/rumi_mcp_server/venv/bin/python`, আর `args`-এ `.../rumi_mcp_server/server.py`।

| OS | `command`-এ কী দেবে |
| --- | --- |
| Mac / Linux | `.../rumi_mcp_server/venv/bin/python` |
| Windows | `...\rumi_mcp_server\venv\Scripts\python.exe` |

> **Windows-এর JSON নিয়ম:** পাথের `\` চিহ্ন JSON-এ `\\` করে লেখো — যেমন `C:\\Users\\naam\\Desktop\\rumi_mcp_server\\server.py`।

ফাইল সেভ করে Claude Desktop পুরোপুরি **Quit** করে আবার চালু করো।

### টেস্ট করা

চ্যাট বক্সের কাছে টুলের আইকনে `rumi-woocommerce` দেখলে কানেক্ট হয়েছে। জিজ্ঞেস করো:

> "দোকানে কোন প্রোডাক্টের স্টক কম আছে?"

কানেক্ট না হলে **Settings → Developer**-এ লগ দেখো। সাধারণত পাথ ভুল, JSON-এ কমা/ব্র্যাকেট ভুল, বা key-তে বাড়তি স্পেস থাকে।

> **এই কনফিগে আসল key থাকে** — `claude_desktop_config.json` কাউকে পাঠিও না, git-এও কমিট করো না। এটা প্রজেক্টের বাইরের ফাইল, তাই `.gitignore`-ও এটাকে বাঁচাতে পারবে না।

## পর্ব ৮ — একই সার্ভার, CrewAI-তে ব্যবহার করা

এখন সেই মুহূর্ত — যেটা প্রমাণ করে রুমি সত্যিই **ইউনিভার্সাল**। এতক্ষণ রুমির মালিক ছিল Claude Desktop। এবার নতুন মালিক — CrewAI এজেন্ট **তানভীর**, যে প্রতিদিন সকালে স্টক চেক করে রিমাইন্ডার লিখবে। রুমির কোডে **একটা অক্ষরও** বদলাবে না।

### ধাপ ১ — CrewAI-র টুলবক্স

একই venv-তেই (প্রজেক্ট রুট থেকে):

```bash
pip install crewai "crewai-tools[mcp]"
```

> **LLM key:** তানভীর নিজে ভাবতে পারে না, তার একটা LLM লাগবে। প্রজেক্ট রুটের `.env`-এ যোগ করো — `OPENAI_API_KEY=তোমার_কী` (অথবা Groq/Gemini-র key + মডেল)। এটা রুমির নয়, **তানভীরের** key — তাই `.env`-এ দুটো আলাদা দায়িত্ব একসাথে থাকছে।

### ধাপ ২ — তানভীরকে বানাও, রুমিকে তার টুলবক্সে দাও

**📍 ফাইল:** `~/Desktop/rumi_mcp_server/crew_with_rumi.py` (প্রজেক্ট রুট — নতুন ফাইল)

```python
import os
from mcp import StdioServerParameters
from crewai_tools import MCPServerAdapter
from crewai import Agent, Task, Crew, Process

rumi_params = StdioServerParameters(
    command="/পূর্ণ/পাথ/rumi_mcp_server/venv/bin/python",
    args=["/পূর্ণ/পাথ/rumi_mcp_server/server.py"],
    env={
        **os.environ,
        "WOO_URL": "https://তোমার-বন্ধুর-দোকানের-url.com",
        "WOO_CONSUMER_KEY": "ck_xxxx",
        "WOO_CONSUMER_SECRET": "cs_xxxx",
    },
)

with MCPServerAdapter(rumi_params) as rumi_tools:
    print("রুমির কাছে এই দক্ষতাগুলো আছে:", [t.name for t in rumi_tools])

    agent = Agent(
        role="দোকান পর্যবেক্ষক",
        goal="স্টক চেক করে রিস্টক রিমাইন্ডার লেখা",
        backstory="রুমির কাছ থেকে তথ্য নিয়ে কাজ করো, নিজে থেকে কিছু বানাও না।",
        tools=rumi_tools,
        verbose=True,
    )

    task = Task(
        description="কোন প্রোডাক্টের স্টক কম আছে বের করে একটা রিস্টক রিমাইন্ডার লেখো।",
        expected_output="বুলেট পয়েন্টে প্রোডাক্টের নাম ও স্টক, শেষে একটা পরামর্শ।",
        agent=agent,
    )

    crew = Crew(agents=[agent], tasks=[task], process=Process.sequential, verbose=True)
    print(crew.kickoff())
```

### ধাপ ৩ — চালাও

```bash
python crew_with_rumi.py
```

ভেতরে ভেতরে যা হবে:

1. `MCPServerAdapter` রুমিকে চালু করবে — ঠিক Claude Desktop যেভাবে করেছিল
2. তানভীর বুঝবে তার `get_low_stock_products` দক্ষতা লাগবে, আর রুমিকে ডাকবে
3. রুমি দোকানে নক করে ডাটা আনবে, তানভীর সেটা পড়ে রিমাইন্ডার লিখবে

| অংশ | কাজ |
| --- | --- |
| `StdioServerParameters` | রুমির python আর `server.py`-এর পাথ — Claude config-এর মতোই |
| `MCPServerAdapter` | রুমিকে চালু করে তার ৩টা টুল `rumi_tools`-এ নিয়ে আসে |
| `env={...}` | রুমির প্রসেসে দোকানের key পাঠায় |
| `tools=rumi_tools` | তানভীরের হাতে রুমির সব দক্ষতা |
| `with` ব্লক | কাজ শেষে রুমির প্রসেস নিজে থেকেই বন্ধ হয় |

> **Windows-এ:** `command` হবে `...\rumi_mcp_server\venv\Scripts\python.exe`, আর `args`-এ Windows পাথ।

> **`**os.environ` কেন?** এতে venv-এর `PATH` আর দরকারি জিনিস রুমির প্রসেসে যায়। এটা তোমার নিজের সার্ভার বলে ঝুঁকি নেই; কিন্তু **বাইরের** কোনো MCP সার্ভারে এভাবে পুরো environment দিও না — শুধু দরকারি variable দাও।

> **প্রমাণ:** Claude-এর কনফিগে আর এখানে — দুই জায়গায় একই `server.py`-এর পাথ, একই env। রুমির ভেতরে কিছু বদলায়নি। MCP একটা **প্রোটোকল**, কোনো কোম্পানির আটকে থাকা জিনিস না — তাই Cursor, Windsurf বা ভবিষ্যতের যেকোনো MCP-ক্লায়েন্টেও একই প্যাটার্ন: `command` + `args` + `env`।

### এখন ফোল্ডার স্ট্রাকচার

```text
~/Desktop/rumi_mcp_server/
├── .env                    ← দোকানের key + LLM key
├── .gitignore
├── requirements.txt
├── server.py               ← অপরিবর্তিত
├── crew_with_rumi.py       ← তানভীর
└── venv/
```

## পর্ব ৯ — সাধারণ ইউজারের জন্য এক-ক্লিক ইনস্টলার (.mcpb)

এখন রুমি কাজ করে, কিন্তু যে বন্ধুকে দেবে তাকে JSON এডিট বা `pip install` করতে বললে সে ভয় পাবে। তাই রুমিকে একটা **উপহারের বাক্সে** ভরে দেওয়া হবে — `.mcpb` ফরম্যাটে। বাক্স খুললেই ফর্ম, ফর্ম পূরণ করলেই রুমি ইনস্টল।

### ধাপ ১ — বাক্স বানানোর যন্ত্র

```bash
npm install -g @anthropic-ai/mcpb
```

> Node.js না থাকলে nodejs.org থেকে ইনস্টল করো। এটা শুধু **তোমার** লাগবে — বাক্স যাকে দেবে তার কম্পিউটারে Node লাগবে না।

### ধাপ ২ — লাইব্রেরিগুলো বাক্সের ভেতরে ভরা

**প্রজেক্ট রুট থেকে চালাও:**

```bash
mkdir -p server/lib
cp server.py server/main.py
pip install -r requirements.txt --target ./server/lib
```

- `server/main.py` — রুমির কোডের কপি, বাক্সের ভেতরের রানিং স্ক্রিপ্ট
- `server/lib/` — venv-এর বাইরে, বাক্সের নিজের ভেতরে সব লাইব্রেরি; যিনি পাবেন তাকে `pip install` করতে হবে না
- `--target` — লাইব্রেরি যেখানে যাবে সেটা বলে দিচ্ছে

> **Windows-এ:** `cp` না চললে `copy server.py server\main.py`। `mkdir -p` লাগলে Git Bash ব্যবহার করো, নয়তো `mkdir server` তারপর `mkdir server\lib`।

> **requirements.txt কোনটা?** পর্ব ৩-এ বানানো ফাইলটাই। পর্ব ৮-এ CrewAI ইনস্টল করার পরে আবার `pip freeze > requirements.txt` **চালাবে না** — তাহলে `crewai` আর তার বিশাল নির্ভরতাও বাক্সে ঢুকে যাবে, অথচ রুমির ওগুলো লাগে না।

### ধাপ ৩ — বাক্সের পরিচয়পত্র

**📍 ফাইল:** `~/Desktop/rumi_mcp_server/manifest.json` (প্রজেক্ট রুট — নতুন ফাইল)

```json
{
  "manifest_version": "0.1",
  "name": "rumi-woocommerce",
  "version": "1.0.0",
  "description": "দোকানের প্রোডাক্ট ও অর্ডার দেখার সহকারী — রুমি",
  "author": { "name": "তোমার নাম" },
  "server": {
    "type": "python",
    "entry_point": "server/main.py",
    "mcp_config": {
      "command": "python3",
      "args": ["server/main.py"],
      "env": {
        "PYTHONPATH": "${__dirname}/server/lib",
        "WOO_URL": "${user_config.woo_url}",
        "WOO_CONSUMER_KEY": "${user_config.consumer_key}",
        "WOO_CONSUMER_SECRET": "${user_config.consumer_secret}"
      }
    }
  },
  "user_config": {
    "woo_url": { "type": "string", "title": "দোকানের ওয়েবসাইট URL", "required": true },
    "consumer_key": { "type": "string", "title": "Consumer Key", "sensitive": true, "required": true },
    "consumer_secret": { "type": "string", "title": "Consumer Secret", "sensitive": true, "required": true }
  }
}
```

| অংশ | কাজ |
| --- | --- |
| `name` / `version` | বাক্সের নাম আর সংস্করণ |
| `server/main.py` | বাক্স খুললে যেটা চলে |
| `PYTHONPATH` | `${__dirname}/server/lib` — ভেতরের লাইব্রেরি যেখানে |
| `user_config` | ইনস্টলের সময় ফর্মের ৩টা ঘর |
| `"sensitive": true` | key দুটো পাসওয়ার্ডের মতো লুকানো থাকবে |
| `${user_config...}` | ব্যবহারকারী যা লিখবে, সেটাই সার্ভারের env-এ বসবে |

> **বাক্সে তোমার key নেই!** `.mcpb` ফাইলে key ঢোকে না — ইনস্টল ফর্মে যে দেবে, সে নিজের দোকানের key বসাবে। এই জন্যই একটা `.mcpb` নিরাপদে হাতবদল করা যায়।

### প্যাক করার আগে — পুরো ফোল্ডার স্ট্রাকচার

```text
~/Desktop/rumi_mcp_server/
├── .env                    ← শুধু তোমার কম্পিউটারের জন্য (বাক্সে যাবে না)
├── .gitignore
├── requirements.txt
├── server.py               ← মূল রুমি
├── crew_with_rumi.py       ← তানভীর (বাক্সের দরকার নেই)
├── venv/                   ← তোমার environment (বাক্সে যাবে না)
├── server/
│   ├── main.py             ← server.py-র কপি, বাক্সের ভেতরে
│   └── lib/                ← pip --target করা লাইব্রেরি
└── manifest.json           ← বাক্সের পরিচয়পত্র
```

### ধাপ ৪ — বাক্স সিল করা

```bash
mcpb pack
```

এটা `rumi-woocommerce.mcpb` নামের একটা ফাইল বানাবে — এটাই সিল করা বাক্স।

### প্যাকের পরে — ফোল্ডার স্ট্রাকচার

```text
~/Desktop/rumi_mcp_server/
├── .env
├── .gitignore
├── requirements.txt
├── server.py
├── crew_with_rumi.py
├── venv/
├── server/
│   ├── main.py
│   └── lib/
├── manifest.json
└── rumi-woocommerce.mcpb   ← নতুন, এটাই কাস্টমারকে দেবে
```

> **Windows-এ `python3` নয়:** manifest-এর `"command": "python3"` Mac/Linux-এর জন্য। Windows-এ বাক্স খুললে সার্ভার না উঠলে `"command": "python"` করে আবার `mcpb pack` চালাও।

> `mcpb pack` ওই ফোল্ডারেই চালাও যেখানে `manifest.json` আছে — নইলে "manifest not found" এরর আসবে।

### ধাপ ৫ — নিজে টেস্ট করে তারপর দেওয়া

1. পর্ব ৭-এ করা **ম্যানুয়াল config এন্ট্রি মুছে ফেলো** (নইলে একই রুমি দুইবার চলবে)
2. `.mcpb` ফাইলটা Claude Desktop-এর উইন্ডোতে ড্র্যাগ-ড্রপ করো (অথবা ফাইলে ডাবল-ক্লিক)
3. ফর্মে URL ও key বসিয়ে **Install** চাপো
4. আগের মতো প্রশ্ন করে টেস্ট করো — "কোন প্রোডাক্টের স্টক কম?"

ঠিক থাকলে — এই একটা `.mcpb` ফাইল যে কাউকে দাও। তার কাজ শুধু: **ফাইল ডাবল-ক্লিক → ফর্ম পূরণ → Install।** কোনো টার্মিনাল, কোনো কোড, কোনো pip নেই।

---

## তুমি এখন কী বানালে?

- **রুমি** (`server.py`) — ৩টা টুলের একটা MCP সার্ভার, যা Claude, CrewAI আর যেকোনো MCP ক্লায়েন্ট বোঝে
- **তানভীর** (`crew_with_rumi.py`) — একই রুমিকে ব্যবহার করা CrewAI এজেন্ট
- **`rumi-woocommerce.mcpb`** — কাস্টমার এক-ক্লিকে ইনস্টল করার সিল করা বাক্স

## মূল শিক্ষা

| প্রশ্ন | উত্তর |
| --- | --- |
| CrewAI-র জন্য নতুন সার্ভার? | **না** — একই `server.py`, কোনো কোড পরিবর্তন নেই |
| Claude Desktop কী চায়? | কনফিগে `command` + `args` + `env`, অথবা কাস্টমারের জন্য `.mcpb` |
| CrewAI কী চায়? | `MCPServerAdapter` + `StdioServerParameters` |
| আর Cursor/Windsurf? | একই প্যাটার্ন — `command` + `args` + `env` |
| দুটো কি আলাদা রুমি? | না — একই রুমি, আলাদা দুই "মালিক" |

## সমস্যা হলে

| সমস্যা | সমাধান |
| --- | --- |
| `401 Unauthorized` | key/secret ভুল; নতুন key বানিয়ে `.env` আপডেট করো |
| `Connection Error` / `Timeout` | `WOO_URL` ভুল বা দোকান ডাউন |
| `mcp: command not found` | venv activate করো; `pip install "mcp[cli]"` |
| Inspector খুলছে না | `(venv)` আছে কিনা, Node.js ইনস্টল কিনা |
| `ModuleNotFoundError: crewai_tools` | `pip install crewai "crewai-tools[mcp]"` |
| Claude Desktop-এ সার্ভার নেই | JSON valid কিনা, পাথ ঠিক কিনা, অ্যাপ পুরোপুরি রিস্টার্ট করেছ কিনা |
| `manifest not found` | `mcpb pack` ওই ফোল্ডারে চালাও যেখানে `manifest.json` |
| `.mcpb` ইনস্টল ফর্মে error | `entry_point` ঠিক কিনা, `server/lib` ভরা কিনা |
| `server/lib` খালি | `pip install -r requirements.txt --target ./server/lib` আবার চালাও |
| তানভীর নিজে থেকে তথ্য বানাচ্ছে | backstory-তে "রুমির কাছ থেকে তথ্য নাও, নিজে বানাও না" জোরালো করো |
| ডুপ্লিকেট রুমি চলছে | পর্ব ৭-এর ম্যানুয়াল config এন্ট্রি মুছে ফেলো |

## চেকলিস্ট

- [ ] Desktop-এ `rumi_mcp_server` ফোল্ডার + venv
- [ ] `.env`-এ `WOO_URL`, key, secret
- [ ] `server.py` তৈরি, ৩টা টুল
- [ ] `mcp dev`-এ Inspector দিয়ে আসল ডাটা
- [ ] Claude Desktop-এ স্টকের প্রশ্নের উত্তর
- [ ] `crew_with_rumi.py` চালিয়ে তানভীরের রিমাইন্ডার
- [ ] `mcpb pack` → `.mcpb` ইনস্টল করে টেস্ট
- [ ] বাক্সের স্ট্রাকচার: `server/`, `manifest.json`, `.mcpb`

➡️ পরের টপিক: [MCP Integration রেফারেন্স](/docs/mcp-integration/overview) — `mcps=[...]` DSL, HTTP/SSE ট্রান্সপোর্ট, টুল ফিল্টারিং আর নিরাপত্তার নিয়ম।