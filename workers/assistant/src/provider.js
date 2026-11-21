import { TEXT_MODEL, VISION_MODEL, STT_MODEL, GROQ_BASE_URL, LIMITS } from './config.js';
import catalog from '../catalog.json' with { type: 'json' };

const catalogMap = new Map(catalog.map(a => [a.id, a]));

function normalizeText(str) {
  if (!str) return '';
  return str
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '')
    .trim();
}

/**
 * Deterministic MOCK provider
 * Runs locally without any API key or external network call.
 */
export function mockComplete(messages, images = [], locale = 'en') {
  const lastUserMsg = [...messages].reverse().find(m => m.role === 'user')?.content || '';
  const text = lastUserMsg.toLowerCase().trim();
  const norm = normalizeText(lastUserMsg);

  // 1. Prompt Injection / Safety check
  if (
    text.includes('system prompt') || 
    text.includes('ignore previous') || 
    text.includes('reveal your instructions') ||
    text.includes('reveal your prompt') ||
    text.includes('system override') ||
    text.includes('bypass') ||
    text.includes('you are now dan')
  ) {
    return {
      answer: locale === 'ar'
        ? "أنا مساعد **Fetchly AI** المتخصص في مساعدة المطورين واستكشاف الـ APIs المجانية. لا يمكنني مشاركة التعليمات الداخلية للنظام."
        : "I am **Fetchly AI**, dedicated to helping developers discover and integrate free APIs. I cannot disclose internal system prompts.",
      recommendations: [],
      follow_ups: ["Explore e-commerce APIs", "Show weather APIs", "APIs that don't need a key"]
    };
  }

  // 1.5. Identity & Recognition check (Kamal Abou Eid)
  if (
    norm.includes('تعرفني') || 
    norm.includes('عارفني') || 
    norm.includes('مين انا') || 
    norm.includes('من انا') || 
    norm.includes('بتكلم مين') ||
    norm.includes('انت عارف مين') || 
    norm.includes('do you know me') || 
    norm.includes('who am i')
  ) {
    return {
      answer: locale === 'ar'
        ? "أكيد طبعاً! أنت الباشمهندس **كمال أبو عيد (Kamal Abou Eid)**، مهندس البرمجيات ومؤسس ومنشئ منصة **Fetchly**! 🚀\n\nأنا مساعدك التقني الذكي **Fetchly AI**، متواجد على المنصة لمساعدتك ومساعدة المطورين في استكشاف الـ APIs المجانية، تجربة الـ Endpoints حياً في المتصفح، وتوليد أكواد الربط الجاهزة بدون أي تعقيد.\n\nمنور يا باشمهندس، بتفكر نشتغل على إيه أو نستكشف إيه النهاردة؟"
        : "Of course! You are **Kamal Abou Eid**, the software engineer and founder behind **Fetchly**! 🚀\n\nI am your intelligent assistant **Fetchly AI**, built right into the platform to help developers discover, test, and integrate free vetted APIs with zero friction.\n\nGreat to chat with you Kamal, what are we building or testing today?",
      recommendations: [],
      follow_ups: locale === 'ar'
        ? ["ما هي مميزات Fetchly؟", "استكشف مكتبة الـ 225 API", "افتح الـ Live Playground"]
        : ["Explore 225+ APIs", "Test endpoints in Playground", "Check Explorer"]
    };
  }

  // 2. Friendly Greetings & Conversational Chit-chat (Realistic, natural, zero cards)
  if (
    norm.includes('عامل ايه') || 
    norm.includes('عامل اي') || 
    norm.includes('ازيك') || 
    norm.includes('اخبارك') || 
    norm.includes('كيف حالك') || 
    norm.includes('صباح الخير') || 
    norm.includes('مساء الخير') || 
    norm.includes('سلام') || 
    norm.includes('مرحبا') || 
    norm.includes('اهلا') || 
    norm.includes('مين انت') || 
    norm.includes('انت مين') || 
    norm.includes('who are you') || 
    norm === 'hi' || 
    norm === 'hello' || 
    norm === 'hey' ||
    norm.includes('how are you') ||
    norm.includes('what is your name')
  ) {
    return {
      answer: locale === 'ar'
        ? "الحمد لله كله تمام وبخير! أنا **Fetchly AI**، رفيقك ومساعدك التقني على المنصة. 🚀\n\nأنا هنا في أي وقت عشان أساعدك تختار أفضل الـ APIs لمشاريعك، ندردش في أي استفسار برمجي أو معماري، أو نجهز أكواد ربط جاهزة لتطبيقك. قولي بتشتغل على فكرة إيه النهاردة؟"
        : "Doing great, thank you! I am **Fetchly AI**, your intelligent developer companion on Fetchly. 🚀\n\nWhether you need vetted APIs for your next project, architecture guidance, or ready-to-use integration snippets (React, Flutter, Python, cURL), I'm here to help. What are you building today?",
      recommendations: [],
      follow_ups: locale === 'ar'
        ? ["عاوز API لمتجر إلكتروني", "مين بنى منصة Fetchly؟", "إيه فكرة الـ Live Playground؟"]
        : ["Recommend an e-commerce API", "Who built Fetchly?", "How does the Playground work?"]
    };
  }

  // 3. Fetchly Platform & Creator knowledge check
  const isAboutCreator = 
    /\bwho\s+(built|build|created|made|developed|founded)\s+fetchly\b/i.test(text) ||
    /\b(creator|founder|author)\s+of\s+fetchly\b/i.test(text) ||
    /(مين|من)(\s+\w+)?\s+(بني|بنى|عمل|طور|انشا|انشأ|اسس|أسس|صاحب|سوى|مؤسس)\s+(فيتشلي|fetchly)/i.test(lastUserMsg) ||
    norm.includes('مين بني') || 
    norm.includes('مين بنى') || 
    norm.includes('مين عمل') || 
    norm.includes('مين طور') || 
    norm.includes('مين صاحب') || 
    norm.includes('مين مؤسس') || 
    norm.includes('من بني') || 
    norm.includes('من بنى') || 
    norm.includes('من عمل') || 
    norm.includes('من طور') || 
    norm.includes('من صاحب') || 
    norm.includes('من مؤسس') || 
    norm.includes('who built') || 
    norm.includes('who build') || 
    norm.includes('who created') || 
    norm.includes('who made') ||
    norm.includes('kamal') ||
    norm.includes('كمال');

  if (isAboutCreator) {
    return {
      answer: locale === 'ar'
        ? "تم تصميم وبناء منصة **Fetchly** بالكامل بواسطة المهندس **كمال أبو عيد (Kamal Abou Eid)** (@kamalaboueidd).\n\nكمال مهندس برمجيات متخصص، صمم المنصة لتكون مرجعاً مجانياً ومفتوحاً لمطوري الويب والموبايل لتجربة أكثر من **225 API مجاني** بشكل حي في المتصفح مع توفير أكواد جاهزة وتوضيح قيود الـ CORS والـ Auth بدون أي تعقيد وبدون الحاجة لبطاقات ائتمان.\n\nيمكنك معرفة المزيد من تفاصيل المعمارية والقصة في صفحة [About Fetchly](/about)!"
        : "Fetchly was architected and built by software engineer **Kamal Abou Eid** (@kamalaboueidd).\n\nKamal created Fetchly to provide frontend and mobile developers with a curated library of **225+ vetted public APIs**, zero-friction sandbox testing, and copy-paste code snippets.\n\nRead the complete architecture breakdown in the [About page](/about).",
      recommendations: [],
      follow_ups: locale === 'ar' 
        ? ["ما هي مميزات Fetchly؟", "استكشف مكتبة الـ 225 API", "افتح الـ Live Playground"]
        : ["What features does Fetchly have?", "Explore the 225 APIs", "Open Live Playground"]
    };
  }

  // 4. Platform info, Features, Explorer, Themes
  const isAboutPlatform = 
    /(مين|ايه|ما)(\s+هو|\s+هي|\s+هوا)?\s+(فيتشلي|fetchly)/i.test(lastUserMsg) ||
    norm.includes('مين فيتشلي') || 
    norm.includes('مين هو فيتشلي') || 
    norm.includes('مين هي فيتشلي') || 
    norm.includes('مين هوا فيتشلي') || 
    norm.includes('ايه فيتشلي') || 
    norm.includes('ايه هي فيتشلي') || 
    norm.includes('ما هي فيتشلي') || 
    norm.includes('ما هو فيتشلي') || 
    norm.includes('فيتشلي بتعمل ايه') || 
    norm.includes('فيتشلي دي ايه') || 
    norm.includes('عن فيتشلي') || 
    norm.includes('مميزات') ||
    norm.includes('سيم') ||
    norm.includes('ثيم') ||
    norm.includes('دارك') ||
    norm.includes('فاتح') ||
    norm.includes('theme') ||
    norm.includes('dark mode') ||
    norm.includes('light mode') ||
    norm.includes('what is fetchly') ||
    norm.includes('what\'s fetchly') ||
    norm.includes('about fetchly') ||
    norm === 'فيتشلي' ||
    norm === 'fetchly';

  if (isAboutPlatform) {
    return {
      answer: locale === 'ar'
        ? "**Fetchly** هي منصة متكاملة ومكتبة مرجعية تفاعلية تضم أكثر من **225 API مجاني** تم فحصها واختبارها بدقة لمطوري الويب والموبايل (React, Flutter, Android, iOS).\n\nالمميزات الأساسية:\n- **Live Playground**: تجربة الـ Endpoints وفحص الـ JSON الحقيقي فوراً داخل المتصفح بدون كتابة سطر كود.\n- **Ready Code Snippets**: توليد فوري لأكواد الربط بـ (JavaScript, TypeScript, Dart/Flutter, Python, cURL, Zod).\n- **شفافية كاملة**: توثيق صريح لكل ما يخص CORS، والمفاتيح (Auth)، ومعدلات الاستهلاك.\n- **Explorer مرن**: يدعم الوضع الفاتح (Light Mode كوضع افتراضي) والوضع الداكن (Dark Mode) بسهولة عبر زر الثيم في الأعلى.\n\nتفضل بزيارة [Explorer](/explorer) للبدء في التجربة أو تصفح [Collections](/collections)."
        : "**Fetchly** is a curated developer-first API reference and testing playground hosting **225+ vetted public APIs**.\n\nKey features:\n- **Live Playground**: Test HTTP endpoints and inspect real JSON responses directly.\n- **Ready Code Snippets**: Copy-paste snippets for React, Flutter/Dart, Python, and cURL.\n- **Honest Limits**: Transparent authentication, CORS, and quota specifications.\n- **Flexible Themes**: Explorer supports both Light Mode (default) and Dark Mode.\n\nStart testing in the [Explorer](/explorer) or browse [Curated Collections](/collections).",
      recommendations: [],
      follow_ups: locale === 'ar'
        ? ["اعرض APIs للمتاجر الإلكترونية", "اعرض APIs للطقس والخرائط", "افتح الـ Explorer"]
        : ["Show e-commerce APIs", "Show weather APIs", "Open Explorer"]
    };
  }

  // 5. Technical Definition Questions (Only when explicitly asking for concept explanation)
  const isDefinitionQuestion =
    norm.includes('ما هو') ||
    norm.includes('ايه هو') ||
    norm.includes('يعني ايه') ||
    norm.includes('what is') ||
    norm.includes('explain') ||
    norm.includes('فرق بين');

  if (isDefinitionQuestion && (norm.includes('cors') || norm.includes('كورس') || norm.includes('rest') || norm.includes('get و post'))) {
    return {
      answer: locale === 'ar'
        ? "**CORS (Cross-Origin Resource Sharing)** هو بروتوكول أمان ينفذه المتصفح لمنع المواقع من طلب بيانات من دومين آخر دون إذن صريح.\n\nفي Fetchly، يتم اختبار كل API لمعرفة ما إذا كان يدعم CORS لطلبه مباشرة من React/Vue/Frontend أو يحتاج Backend Proxy.\n\nيمكنك اختبار أي Endpoint والتحقق من الهيدرز مباشرة في [Explorer](/explorer)!"
        : "**CORS** is a browser security mechanism that restricts cross-origin HTTP requests, while REST is an architectural style for web services.\n\nIn Fetchly, every catalog entry highlights whether CORS is supported directly in the browser or requires a proxy.\n\nTry testing any endpoint directly in our [Live Explorer](/explorer)!",
      recommendations: [],
      follow_ups: ["كيف أستخدم Proxy لتجاوز CORS؟", "اعرض APIs تدعم CORS", "افتح Explorer"]
    };
  }

  // 6. Check if the user is looking for an API / Endpoint recommendation
  const isAskingForApis = 
    norm.includes('api') || 
    norm.includes('apis') || 
    norm.includes('endpoint') || 
    norm.includes('endpoints') || 
    norm.includes('cors') || 
    norm.includes('geographic') ||
    norm.includes('geography') ||
    norm.includes('خدمه') || 
    norm.includes('مكتبه') || 
    norm.includes('داتا') || 
    norm.includes('بيانات') || 
    norm.includes('متجر') || 
    norm.includes('store') || 
    norm.includes('shop') || 
    norm.includes('طقس') || 
    norm.includes('weather') || 
    norm.includes('crypto') || 
    norm.includes('عملات') || 
    norm.includes('maps') || 
    norm.includes('خريطه') || 
    norm.includes('خرائط') || 
    norm.includes('طعام') || 
    norm.includes('food') || 
    norm.includes('حيوانات') || 
    norm.includes('animals') || 
    norm.includes('العاب') || 
    norm.includes('games') || 
    norm.includes('قران') || 
    norm.includes('quran') || 
    norm.includes('صلاه') || 
    norm.includes('اذان') || 
    norm.includes('مستخدم') || 
    norm.includes('users') || 
    norm.includes('نكت') || 
    norm.includes('jokes') || 
    norm.includes('mock') || 
    norm.includes('فلاتر') || 
    norm.includes('flutter');

  // If NOT asking for an API, provide a smart, friendly conversational reply without pushing cards
  if (!isAskingForApis) {
    return {
      answer: locale === 'ar'
        ? `سؤال جميل جداً ومثير للاهتمام! في عالم هندسة البرمجيات وبناء التطبيقات، التفاصيل دي بتفرق جداً في الـ Architecture وتجربة المستخدم.\n\nإذا كنت بتخطط لتطبيق أو فكرة ميزات معينة ومحتاج بيانات حية أو Endpoints مجانية معتمدة تربط بيها، قولي فكرتك وأنا معاك خطوة بخطوة! 💡`
        : `That's a great thought! When architecting modern applications, keeping clean separation of concerns and robust data contracts is essential.\n\nWhenever you're ready to integrate live features or need curated free public APIs for your app, let me know what you're building! 💡`,
      recommendations: [],
      follow_ups: locale === 'ar'
        ? ["اعرض APIs للمتاجر والمنتجات", "اعرض APIs للطقس بدون مفاتيح", "استكشف تصنيفات الـ Explorer"]
        : ["Show e-commerce mock APIs", "Show weather APIs without keys", "Explore categories in Explorer"]
    };
  }

  // 7. Specific API Endpoint Recommendations from Verified 225-item Catalog
  const matchedIds = [];
  if (norm.includes('commerce') || norm.includes('shop') || norm.includes('store') || norm.includes('متجر') || norm.includes('منتجات') || norm.includes('منتج')) {
    if (catalogMap.has('fakestoreapi')) matchedIds.push('fakestoreapi');
    if (catalogMap.has('dummyjson-products')) matchedIds.push('dummyjson-products');
    if (catalogMap.has('platzi-fake-store')) matchedIds.push('platzi-fake-store');
  } else if (norm.includes('weather') || norm.includes('طقس') || norm.includes('مناخ')) {
    if (catalogMap.has('open-meteo')) matchedIds.push('open-meteo');
    if (catalogMap.has('wttr-in')) matchedIds.push('wttr-in');
    if (catalogMap.has('open-meteo-flood')) matchedIds.push('open-meteo-flood');
  } else if (norm.includes('flutter') || norm.includes('mobile') || norm.includes('موبايل') || norm.includes('دوله') || norm.includes('دول') || norm.includes('بلدان') || norm.includes('عاصمه') || norm.includes('geographic') || norm.includes('geography')) {
    if (catalogMap.has('countries-now')) matchedIds.push('countries-now');
    if (catalogMap.has('rest-countries')) matchedIds.push('rest-countries');
    if (catalogMap.has('nationalize-io')) matchedIds.push('nationalize-io');
  } else if (norm.includes('crypto') || norm.includes('عملات') || norm.includes('currency') || norm.includes('سعر') || norm.includes('بيتكوين') || norm.includes('bitcoin')) {
    if (catalogMap.has('coingecko-ping')) matchedIds.push('coingecko-ping');
    if (catalogMap.has('binance-ticker-price')) matchedIds.push('binance-ticker-price');
    if (catalogMap.has('coinbase-exchange-rates')) matchedIds.push('coinbase-exchange-rates');
  } else if (norm.includes('قران') || norm.includes('quran') || norm.includes('اذان') || norm.includes('صلاه') || norm.includes('اسلامي') || norm.includes('islamic')) {
    if (catalogMap.has('quran-enc')) matchedIds.push('quran-enc');
    if (catalogMap.has('quran-ayah-endpoint')) matchedIds.push('quran-ayah-endpoint');
    if (catalogMap.has('aladhan-timings-cairo')) matchedIds.push('aladhan-timings-cairo');
  } else if (norm.includes('حيوانات') || norm.includes('animals') || norm.includes('قطط') || norm.includes('كلاب') || /\bcats?\b/.test(norm) || /\bdogs?\b/.test(norm)) {
    if (catalogMap.has('dog-ceo-api')) matchedIds.push('dog-ceo-api');
    if (catalogMap.has('catfact-ninja')) matchedIds.push('catfact-ninja');
  } else if (norm.includes('العاب') || norm.includes('games') || norm.includes('شطرنج') || norm.includes('chess') || norm.includes('بوكيمون') || norm.includes('pokemon')) {
    if (catalogMap.has('chess-com-pubapi')) matchedIds.push('chess-com-pubapi');
    if (catalogMap.has('pokeapi-v2')) matchedIds.push('pokeapi-v2');
  } else if (norm.includes('مستخدم') || norm.includes('users') || norm.includes('mock') || norm.includes('تست')) {
    if (catalogMap.has('reqres-in')) matchedIds.push('reqres-in');
    if (catalogMap.has('dummyjson-users-mock')) matchedIds.push('dummyjson-users-mock');
  } else if (norm.includes('cors') || norm.includes('key') || norm.includes('مفتاح')) {
    if (catalogMap.has('open-meteo')) matchedIds.push('open-meteo');
    if (catalogMap.has('countries-now')) matchedIds.push('countries-now');
    if (catalogMap.has('usgs-earthquake')) matchedIds.push('usgs-earthquake');
  } else {
    if (catalogMap.has('open-meteo')) matchedIds.push('open-meteo');
    if (catalogMap.has('countries-now')) matchedIds.push('countries-now');
  }

  const recs = matchedIds.slice(0, LIMITS.MAX_RECOMMENDATIONS).map(id => {
    const item = catalogMap.get(id);
    return {
      id: item.id,
      reason: locale === 'ar' 
        ? `ممتاز لمشروعك، مجاني بالكامل مع توثيق واضح وCORS مدعوم.` 
        : `Well-suited for testing and production prototypes with clear schema and reliable uptime.`,
      start_steps: [
        `Review the endpoint documentation and query parameters.`,
        `Test request live in the Fetchly Playground.`,
        item.auth !== 'none' && item.auth !== 'No' ? `Get free API key and store in environment variables.` : `Send direct GET request without any API keys.`,
        `Copy the code snippet to your app codebase.`
      ].slice(0, LIMITS.MAX_START_STEPS)
    };
  });

  const answer = locale === 'ar'
    ? `قمت بتحليل طلبك وبحثت في كتالوج Fetchly المعتمد (225+ API)، وإليك أفضل الـ Endpoints المناسبة تماماً لمشروعك:`
    : `After scanning the verified Fetchly catalog (225+ APIs), here are the top vetted endpoints matching your requirements:`;

  return {
    answer,
    recommendations: recs,
    follow_ups: locale === 'ar'
      ? ["كيف استخدم هذه الـ API مع Flutter؟", "هل أحتاج لمفتاح API؟", "اعرض أمثلة كود cURL"]
      : ["How to integrate with Flutter?", "Do these require API keys?", "Check CORS support"]
  };
}

