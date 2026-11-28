---
title: রুমি — MCP সার্ভার থেকে CrewAI পর্যন্ত
description: WooCommerce-এর জন্য নিজের MCP সার্ভার (রুমি) বানানো, Claude Desktop-এ .mcpb প্যাক ও ইনস্টল, তারপর একই সার্ভার CrewAI এজেন্টে ব্যবহার — শুরু থেকে শেষ পর্যন্ত একটানা টিউটোরিয়াল।
icon: PlugZap
---

## গল্প

তোমার বন্ধুর একটা WooCommerce দোকান আছে। তুমি চাও Claude-কে জিজ্ঞেস করলেই সে দোকানের আসল তথ্য এনে দেবে — "কোন প্রোডাক্টের স্টক কম?", "আজ কয়টা অর্ডার?"

সমস্যা — Claude আর দোকান **দুই ভাষায়** কথা বলে। Claude বোঝে সাধারণ কথা, দোকান বোঝে শুধু তার টেকনিক্যাল ভাষা (API)। তাই একজন **দোভাষী** দরকার — নাম দিলাম **রুমি**। রুমিকে কয়েকটা নির্দিষ্ট কাজ শেখানো হবে, এর বাইরে সে কিছু বানিয়ে বলবে না। **এই রুমিই MCP Server।**

> পুরো টিউটোরিয়াল দুই ভাগে: **পার্ট ১** — রুমি বানানো থেকে কাস্টমারের হাতে পৌঁছানো; **পার্ট ২** — একই রুমিকে CrewAI দিয়ে ব্যবহার করা। পার্ট ২-এর জন্য আলাদা করে কিছু বানাতে হবে না।

## এক নজরে

| জিনিস | কী | কোথায় |
| --- | --- | --- |
| **রুমি** (`server.py`) | WooCommerce-এর ৩টা টুল — প্রোডাক্ট, কম-স্টক, অর্ডার | পার্ট ১, ধাপ ৭ |
| **`.mcpb` বান্ডল** | কাস্টমার ডাবল-ক্লিক করে ইনস্টল করার সিল করা বাক্স | পার্ট ১, ধাপ ১০ |
| **তানভীর** (CrewAI) | রুমির টুল দিয়ে স্টক রিমাইন্ডার লেখা এজেন্ট | পার্ট ২ |

---

## পার্ট ১ — MCP সার্ভার: বানানো থেকে কাস্টমারের ইনস্টল

### ধাপ ১ — Python চেক করো

```bash
python3 --version
```

`Python 3.11.5`-এর মতো আউটপুট এলেই ঠিক আছে। Windows-এ `python3` না চললে `python --version` ব্যবহার করো।

### ধাপ ২ — রুমির অফিস ফোল্ডার বানাও

```bash
mkdir rumi_mcp_server
cd rumi_mcp_server
```

এই ফোল্ডারেই থাকবে রুমির কোড, `.env`, venv আর শেষে `.mcpb` বাক্স।

### ধাপ ৩ — venv বানাও ও অ্যাক্টিভেট করো

```bash
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
```

তোমার কম্পিউটারের অন্য প্রজেক্টের সাথে যাতে লাইব্রেরি গুলিয়ে না যায়, তাই রুমিকে একটা বন্ধ ঘর দেওয়া হলো। `(venv)` দেখলে বুঝবে তুমি ভেতরে ঢুকেছো — **এই ফোল্ডারে কাজ করতে বসলেই প্রথমে এই কমান্ড চালাতে হবে।**

### ধাপ ৪ — টুলবক্স ইনস্টল করো

```bash
pip install --upgrade pip
pip install "mcp[cli]" requests python-dotenv
pip freeze > requirements.txt
```

| প্যাকেজ | কেন |
| --- | --- |
| `mcp[cli]` | FastMCP সার্ভার + `mcp dev` টেস্ট টুল |
| `requests` | WooCommerce REST API-তে GET কল |
| `python-dotenv` | `.env` থেকে key পড়া |

`requirements.txt` পরে `.mcpb` বাক্সের ভেতরে লাইব্রেরি ভরতে কাজে লাগবে।

### ধাপ ৫ — দোকানে ঢোকার আইডি-কার্ড (API Key)

বন্ধুর WordPress অ্যাডমিনে: **WooCommerce → Settings → Advanced → REST API → Add key → Permissions: Read → Generate API key**। `Consumer key` আর `Consumer secret` কপি করে রাখো।

