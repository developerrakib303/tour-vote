# ট্যুর ভোট

টিম ট্যুরের জায়গা বাছাইয়ের ভোট পেজ। সবাই নাম লিখে ভোট দেবেন, কিন্তু কে কোথায় ভোট দিয়েছেন তা শুধু আপনি (অ্যাডমিন) দেখতে পারবেন।

## কীভাবে কাজ করে

```
ভোটার (GitHub Pages পেজ) ──ভোট পাঠায়──▶ Google Apps Script ──লেখে──▶ আপনার Google Sheet (প্রাইভেট)
```

- **ওয়েবসাইট** (GitHub Pages): শুধু ভোট নেয়। ফলাফল দেখানোর কোনো কোড এখানে নেই।
- **Apps Script**: ভোট Sheet-এ লেখে। ভোট পড়ার কোনো রাস্তা রাখা হয়নি।
- **Google Sheet**: শুধু আপনার অ্যাকাউন্টে থাকে, কারো সাথে শেয়ার করা নেই। তাই ভোট শুধু আপনিই দেখবেন।

GitHub রিপোজিটরি পাবলিক হলেও সমস্যা নেই, কারণ ভোটগুলো GitHub-এ জমা হয় না।

## ফাইল

| ফাইল | কাজ |
|------|-----|
| `index.html`, `style.css`, `script.js` | ভোটের পেজ |
| `images/` | জায়গাগুলোর ছবি (Wikimedia Commons, ক্রেডিট নিচে দেখুন) |
| `apps-script/Code.gs` | Google Sheet-এ বসানোর কোড |

---

## ধাপ ১: Google Sheet আর Apps Script সেটআপ (একবার)