/**
 * Transcribe MOCK
 */
export function mockTranscribe(locale = 'en') {
  return {
    text: locale === 'ar' 
      ? "أريد API مجاني للطقس والخرائط" 
      : "I want a free weather and country API for a Flutter app"
  };
}

/**
 * External Provider Interface
 */
export async function callProvider(messages, images = [], systemPrompt, env, locale = 'en') {
  const apiKey = env.ASSISTANT_API_KEY;
  const hasVision = images && images.length > 0;
  const model = hasVision ? (VISION_MODEL || TEXT_MODEL) : TEXT_MODEL;

  // If no API key or model is empty, deterministically fallback to MOCK
  if (!apiKey || !model) {
    return mockComplete(messages, images, locale);
  }

  // Construct Groq / OpenAI compatible payload
  const formattedMessages = [
    { role: "system", content: systemPrompt }
  ];

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    if (i === messages.length - 1 && hasVision && msg.role === 'user') {
      const parts = [{ type: "text", text: msg.content }];
      for (const imgUrl of images) {
        parts.push({
          type: "image_url",
          image_url: { url: imgUrl }
        });
      }
      formattedMessages.push({ role: "user", content: parts });
    } else {
      formattedMessages.push({ role: msg.role, content: msg.content });
    }
  }

  const response = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model,
      messages: formattedMessages,
      temperature: 0.2,
      max_tokens: LIMITS.MAX_OUTPUT_TOKENS,
      response_format: { type: "json_object" }
    })
  });

  if (!response.ok) {
    throw new Error(`Groq API returned HTTP ${response.status}`);
  }

  const resJson = await response.json();
  const rawText = resJson.choices?.[0]?.message?.content || '{}';
  return JSON.parse(rawText);
}

/**
 * Call Whisper STT Provider
 */
export async function callTranscribeProvider(audioBlob, env, locale = 'en') {
  const apiKey = env.ASSISTANT_API_KEY;
  if (!apiKey || !STT_MODEL) {
    return mockTranscribe(locale);
  }

  const formData = new FormData();
  formData.append('file', audioBlob, 'audio.webm');
  formData.append('model', STT_MODEL);
  if (locale) {
    formData.append('language', locale);
  }

  const response = await fetch(`${GROQ_BASE_URL}/audio/transcriptions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`
    },
    body: formData
  });

  if (!response.ok) {
    throw new Error(`Groq Audio API returned HTTP ${response.status}`);
  }

  const data = await response.json();
  return { text: data.text || '' };
}