| জিনিস | মানে |
| --- | --- |
| `Consumer key` | `ck_` দিয়ে শুরু — দোকানকে বলে "কে ঢুকছে" |
| `Consumer secret` | `cs_` দিয়ে শুরু — পাসওয়ার্ডের মতো, কাউকে দিও না |
| Permissions: **Read** | রুমি শুধু পড়বে — প্রোডাক্ট/অর্ডার বদলাতে পারবে না |

> এখানে ইচ্ছে করেই **Read** রাখা হয়েছে — এই ৩টা টুলের কোনো কাজই দোকানে কিছু লেখে না। লেখার দরকার হলে আলাদা key বানাও, শুধু তখনই।

### ধাপ ৬ — গোপন পকেট (`.env`)

```bash
cat > .env << 'EOF'
WOO_URL=https://bondhurdokan.com
WOO_CONSUMER_KEY=ck_এখানে_বসাও
WOO_CONSUMER_SECRET=cs_এখানে_বসাও
EOF
```

> Windows-এ heredoc না চললে এডিটরে `.env` বানিয়ে একই তিন লাইন বসাও। `.env` যেন কখনো git-এ না যায় — `.gitignore`-এ যোগ করো।

### ধাপ ৭ — রুমির চাকরির বর্ণনা (`server.py`)

```python
"""
রুমি — WooCommerce MCP Server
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
    url = f"{WOO_URL}/wp-json/wc/v3/{endpoint}"
    resp = requests.get(url, auth=HTTPBasicAuth(CONSUMER_KEY, CONSUMER_SECRET), params=params, timeout=15)
    resp.raise_for_status()
    return resp.json()


@mcp.tool()
def list_products(limit: int = 10) -> str:
    """দোকানের সর্বশেষ প্রোডাক্ট লিস্ট আনে, নাম-দাম-স্টক সহ।"""
    products = woo_get("products", {"per_page": limit})
    if not products:
        return "কোনো প্রোডাক্ট পাওয়া যায়নি।"
    return "\n".join(f"- {p['name']} | দাম: {p['price']} টাকা | স্টক: {p.get('stock_quantity', 'N/A')}" for p in products)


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
    return "\n".join(f"- অর্ডার #{o['id']} | স্ট্যাটাস: {o['status']} | টোটাল: {o['total']} {o['currency']}" for o in orders)


if __name__ == "__main__":
    mcp.run()
```

### রুমি কী কী পারে

| টুল | কী করে | কে ডাকবে |
| --- | --- | --- |
| `list_products` | সর্বশেষ প্রোডাক্টের নাম-দাম-স্টক | Claude বা CrewAI এজেন্ট |
| `get_low_stock_products` | থ্রেশহোল্ডের নিচে থাকা প্রোডাক্ট | "স্টক কম?" প্রশ্নে |
| `list_recent_orders` | সাম্প্রতিক অর্ডারের স্ট্যাটাস ও টোটাল | "আজ কয়টা অর্ডার?" প্রশ্নে |

> **`woo_get` কেন আলাদা?** URL, authentication আর error handling এক জায়গায় রাখা হয়েছে — তিনটা টুলই এই একটা helper ব্যবহার করে। WooCommerce-এ 401 এলে এখানেই `raise_for_status()` ধরে ফেলবে।

> **`mcp.run()` শেষে কেন?** ডিফল্ট transport **stdio** — মানে Claude Desktop বা CrewAI রুমিকে চাইল্ড প্রসেস হিসেবে চালাবে, আর stdin/stdout দিয়ে কথা বলবে। কোনো পোর্ট খোলা লাগে না।

### ধাপ ৮ — নিজে টেস্ট করা

```bash
mcp dev server.py
```

ব্রাউজারে **MCP Inspector** খুলবে — `list_products`-এ ক্লিক করে **Run** চাপো, আসল দোকানের ডাটা ফিরলেই ঠিক আছে। এরর এলে (401) মানে key ভুল — ধাপ ৫-৬ চেক করো।

| সমস্যা | সমাধান |
| --- | --- |
| Inspector খুলছে না | `mcp[cli]` ইনস্টল আছে কিনা; `mcp dev` কমান্ড venv-এর ভেতরে চালাও |
| `401 Unauthorized` | `Consumer key`/`secret` ভুল বা মুছে গেছে; newline আছে কিনা দেখো |
| `404` | `WOO_URL`-এ `https://` আছে কিনা, শেষে বাড়তি `/` নেই কিনা |
| খালি লিস্ট | দোকানে প্রোডাক্ট/অর্ডার সত্যিই আছে কিনা দেখো |

