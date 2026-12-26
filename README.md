# কথা — Browser Voice Agent

একটি dependency-free বাংলা ভয়েস এজেন্ট। Chrome বা Edge ব্রাউজারে চালাতে হলে HTTPS অথবা localhost প্রয়োজন।

## অনলাইন ডেমো

GitHub Pages deployment চালু হলে <https://electronicdhk.github.io/MAH-MEGA-GROUP/> থেকে অ্যাপটি ব্যবহার করা যাবে।

## চালু করুন

```bash
python3 -m http.server 4173
```

এরপর ব্রাউজারে <http://localhost:4173> খুলুন। মাইক্রোফোনের অনুমতি দিয়ে নিচের বড় নীল বাটনে ট্যাপ করুন।

## বাস্তব প্রয়োগ

এটি ব্রাউজারের built-in Speech Recognition ও Speech Synthesis API ব্যবহার করে। বর্তমান ডেমোটি স্থানীয় নিয়মে সময়, পরিচয় ও সাধারণ কথোপকথন করে। OpenAI বা অন্য AI API যুক্ত করতে `app.js`-এর `findAnswer()` ফাংশনটি replace করা যায়।