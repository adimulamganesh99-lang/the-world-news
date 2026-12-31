THE WORLD NEWS 2.0 — సెటప్ గైడ్

ఈ ZIP ఒక కొత్త Vercel-ready website starter. పాత project ఫైల్స్ అందుబాటులో లేనందున ఇది screenshots ఆధారంగా కొత్తగా రూపొందించిన version. మీ పాత files‌ను ఇది స్వయంగా మార్చదు.

1) ZIP extract చేయండి. index.html, styles.css, app.js, config.js, vercel.json, supabase-schema.sql కనిపిస్తాయి.
2) Supabase Dashboard తెరిచి SQL Editor లో supabase-schema.sql మొత్తం run చేయండి.
3) Supabase > Authentication > Users లో admin email/password user create చేయండి.
4) ఆ user UUID copy చేసి SQL ఫైల్ చివర ఇచ్చిన INSERT command లో UUID పెట్టి SQL Editor లో run చేయండి. Admin permission అప్పుడే వస్తుంది.
5) Supabase > Project Settings > API లో Project URL మరియు anon/public publishable key తీసుకోండి.
6) config.js లో SUPABASE_URL ఇప్పటికే మీ project URLతో నింపబడింది. SUPABASE_ANON_KEY స్థానంలో మీ Supabase Publishable/anon key పెట్టండి.
   ముఖ్యము: service_role/secret key ను config.js లో ఎప్పుడూ పెట్టవద్దు. Admin login తర్వాత admin_users పట్టికలో user UUID ఉందో లేదో కూడా verify అవుతుంది.
7) ఈ folder మొత్తాన్ని GitHub repository లో upload చేసి Vercel లో Import Project చేయండి. Framework Preset: Other. Build Command ఖాళీగా, Output Directory: . (root) ఉంచండి.
8) Deploy అయిన తర్వాత website తెరిచి Admin > Sign in ద్వారా login అవ్వండి. Admin dashboard లో news add/edit/delete చేయవచ్చు.

గమనికలు:
- ఈ starter లో admin-authenticated news management మరియు Supabase database ఉన్నాయి.
- నిజమైన ప్రపంచ live news feed ఆటోమేటిక్‌గా రావాలంటే NewsAPI/RSS provider లేదా మీ పాత /api/news backend అవసరం. API key లేనందున ఈ ZIPలో third-party live feed hardcode చేయలేదు.
- Language menu భారతీయ భాషలను చూపిస్తుంది; automatic article translation కోసం translation API/provider integration ఇంకా జోడించాలి.
- Public anon key browserలో ఉండటం సాధారణమే; కానీ RLS policies తప్పనిసరిగా అమలులో ఉండాలి.
- మీ పాత Supabase projectలో ఇప్పటికే news table ఉంటే schema run చేయడానికి ముందు backup తీసుకోండి.