1. [sheets.new](https://sheets.new) খুলে একটি নতুন Google Sheet বানান। নাম দিন, যেমন `Tour Vote`।
   এই Sheet **কারো সাথে শেয়ার করবেন না।**
2. মেনু থেকে **Extensions → Apps Script** খুলুন।
3. সেখানে যে কোড আছে সব মুছে `apps-script/Code.gs` ফাইলের পুরো কোড পেস্ট করুন। **Save** (💾) চাপুন।
4. উপরের ফাংশন লিস্ট থেকে `setup` বেছে **Run** চাপুন।
   - অনুমতি চাইবে: **Review permissions** → আপনার অ্যাকাউন্ট → "Google hasn't verified this app" এলে **Advanced → Go to … (unsafe)** → **Allow**।
     (এটা আপনার নিজের বানানো স্ক্রিপ্ট, তাই এই সতর্কবার্তা স্বাভাবিক।)
   - Sheet-এ এখন `Votes` আর `Results` নামে দুটি ট্যাব দেখবেন।
5. **Deploy → New deployment** চাপুন।
   - ⚙️ আইকন থেকে টাইপ: **Web app**
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
   - **Deploy** চাপুন, তারপর **Web app URL** কপি করুন (শেষে `/exec` থাকবে)।

> "Who has access: Anyone" মানে যে কেউ ভোট **পাঠাতে** পারবে। ভোট **দেখার** কোনো উপায় এই URL দিয়ে নেই।

## ধাপ ২: URL ওয়েবসাইটে বসান

`script.js` খুলুন, উপরের এই লাইনটি বদলান:

```js
var SCRIPT_URL = 'PASTE_YOUR_WEB_APP_URL_HERE';
```

কপি করা URL বসিয়ে দিন:

```js
var SCRIPT_URL = 'https://script.google.com/macros/s/AKfycb.../exec';
```

## ধাপ ৩: GitHub Pages-এ পাবলিশ

1. GitHub-এ একটি নতুন রিপোজিটরি বানান (যেমন `tour-vote`)।
2. **Add file → Upload files** দিয়ে এই ফোল্ডারের সব ফাইল আর `images` ফোল্ডার আপলোড করে **Commit** করুন।
3. রিপোজিটরির **Settings → Pages** এ যান।
   - **Source:** `Deploy from a branch`
   - **Branch:** `main`, ফোল্ডার `/ (root)` → **Save**
4. ১-২ মিনিট পর লিংক পাবেন: `https://<আপনার-username>.github.io/tour-vote/`
   এই লিংক সবার সাথে শেয়ার করুন।

## ধাপ ৪: নিজে একবার টেস্ট করুন

পেজ খুলে নিজের নাম দিয়ে একটি ভোট দিন। Sheet-এর `Votes` ট্যাবে নতুন সারি আসলে সব ঠিক আছে।
টেস্ট ভোটটি পরে Sheet থেকে সারিটি ডিলিট করে মুছে দিন।

---

## ফলাফল দেখা (শুধু আপনি)

- **`Results` ট্যাব:** কোন জায়গায় কত ভোট আর একটি বার চার্ট, নিজে থেকে আপডেট হয়।
- **`Votes` ট্যাব:** কে, কখন, কোন জায়গায় ভোট দিয়েছেন।

মোবাইলে Google Sheets অ্যাপ থেকেও দেখতে পারবেন।

## ভোট বন্ধ করা

`Code.gs`-এ `var VOTING_OPEN = true;` কে `false` করুন, Save করুন, তারপর:
**Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**।
URL একই থাকবে, ওয়েবসাইটে কিছু বদলাতে হবে না। এরপর কেউ ভোট দিতে গেলে "ভোট নেওয়া শেষ হয়ে গেছে" দেখবে।

> `Code.gs`-এ যেকোনো পরিবর্তনের পর এভাবে **New version** দিয়ে deploy না করলে পরিবর্তন কাজ করবে না।

## জায়গা যোগ বা বদল করা

তিন জায়গায় নাম হুবহু এক হতে হবে:
1. `index.html`-এ নতুন `<label class="dest">…</label>` ব্লক (`value="…"`)
2. `script.js`-এর `PHOTOS` লিস্ট
3. `Code.gs`-এর `DESTINATIONS` লিস্ট, তারপর `setup` আবার চালান আর New version deploy করুন

## কী কী সুরক্ষা আছে, আর সীমাবদ্ধতা

- একই নামে দুইবার ভোট দেওয়া যায় না (বড়-ছোট হাতের অক্ষর বা বাড়তি স্পেস বদলালেও ধরা পড়ে)।
- একই ব্রাউজার থেকে আবার পেজ খুললে "আগেই ভোট দেওয়া হয়েছে" দেখায়।
- লুকানো একটি ফিল্ড দিয়ে স্প্যাম-বটের ভোট বাদ পড়ে।
- নামের শুরুতে `=` ইত্যাদি দিয়ে Sheet-এ ফর্মুলা ঢোকানো যায় না।

**সীমাবদ্ধতা:** লগইন ছাড়া পোল, তাই কেউ চাইলে অন্য নাম লিখে আরেকটি ভোট দিতে পারে।
টিমের ভেতরের পোলের জন্য এটা সাধারণত যথেষ্ট। সন্দেহজনক নাম দেখলে `Votes` ট্যাব থেকে সারিটি মুছে দিন, `Results` নিজে থেকে ঠিক হয়ে যাবে।

## ছবির কৃতজ্ঞতা

সব ছবি Wikimedia Commons থেকে নেওয়া, ওয়েবের জন্য ছোট করা হয়েছে। লাইসেন্সের শর্ত অনুযায়ী ফটোগ্রাফারের নাম এখানে রাখা হলো, এই অংশ মুছবেন না।

| জায়গা | ফটোগ্রাফার | লাইসেন্স |
|--------|-----------|---------|
| সিলেট | [Mar11](https://commons.wikimedia.org/wiki/File:Sreemangal_tea_garden_2017-08-20.jpg) | CC BY-SA 4.0 |
| কক্সবাজার | [Tareq Uddin Ahmed](https://commons.wikimedia.org/wiki/File:Cox%27s_Bazar_(45206249491).jpg) | CC BY 2.0 |
| সুন্দরবন | [Shihabur Rahman](https://commons.wikimedia.org/wiki/File:Save_the_sundarbans_20.jpg) | CC BY-SA 4.0 |
| সেন্ট মার্টিন | [Crysis Rubel, cropped by JamesA](https://commons.wikimedia.org/wiki/File:Saint_Martins_Island_with_boats_in_foreground.jpg) | CC BY 2.0 |
| বান্দরবান | [Faisal Akram](https://commons.wikimedia.org/wiki/File:Goodmorning_Keokaradang_(6830453822).jpg) | CC BY-SA 2.0 |