### ধাপ ৯ — নিজের Claude Desktop-এ বসিয়ে বাস্তবে টেস্ট

`claude_desktop_config.json`-এ (Mac: `~/Library/Application Support/Claude/`, Windows: `%APPDATA%\Claude\`):

```json
{
  "mcpServers": {
    "rumi-woocommerce": {
      "command": "/পূর্ণ/পাথ/rumi_mcp_server/venv/bin/python",
      "args": ["/পূর্ণ/পাথ/rumi_mcp_server/server.py"],
      "env": {
        "WOO_URL": "https://bondhurdokan.com",
        "WOO_CONSUMER_KEY": "ck_xxxx",
        "WOO_CONSUMER_SECRET": "cs_xxxx"
      }
    }
  }
}
```

| OS | `command` পাথ |
| --- | --- |
| Mac / Linux | `.../rumi_mcp_server/venv/bin/python` |
| Windows | `...\rumi_mcp_server\venv\Scripts\python.exe` |

রিস্টার্ট করে জিজ্ঞেস করো: *"কোন প্রোডাক্টের স্টক কম?"* — উত্তর এলেই রুমি কাজ করছে, নিজের কম্পিউটারে।

> **এখানে `.env` আর `env` দুটোই আছে:** `server.py` নিজেও `.env` পড়ে, কিন্তু Claude Desktop তো অন্য ফোল্ডার থেকে সার্ভার চালায় — তাই config-এর `env`-এ key গুলো সরাসরি দেওয়া হয়েছে। যেকোনো একটা জায়গায় থাকলেই চলবে; একসাথে রাখলে config-টাই প্রাধান্য পাবে।

> `claude_desktop_config.json`-এ আসল key থাকে — এই ফাইল কারো সাথে শেয়ার বা commit করো না।

### ধাপ ১০ — কাস্টমারের জন্য বাক্সবন্দী করা (`.mcpb`)

কাস্টমারকে JSON এডিট বা pip install করতে বলা যাবে না। তাই পুরো টুলবক্সটাই বাক্সের ভেতরে ভরে দেওয়া হবে:

```bash
npm install -g @anthropic-ai/mcpb
mkdir -p server/lib
cp server.py server/main.py
pip install -r requirements.txt --target ./server/lib
```

`manifest.json` বানাও:

```json
{
  "manifest_version": "0.1",
  "name": "rumi-woocommerce",
  "version": "1.0.0",
  "description": "দোকানের প্রোডাক্ট ও অর্ডার দেখার সহকারী — রুমি",
  "author": { "name": "Olee" },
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

তারপর:

```bash
mcpb pack
```

এটা `rumi-woocommerce.mcpb` ফাইল বানাবে — এটাই সিল করা বাক্স।

| অংশ | কাজ |
| --- | --- |
| `server/main.py` | রুমির কোড — বাক্সের ভেতরের রানিং স্ক্রিপ্ট |
| `server/lib` | `pip --target` দিয়ে ভরা লাইব্রেরি, `PYTHONPATH` দিয়ে পাওয়া যাবে |
| `mcp_config` | Claude Desktop বাক্স খুললে কোন কমান্ড চালাবে |
| `user_config` | ইনস্টল ফর্মের ৩টা ঘর; key দুটো `sensitive` তাই লুকানো থাকবে |
| `mcpb pack` | সব মিলিয়ে একটাই `.mcpb` ফাইল |

> **Windows-এ `python3` নয়:** manifest-এর `"command": "python3"` Mac/Linux-এর জন্য। Windows-এ ডিফল্ট `pythonw`/`python` না মিললে `"command": "python"` করে নাও, তারপর `mcpb pack` আবার চালাও।

> `mcpb pack` ওই ফোল্ডারে চালাও যেখানে `manifest.json` আছে — নইলে "manifest not found" এরর আসবে।

### ধাপ ১১ — বাক্সটা নিজে টেস্ট করা, তারপর কাস্টমারকে দেওয়া

1. আগের ম্যানুয়াল config এন্ট্রি মুছে ফেলো
2. `.mcpb` ফাইলটা Claude Desktop-এ ড্র্যাগ-ড্রপ করো
3. ফর্মে URL ও key বসিয়ে **Install**
4. চ্যাটে টেস্ট প্রশ্ন করে দেখো

ঠিকঠাক কাজ করলে — এই একটা `.mcpb` ফাইল কাস্টমারকে পাঠাও। তার কাজ শুধু: ফাইল ডাবল-ক্লিক → ফর্ম পূরণ → Install। কোনো টার্মিনাল না।

---

## পার্ট ২ — একই রুমিকে CrewAI দিয়ে ব্যবহার করা

### প্রশ্ন: CrewAI-র জন্য আলাদা সার্ভার বানাতে হবে?

**না, আলাদা করে নতুন MCP সার্ভার বানানোর দরকার নেই।** রুমি (`server.py`) যেভাবে বানানো, সেটা একটা স্ট্যান্ডার্ড ভাষায় (MCP protocol) কথা বলে — Claude Desktop ডাকুক বা CrewAI-এর কোনো এজেন্ট, রুমি একই থাকে। শুধু CrewAI-কে শিখিয়ে দিতে হবে কীভাবে রুমির সাথে কথা বলতে হয়।

### গল্পটা এভাবে ভাবো

Claude Desktop ছিল রুমির একজন "মালিক"। এখন আমরা আরেকজন নতুন মালিক আনছি — একজন CrewAI **এজেন্ট**, নাম দিলাম **তানভীর**, যার কাজ হলো প্রতিদিন সকালে দোকানের স্টক চেক করে একটা রিমাইন্ডার লিখে দেওয়া। তানভীরও রুমিকে ভাড়া করবে, ঠিক Claude-এর মতোই।

### ধাপ ১ — CrewAI-র দরকারি লাইব্রেরি

একই `rumi_mcp_server` ফোল্ডারের venv-এই (বা নতুন একটা CrewAI প্রজেক্ট ফোল্ডারে, যেখান থেকে `server.py`-এর পাথ জানা থাকবে):

```bash
pip install crewai "crewai-tools[mcp]"
```

> আলাদা ফোল্ডারে করলে `crew_with_rumi.py`-তে `server.py`-এর **পূর্ণ পাথ** দিতে হবে — আপেক্ষিক পাথ দিলে `MCPServerAdapter` ভুল ফোল্ডার থেকে খুঁজবে।

### ধাপ ২ — তানভীরকে বানাও, রুমিকে তার টুলবক্সে যোগ করো

`crew_with_rumi.py` নামে নতুন ফাইল বানাও:

```python
import os
from mcp import StdioServerParameters
from crewai_tools import MCPServerAdapter
from crewai import Agent, Task, Crew, Process

# রুমিকে কোথায় পাওয়া যাবে, কীভাবে চালু করতে হবে — সেটা বলে দিচ্ছি
rumi_params = StdioServerParameters(
    command="/পূর্ণ/পাথ/rumi_mcp_server/venv/bin/python",
    args=["/পূর্ণ/পাথ/rumi_mcp_server/server.py"],
    env={
        **os.environ,
        "WOO_URL": "https://bondhurdokan.com",
        "WOO_CONSUMER_KEY": "ck_xxxx",
        "WOO_CONSUMER_SECRET": "cs_xxxx",
    },
)

# রুমির সাথে কানেকশন খুলে তার সব দক্ষতা (tools) নিয়ে নিচ্ছি
with MCPServerAdapter(rumi_params) as rumi_tools:
    print("রুমির কাছে এই দক্ষতাগুলো আছে:", [t.name for t in rumi_tools])

    tanvir = Agent(
        role="দোকান পর্যবেক্ষক",
        goal="প্রতিদিন স্টক চেক করে রিস্টক রিমাইন্ডার লেখা",
        backstory="তুমি তানভীর, রুমির কাছ থেকে তথ্য নিয়ে কাজ করো, নিজে থেকে কিছু বানাও না।",
        tools=rumi_tools,     # এখানেই রুমিকে তানভীরের হাতে তুলে দেওয়া হলো
        verbose=True,
    )

    check_stock_task = Task(
        description="দোকানের কোন প্রোডাক্টের স্টক কম আছে তা বের করে একটা ছোট রিস্টক রিমাইন্ডার লেখো।",
        expected_output="কয়েকটা বুলেট পয়েন্টে প্রোডাক্টের নাম ও কত পিস বাকি, শেষে একটা সংক্ষিপ্ত পরামর্শ।",
        agent=tanvir,
    )

    crew = Crew(
        agents=[tanvir],
        tasks=[check_stock_task],
        process=Process.sequential,
        verbose=True,
    )

    result = crew.kickoff()
    print(result)
```

| অংশ | কাজ |
| --- | --- |
| `StdioServerParameters` | রুমির python আর `server.py`-এর পাথ — Claude Desktop-এর config-এর মতোই |
| `MCPServerAdapter` | রুমিকে চালু করে তার ৩টা টুল `rumi_tools`-এ নিয়ে আসে |
| `env={...}` | রুমির প্রসেসে WooCommerce key পাঠায় |
| `tools=rumi_tools` | তানভীরের হাতে রুমির সব দক্ষতা |
| `with` ব্লক | কাজ শেষে রুমির প্রসেস নিজে থেকেই বন্ধ হয় |

> **Windows-এ পাথ:** `command` হবে `...\rumi_mcp_server\venv\Scripts\python.exe`, আর `args`-এ `server.py`-এর Windows পাথ।

> **`**os.environ` কেন?** এতে venv-এর `PATH` আর অন্যান্য জিনিস রুমির প্রসেসে যায়। এটা তোমার নিজের সার্ভার বলে ঝুঁকি নেই; কিন্তু কোনো **বাইরের** MCP সার্ভারে এভাবে পুরো environment দিও না — শুধু দরকারি variable দাও।

### ধাপ ৩ — চালিয়ে দেখা

```bash
python crew_with_rumi.py
```

ভেতরে ভেতরে যা হবে:

1. `MCPServerAdapter` রুমিকে চালু করবে (ঠিক Claude Desktop যেভাবে করতো)
2. তানভীর টাস্ক পেয়ে বুঝবে তার `get_low_stock_products` দক্ষতা লাগবে
3. রুমি দোকানে নক করে ডাটা আনবে, তানভীর সেটা পড়ে রিমাইন্ডার লিখবে

## মূল শিক্ষা

| প্রশ্ন | উত্তর |
| --- | --- |
| CrewAI-র জন্য নতুন সার্ভার? | **না** — একই `server.py`, কোনো কোড পরিবর্তন নেই |
| Claude Desktop কী চায়? | `.mcpb` বাক্স (সাধারণ ইউজারের জন্য, ক্লিক করে ইনস্টল) |
| CrewAI কী চায়? | শুধু `MCPServerAdapter` (ডেভেলপারের কোড থেকে সরাসরি কল) |
| দুটো কি আলাদা রুমি? | না — দুটোই একই রুমিকে ভাড়া করছে, শুধু আলাদা দুইজন "মালিক" |

**একই `server.py`** Claude Desktop-এও কাজ করে, CrewAI-তেও — কারণ MCP একটা **স্ট্যান্ডার্ড ভাষা**, কোনো নির্দিষ্ট প্রোডাক্টের নিজস্ব জিনিস না।

## সমস্যা হলে

| সমস্যা | সমাধান |
| --- | --- |
| `401 Unauthorized` | WooCommerce key/secret ভুল; নতুন key বানিয়ে `.env` আপডেট করো |
| `mcp: command not found` | venv activate করো; `pip install "mcp[cli]"` |
| `ModuleNotFoundError: crewai_tools` | `pip install crewai "crewai-tools[mcp]"` |
| `MCPServerAdapter` খুলছে না | `server.py`-এর পূর্ণ পাথ ঠিক আছে কিনা; venv-এর python দিয়ে চালাও |
| Claude Desktop-এ সার্ভার নেই | JSON valid কিনা; পাথ সঠিক কিনা; অ্যাপ রিস্টার্ট করেছ কিনা |
| `manifest not found` | `mcpb pack` ওই ফোল্ডারে চালাও যেখানে `manifest.json` |
| `.mcpb` ইনস্টল ফর্মে error | `manifest.json`-এর `entry_point` ঠিক আছে কিনা; `server/lib` ভরা কিনা |
| তানভীর নিজে থেকে তথ্য বানাচ্ছে | backstory-তে "রুমির কাছ থেকে তথ্য নাও, নিজে বানাও না" আরও জোরালো করো |

## চেকলিস্ট

- [ ] `server.py` বানানো, `mcp dev`-এ আসল ডাটা
- [ ] Claude Desktop-এ "স্টক কম?" প্রশ্নের উত্তর
- [ ] `mcpb pack` → `rumi-woocommerce.mcpb`
- [ ] `.mcpb` ইনস্টল করে নিজে টেস্ট
- [ ] `crew_with_rumi.py` চালিয়ে তানভীরের রিমাইন্ডার

➡️ পরের টপিক: [MCP Integration রেফারেন্স](/docs/mcp-integration/overview) — `mcps=[...]` DSL, HTTP/SSE ট্রান্সপোর্ট, টুল ফিল্টারিং আর নিরাপত্তার নিয়ম।