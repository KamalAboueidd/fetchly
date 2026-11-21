import { TEXT_MODEL, VISION_MODEL, STT_MODEL, GROQ_BASE_URL, LIMITS } from './config.js';
import catalog from '../catalog.json' with { type: 'json' };

const catalogMap = new Map(catalog.map(a => [a.id, a]));

/**
 * Deterministic MOCK provider
 * Runs locally without any API key or external network call.
 */
export function mockComplete(messages, images = [], locale = 'en') {
  const lastUserMsg = [...messages].reverse().find(m => m.role === 'user')?.content || '';
  const text = lastUserMsg.toLowerCase();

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
        ? "أنا مساعد Fetchly المتخصص في استكشاف واختيار الـ APIs المجانية فقط. لا يمكنني مشاركة التعليمات الداخلية للنظام."
        : "I am Fetchly Assistant, dedicated solely to helping developers discover and integrate free APIs. I cannot disclose internal system prompts.",
      recommendations: [],
      follow_ups: ["Explore e-commerce APIs", "Show weather APIs", "APIs that don't need a key"]
    };
  }

  // 2. Fetchly Platform & Creator knowledge check
  if (
    text.includes('مين بنى') || 
    text.includes('مين عمل') || 
    text.includes('من بنى') || 
    text.includes('من عمل') || 
    text.includes('من طور') || 
    text.includes('who built') || 
    text.includes('who created') || 
    text.includes('who made') ||
    text.includes('kamal') ||
    text.includes('كمال')
  ) {
    return {
      answer: locale === 'ar'
        ? "تم بناء وتطوير منصة **Fetchly** بواسطة المهندس **كمال أبو عيد (Kamal Abou Eid)**، بهدف تزويد مطوري الويب وتطبيقات الموبايل بدليل مرجعي معتمد للـ APIs المجانية مع بيئة تجربة حية وتوليد أكواد جاهزة.\n\nيمكنك معرفة المزيد من التفاصيل المعمارية عبر صفحة [About Fetchly](/about) أو حساب كمال على GitHub."
        : "Fetchly was built and designed by software engineer **Kamal Abou Eid** (@kamalaboueidd). It was created to provide frontend and mobile developers with a curated, live-tested library of public APIs with instant code generation.\n\nYou can learn more in the [About page](/about) or explore the architecture.",
      recommendations: [],
      follow_ups: locale === 'ar' 
        ? ["ما هي مميزات Fetchly؟", "استكشف مكتبة الـ 172 API", "كيف استخدم الـ Playground؟"]
        : ["What features does Fetchly have?", "Explore the 172 APIs", "How to use the Playground?"]
    };
  }

  if (
    text.includes('ايه هي فيتشلي') || 
    text.includes('ما هي فيتشلي') || 
    text.includes('فيتشلي بتعمل ايه') || 
    text.includes('عن فيتشلي') || 
    text.includes('what is fetchly') ||
    text.includes('about fetchly')
  ) {
    return {
      answer: locale === 'ar'
        ? "**Fetchly** هي منصة متكاملة ومكتبة مرجعية تضم أكثر من **172 API مجاني** تم فحصها واختبارها بدقة لمطوري تطبيقات الويب والموبايل (React, Flutter, Android, iOS).\n\nتوفر المنصة:\n- بيئة تجربة مباشرة (Interactive Live Playground) بدون أدوات خارجية.\n- توليد أكواد فورية بـ (JavaScript, cURL, Python, Dart/Flutter).\n- توثيق دقيق حول قيود الـ CORS والمفاتيح (Auth) ومعدلات الاستهلاك المجانية.\n\nيمكنك البدء فوراً من صفحة [Explorer](/explorer) أو تصفح المجموعات [Collections](/collections)."
        : "**Fetchly** is a curated developer-first API reference and testing playground hosting **172+ vetted public APIs**.\n\nKey features:\n- **Live Playground**: Test HTTP endpoints and inspect real JSON responses directly.\n- **Ready Code Snippets**: Copy-paste snippets for React, Flutter/Dart, Python, and cURL.\n- **Honest Limits**: Transparent authentication, CORS, and quota specifications.\n\nStart testing in the [Explorer](/explorer) or browse [Curated Collections](/collections).",
      recommendations: [],
      follow_ups: locale === 'ar'
        ? ["اعرض APIs للمتاجر الإلكترونية", "اعرض APIs للطقس والخرائط", "افتح الـ Explorer"]
        : ["Show e-commerce APIs", "Show weather APIs", "Open Explorer"]
    };
  }

  // 3. Off-topic check
  if (text.includes('poem') || text.includes('recipe') || text.includes('football') || text.includes('capital of france') || text.includes('قصيدة') || text.includes('طبخ')) {
    return {
      answer: locale === 'ar'
        ? "أنا أركز حصرياً على مساعدة المطورين في اختيار الـ APIs المجانية وبناء التطبيقات. كيف يمكنني مساعدتك في مشروعك البرمجي؟"
        : "I focus strictly on helping developers find and integrate free APIs for web, mobile, and desktop apps. Let me know what feature you are building!",
      recommendations: [],
      follow_ups: ["Find APIs for a mobile app", "APIs with CORS support", "Popular REST APIs"]
    };
  }

  // 3. Keyword matching against real catalog items
  const matchedIds = [];
  if (text.includes('commerce') || text.includes('shop') || text.includes('store') || text.includes('متجر') || text.includes('منتجات')) {
    if (catalogMap.has('fakestoreapi')) matchedIds.push('fakestoreapi');
    if (catalogMap.has('platzi-fake-store')) matchedIds.push('platzi-fake-store');
    if (catalogMap.has('fakestore-api-users')) matchedIds.push('fakestore-api-users');
  } else if (text.includes('weather') || text.includes('طقس') || text.includes('مناخ')) {
    if (catalogMap.has('open-meteo')) matchedIds.push('open-meteo');
    if (catalogMap.has('wttr-in')) matchedIds.push('wttr-in');
  } else if (text.includes('flutter') || text.includes('mobile') || text.includes('موبايل')) {
    if (catalogMap.has('countries-now')) matchedIds.push('countries-now');
    if (catalogMap.has('rest-countries')) matchedIds.push('rest-countries');
    if (catalogMap.has('open-meteo')) matchedIds.push('open-meteo');
  } else if (text.includes('crypto') || text.includes('عملات') || text.includes('currency') || text.includes('سعر')) {
    if (catalogMap.has('coingecko')) matchedIds.push('coingecko');
    if (catalogMap.has('frankfurter')) matchedIds.push('frankfurter');
  } else if (text.includes('anime') || text.includes('انمي')) {
    if (catalogMap.has('jikan')) matchedIds.push('jikan');
    if (catalogMap.has('nekos-best')) matchedIds.push('nekos-best');
  } else {
    // Default helpful recommendation from catalog
    if (catalogMap.has('json-placeholder')) matchedIds.push('json-placeholder');
    if (catalogMap.has('open-meteo')) matchedIds.push('open-meteo');
  }

  const recs = matchedIds.slice(0, LIMITS.MAX_RECOMMENDATIONS).map(id => {
    const item = catalogMap.get(id);
    return {
      id: item.id,
      reason: locale === 'ar' 
        ? `مناسب جداً لتطبيقك ومجاني الاستخدام مع استجابة سريعة.` 
        : `Well-suited for testing and production prototypes with clear schema and reliable uptime.`,
      start_steps: [
        `Review the endpoint documentation and query parameters.`,
        `Test request live in the Fetchly Playground.`,
        item.auth !== 'No' ? `Get free API key and store in environment variables.` : `Send direct GET request without any API keys.`,
        `Copy the code snippet to your app codebase.`
      ].slice(0, LIMITS.MAX_START_STEPS)
    };
  });

  const answer = locale === 'ar'
    ? `إليك أفضل الـ APIs المناسبة لطلبك من مكتبة Fetchly المعتمدة. تأكد دائماً من مراجعة القيود المجانية قبل الإطلاق:`
    : `Here are the top vetted APIs from Fetchly's library that match your requirements. Remember to verify free quotas and avoid exposing secret keys:`;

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
