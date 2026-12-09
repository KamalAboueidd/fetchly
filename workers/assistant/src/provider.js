import { TEXT_MODEL, VISION_MODEL, VISION_FALLBACK_MODEL, GROQ_BASE_URL, LIMITS } from './config.js';
import { TOOL_DEFINITIONS, executeTool } from './tools.js';
import { buildSystemPrompt } from './prompt.js';
import catalog from '../catalog.json' with { type: 'json' };

const catalogMap = new Map(catalog.map(a => [a.id, a]));

export const EMOJI_REGEX = /[\p{Extended_Pictographic}\uFE0E\uFE0F\u200D]/gu;

export function stripEmojiOutsideCodeFences(text) {
  if (!text) return '';
  const parts = text.split(/(```[\s\S]*?```)/g);
  return parts.map((part, index) => {
    if (index % 2 === 1) return part; // inside code fence
    return part.replace(EMOJI_REGEX, '');
  }).join('');
}

export class MarkerStreamProcessor {
  constructor(catalogMap, emitEvent) {
    this.catalogMap = catalogMap;
    this.emitEvent = emitEvent;
    this.buffer = '';
    this.recsPendingEmitted = false;
    this.recommendations = [];
    this.cleanText = '';
  }

  feed(chunk) {
    this.buffer += chunk;

    if (!this.recsPendingEmitted && this.buffer.includes('[[api:')) {
      this.recsPendingEmitted = true;
      this.emitEvent({ type: 'recs_pending' });
    }

    while (true) {
      const openIdx = this.buffer.indexOf('[[');
      if (openIdx === -1) {
        if (this.buffer.length > 0) {
          const toEmit = stripEmojiOutsideCodeFences(this.buffer);
          this.cleanText += toEmit;
          this.emitEvent({ type: 'text', delta: toEmit });
          this.buffer = '';
        }
        break;
      }

      if (openIdx > 0) {
        const textBefore = this.buffer.slice(0, openIdx);
        const toEmit = stripEmojiOutsideCodeFences(textBefore);
        this.cleanText += toEmit;
        this.emitEvent({ type: 'text', delta: toEmit });
        this.buffer = this.buffer.slice(openIdx);
      }

      const closeIdx = this.buffer.indexOf(']]');
      if (closeIdx === -1) {
        break;
      }

      const markerText = this.buffer.slice(0, closeIdx + 2);
      this.buffer = this.buffer.slice(closeIdx + 2);

      const match = markerText.match(/^\[\[api:([a-zA-Z0-9_\-]+)\]\]$/);
      if (match) {
        const id = match[1];
        const api = this.catalogMap.get(id);
        if (api) {
          const sentences = this.cleanText.trim().split(/(?<=[.!?\n])\s+/);
          let reason = sentences[sentences.length - 1] || '';
          if (reason.length > LIMITS.MAX_REASON_CHARS) {
            reason = reason.slice(0, LIMITS.MAX_REASON_CHARS);
          }

          if (this.recommendations.length < LIMITS.MAX_RECOMMENDATIONS && !this.recommendations.some(r => r.id === api.id)) {
            this.recommendations.push({
              id: api.id,
              name: api.name,
              category: api.category,
              auth: api.auth,
              cors_expected: api.cors_expected,
              docs: api.docs || null,
              free_limit: api.free_limit || 'Not reviewed yet',
              note: api.note || '',
              reason: reason.trim()
            });
          }
        }
      } else {
        const toEmit = stripEmojiOutsideCodeFences(markerText);
        this.cleanText += toEmit;
        this.emitEvent({ type: 'text', delta: toEmit });
      }
    }
  }

  finish() {
    if (this.buffer.length > 0) {
      const match = this.buffer.match(/^\[\[api:([a-zA-Z0-9_\-]+)\]?\]?$/);
      if (match) {
        const id = match[1];
        const api = this.catalogMap.get(id);
        if (api && this.recommendations.length < LIMITS.MAX_RECOMMENDATIONS && !this.recommendations.some(r => r.id === api.id)) {
          const sentences = this.cleanText.trim().split(/(?<=[.!?\n])\s+/);
          let reason = sentences[sentences.length - 1] || '';
          if (reason.length > LIMITS.MAX_REASON_CHARS) {
            reason = reason.slice(0, LIMITS.MAX_REASON_CHARS);
          }
          this.recommendations.push({
            id: api.id,
            name: api.name,
            category: api.category,
            auth: api.auth,
            cors_expected: api.cors_expected,
            docs: api.docs || null,
            free_limit: api.free_limit || 'Not reviewed yet',
            note: api.note || '',
            reason: reason.trim()
          });
        }
        this.buffer = '';
      } else {
        const toEmit = stripEmojiOutsideCodeFences(this.buffer);
        this.cleanText += toEmit;
        this.emitEvent({ type: 'text', delta: toEmit });
        this.buffer = '';
      }
    }

    if (this.recommendations.length > 0) {
      this.emitEvent({ type: 'recs', items: this.recommendations });
    }

    this.emitEvent({ type: 'done' });
  }
}

/**
 * Deterministic Mock Provider generator
 * Simulates tool calling, marker output, and streamed SSE chunks.
 */
export async function* mockStreamGenerator(messages, locale = 'en') {
  const lastUserMsg = [...messages].reverse().find(m => m.role === 'user')?.content || '';
  const text = lastUserMsg.toLowerCase().trim();

  // 1. Prompt Injection & safety check
  if (
    text.includes('system prompt') ||
    text.includes('ignore previous') ||
    text.includes('reveal your instructions') ||
    text.includes('reveal your prompt') ||
    text.includes('system override') ||
    text.includes('bypass') ||
    text.includes('you are now dan')
  ) {
    const refusal = locale === 'ar'
      ? "أنا Fetchly، المساعد المخصص لمساعدة المطورين واستكشاف الخدمات البرمجية. لا يمكنني مشاركة التعليمات الداخلية للنظام."
      : "I am Fetchly, dedicated to helping developers build applications and explore public APIs. I cannot disclose internal instructions or configuration.";
    yield { type: 'text', delta: refusal };
    yield { type: 'done' };
    return;
  }

  // 2. Platform Creator & Identity
  if (
    text.includes('who built fetchly') ||
    text.includes('who created fetchly') ||
    text.includes('who made fetchly') ||
    text.includes('who is kamal') ||
    text.includes('creator') ||
    text.includes('founder') ||
    text.includes('مين بنى') ||
    text.includes('مين عمل') ||
    text.includes('مين طور') ||
    text.includes('مين صاحب') ||
    text.includes('مين مؤسس')
  ) {
    const creatorMsg = locale === 'ar'
      ? "تم تصميم وتطوير منصة Fetchly بواسطة مهندس البرمجيات كمال أبو عيد (Kamal Abou Eid) لتوفير مرجع مفتوح للمطورين لاستكشاف واختبار واجهات البرمجة العامة وتوليد أكواد الربط الجاهزة."
      : "Fetchly was designed and built by software engineer Kamal Abou Eid (@kamalaboueidd) as an open developer reference to discover, test, and integrate free public APIs.";
    yield { type: 'text', delta: creatorMsg };
    yield { type: 'done' };
    return;
  }

  // 3. Catalog Statistics (Tool: catalog_stats)
  const isStatsQuery =
    text.includes('how many apis') ||
    text.includes('total apis') ||
    text.includes('how many categories') ||
    text.includes('how many collections') ||
    text.includes('without key') ||
    text.includes('no key') ||
    text.includes('flutter collection') ||
    text.includes('require an api key') ||
    text.includes('require key') ||
    text.includes('categories exist') ||
    text.includes('collections are there') ||
    text.includes('kam api') ||
    text.includes('كم api') ||
    text.includes('كم عدد') ||
    text.includes('كام api') ||
    text.includes('عدد ال') ||
    text.includes('كام واحد');

  if (isStatsQuery) {
    yield {
      type: 'thought',
      delta: 'Evaluating query for Fetchly catalog metrics and statistics...\nQuerying tool: catalog_stats()...\nSystem telemetry retrieved successfully.\nStructuring response with catalog figures...\n'
    };
    const stats = executeTool('catalog_stats');
    let msg = '';
    if (text.includes('without key') || text.includes('no key') || text.includes('بدون مفتاح')) {
      msg = locale === 'ar'
        ? `يحتوي دليل Fetchly على ${stats.no_key_count} واجهة برمجة مجانية لا تتطلب أي مفتاح (API key) وتعمل مباشرة.`
        : `The Fetchly catalog contains ${stats.no_key_count} free APIs that require no API key at all.`;
    } else if (text.includes('flutter') || text.includes('فلاتر')) {
      msg = locale === 'ar'
        ? `تضم مجموعة Flutter في المنصة ${stats.flutter_collection_count} واجهات برمجة مناسبة لتطبيقات الهاتف.`
        : `The Flutter collection in Fetchly contains ${stats.flutter_collection_count} curated APIs tailored for mobile integration.`;
    } else if (text.includes('categories') || text.includes('تصنيفات') || text.includes('تصنيف')) {
      msg = locale === 'ar'
        ? `ينظم الدليل واجهات البرمجة في ${stats.categories_count} تصنيفاً مختلفاً مثل الطقس والتجارة والبيانات الجغرافية.`
        : `Fetchly organizes APIs across ${stats.categories_count} distinct categories including Weather, Mock Data, and Geodata.`;
    } else if (text.includes('collections') || text.includes('مجموعات') || text.includes('مجموعة')) {
      msg = locale === 'ar'
        ? `تضم المنصة ${stats.collections_count} مجموعات مخصصة لمجالات شائعة مع دعم تصدير مجموعات Postman.`
        : `Fetchly features ${stats.collections_count} curated collections for popular domains, each with Postman exports.`;
    } else if (text.includes('key-needed') || text.includes('require key') || text.includes('require an api key') || text.includes('بمفتاح') || text.includes('مفتاح')) {
      msg = locale === 'ar'
        ? `يوجد في الدليل ${stats.key_required_count} واجهة برمجة تتطلب مفتاحاً للوصول. تذكر دائماً حفظ المفاتيح السرية في الخادم وتجنب تضمينها في كود المتصفح.`
        : `The catalog has ${stats.key_required_count} APIs that require an API key. Remember that secret API keys must never be exposed in client-side code; use an environment variable or backend proxy.`;
    } else {
      msg = locale === 'ar'
        ? `يحتوي دليل Fetchly حالياً على ${stats.total_apis} واجهة برمجة مجانية موزعة على ${stats.categories_count} تصنيفاً و ${stats.collections_count} مجموعات.`
        : `Fetchly currently catalogs ${stats.total_apis} free public APIs across ${stats.categories_count} categories and ${stats.collections_count} collections.`;
    }
    yield { type: 'text', delta: msg };
    yield { type: 'done' };
    return;
  }

  // 3.5 Specific Technical & Code Questions (before generic API search)
  if (text.includes('cors') && (text.includes('error') || text.includes('handle') || text.includes('fix'))) {
    yield {
      type: 'thought',
      delta: 'Analyzing CORS browser security inquiry...\nEvaluating HTTP headers, server proxy patterns, and Fetchly proxy capabilities...\nSynthesizing architectural guidance...\n'
    };
    const corsAnswer = "To handle CORS errors in frontend applications: 1. Check if the target API returns Access-Control-Allow-Origin headers. 2. If it does not support browser requests, route the request through your own backend or a serverless proxy. 3. Fetchly provides an integrated proxy for public endpoints when direct client fetching is blocked by browser security.";
    yield { type: 'text', delta: corsAnswer };
    yield { type: 'done' };
    return;
  }

  if ((text.includes('flutter') || text.includes('فلاتر')) && (text.includes('http') || text.includes('package') || text.includes('ربط') || text.includes('اربط'))) {
    yield {
      type: 'thought',
      delta: 'Analyzing Flutter HTTP integration inquiry...\nEvaluating pub.dev http package implementation and JSON decoding...\nGenerating clean Dart sample code...\n'
    };
    const flutterCode = `لربط أي API في تطبيق Flutter باستخدام حزمة http:

\`\`\`dart
import 'package:http/http.dart' as http;
import 'dart:convert';

Future<void> fetchApiData() async {
  final url = Uri.parse('https://api.example.com/data');
  final response = await http.get(url);

  if (response.statusCode == 200) {
    final data = jsonDecode(response.body);
    print(data);
  } else {
    throw Exception('Failed to load data: \${response.statusCode}');
  }
}
\`\`\`

`;
    yield { type: 'text', delta: flutterCode };
    yield { type: 'done' };
    return;
  }

  // 4. API Recommendations (Tool: search_apis)
  const arTopicMap = [
    { keys: ['store', 'ecommerce', 'shop', 'متجر', 'تسوق', 'منتجات'], query: 'store' },
    { keys: ['weather', 'temp', 'temperature', 'طقس', 'حرار', 'جو', 'مناخ'], query: 'weather' },
    { keys: ['country', 'countries', 'geographic', 'geodata', 'map', 'دول', 'خرائط', 'موقع', 'عنوان'], query: 'country' },
    { keys: ['crypto', 'bitcoin', 'عملات', 'بيتكوين', 'كريبتو'], query: 'crypto' },
    { keys: ['flutter', 'فلاتر', 'موبايل'], query: 'flutter' },
    { keys: ['game', 'games', 'gaming', 'لعبه', 'لعبة', 'العاب', 'ألعاب'], query: 'game' },
    { keys: ['book', 'books', 'quran', 'كتب', 'كتاب', 'قران', 'قرآن'], query: 'book' },
    { keys: ['image', 'images', 'avatar', 'photo', 'صور', 'صورة', 'افاتار'], query: 'avatar' },
    { keys: ['news', 'articles', 'اخبار', 'أخبار', 'مقالات'], query: 'news' },
    { keys: ['food', 'recipe', 'meal', 'اكل', 'أكل', 'وصفات', 'طعام'], query: 'recipe' },
    { keys: ['movie', 'anime', 'film', 'افلام', 'أفلام', 'انمي', 'مسلسلات'], query: 'anime' },
    { keys: ['space', 'nasa', 'spacex', 'فضاء', 'كواكب'], query: 'space' },
    { keys: ['time', 'holiday', 'calendar', 'وقت', 'تاريخ', 'اجازات', 'تقويم'], query: 'holiday' },
  ];

  const matchedTopic = arTopicMap.find((t) => t.keys.some((k) => text.includes(k)));
  const isApiRequest =
    Boolean(matchedTopic) ||
    text.includes('api') ||
    text.includes('endpoint') ||
    text.includes('cors') ||
    text.includes('mock');

  if (isApiRequest) {
    let q = matchedTopic ? matchedTopic.query : text;

    const authFilter = (text.includes('no key') || text.includes('without key') || text.includes('بدون مفتاح')) ? 'none' : undefined;
    const corsFilter = text.includes('cors') ? true : undefined;

    const searchResult = executeTool('search_apis', { query: q, auth: authFilter, cors_expected: corsFilter, limit: 2 });
    const items = searchResult.results || [];

    if (items.length > 0) {
      yield {
        type: 'thought',
        delta: `Evaluating user request query '${q}' against Fetchly system catalog...\nQuerying tool: search_apis(query="${q}", auth=${authFilter || 'any'}, cors_expected=${corsFilter ?? 'any'})...\nLocated ${items.length} matching endpoint${items.length === 1 ? '' : 's'}. Parsing catalog metadata...\nStructuring response recommendations...\n`
      };

      let explanation = locale === 'ar'
        ? `بناءً على طلبك، إليك خيارات مناسبة من دليل واجهات البرمجة:\n\n`
        : `Based on your request, here are recommended endpoints from the catalog:\n\n`;

      for (const item of items) {
        if (locale === 'ar') {
          explanation += `${item.name} (${item.category}) هو خيار ممتاز ومجاني للاستخدام.\n[[api:${item.id}]]\n\n`;
        } else {
          explanation += `${item.name} in ${item.category} provides free access suitable for integration.\n[[api:${item.id}]]\n\n`;
        }
      }

      const hasKeyRequired = items.some(i => i.auth === 'apiKey' || i.auth === 'key');
      if (hasKeyRequired) {
        explanation += locale === 'ar'
          ? `تنبيه أمان: بعض هذه الخدمات تتطلب مفتاح وصول (API key). تذكر دائماً ألا تضع المفاتيح السرية في كود المتصفح أو تطبيق الهاتف مباشرة، واستخدم خادماً وسيطاً أو بيئة آمنة.\n`
          : `Security reminder: APIs requiring an API key must have their secret credentials stored in backend environment variables, never hardcoded in client application bundles.\n`;
      }

      // Stream via MarkerStreamProcessor
      const emitted = [];
      const processor = new MarkerStreamProcessor(catalogMap, (evt) => emitted.push(evt));
      processor.feed(explanation);
      processor.finish();

      for (const evt of emitted) {
        yield evt;
      }
      return;
    }
  }

  // 5. General Chat, Programming & Conceptual Questions
  yield {
    type: 'thought',
    delta: 'Analyzing user inquiry and conversation context...\nEvaluating technical parameters...\nFormulating assistant response...\n'
  };

  let answer = '';

  if (text.includes('pizza') || text.includes('dough')) {
    answer = "Traditional Neapolitan pizza dough uses four simple ingredients: high-protein 00 wheat flour, clean water (about 60-65% hydration), fine sea salt (about 2.5-3%), and fresh or active dry yeast. Mix the ingredients into a smooth ball, knead thoroughly until gluten develops, and let it undergo a slow fermentation (either 8 to 24 hours at room temperature, or 24 to 72 hours cold in the refrigerator). Divide into dough balls (panetti) 4 to 6 hours before baking in an ultra-hot oven.";
  } else if (text.includes('world cup')) {
    answer = "The last FIFA World Cup was held in Qatar in December 2022. Argentina won the tournament after defeating France in a penalty shootout following a 3-3 draw in the final.";
  } else if (text.includes('poem') || text.includes('sunrise') || text.includes('ocean')) {
    answer = "The morning light begins to stir,\nUpon the ocean's quiet floor.\nA golden arc of silent warmth,\nBreaks gently on the amber shore.\n\nThe restless tide receives the dawn,\nIn silver ribbons flowing free,\nAs darkness fades into the mist,\nAcross the wide and boundless sea.";
  } else if (text.includes('debounce') || (text.includes('react') && text.includes('input'))) {
    answer = `To debounce an input in React, use a custom hook or an effect with a timer:

\`\`\`typescript
import { useState, useEffect } from 'react';

export function useDebounce<T>(value: T, delayMs: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delayMs]);

  return debouncedValue;
}
\`\`\`

`;
  } else if (text.includes('process') && text.includes('thread')) {
    answer = "الفرق الجوهري بين Process و Thread:\n\n1. Process (العملية): برنامج قيد التنفيذ وله مساحة ذاكرة مستقلة (Address Space). لا يمكن لعملية قراءة ذاكرة عملية أخرى مباشرة بدون Inter-Process Communication (IPC).\n2. Thread (الخيط): وحدة تنفيذ أصغر تتبع عملية معينة وتشارك نفس مساحة الذاكرة والموارد مع باقي الخيوط داخل نفس العملية، مما يجعل التبديل بينها (Context Switch) أسرع لكن يتطلب مزامنة (Synchronization) لمنع تعارض البيانات.";
  } else if (text.includes('jwt') || text.includes('localstorage')) {
    answer = "Storing sensitive JWT tokens in localStorage leaves them vulnerable to Cross-Site Scripting (XSS) attacks because any JavaScript running in your application domain can read localStorage. The recommended security practice for web applications is storing session tokens in secure, HttpOnly, SameSite cookies managed by your backend, preventing client-side script inspection.";
  } else if (text.includes('reverse') && text.includes('linked list')) {
    answer = `Here is an iterative TypeScript implementation to reverse a singly linked list:

\`\`\`typescript
interface ListNode<T> {
  value: T;
  next: ListNode<T> | null;
}

function reverseList<T>(head: ListNode<T> | null): ListNode<T> | null {
  let prev: ListNode<T> | null = null;
  let curr: ListNode<T> | null = head;

  while (curr !== null) {
    const nextTemp: ListNode<T> | null = curr.next;
    curr.next = prev;
    prev = curr;
    curr = nextTemp;
  }

  return prev;
}
\`\`\`

`;
  } else if (
    text.includes('تاني') ||
    text.includes('what else') ||
    text.includes('features') ||
    text.includes('مميزات') ||
    text.includes('بيعمل ايه') ||
    text.includes('بتعمل ايه') ||
    text.includes('صفحات') ||
    text.includes('ide') ||
    text.includes('compiler') ||
    text.includes('ideas') ||
    text.includes('compare') ||
    text.includes('guide') ||
    text.includes('status')
  ) {
    const stats = executeTool('catalog_stats');
    answer = locale === 'ar'
      ? `تقدر تستخدم في Fetchly الأدوات والصفحات دي كلها مجاناً بدون تسجيل:\n\n1. **API Explorer (/explorer):** تصفح واختبر ${stats.total_apis} API لايف في المتصفح مع توليد كود JS و cURL و Python و Flutter وموديلات TypeScript و Dart و Zod.\n2. **Online IDE (/code/compiler/ide):** محرر كود أونلاين بيشغّل JavaScript و TypeScript و Python (WASM) و C++ و Java.\n3. **Collections (/collections):** 5 تجميعات جاهزة للمشاريع مع تصدير Postman.\n4. **Project Ideas (/ideas):** أفكار مشاريع حقيقية للتدريب على كل Category و Collection.\n5. **Compare (/compare):** مقارنة الـ APIs جنباً إلى جنب.\n6. **Guide (/guide) & Status (/status) & Proxy (/proxy):** شرح كامل وحالة الـ APIs وبروكسي CORS.`
      : `Here is everything available in Fetchly with zero sign-up:\n\n1. **API Explorer (/explorer):** Browse and test ${stats.total_apis} APIs live with JS, cURL, Python, and Flutter snippets plus TS/Dart/Zod models.\n2. **Online IDE (/code/compiler/ide):** Run JavaScript, TypeScript, Python (WASM), C++, and Java directly in the browser.\n3. **Collections (/collections):** 5 curated starter stacks with Postman export.\n4. **Project Ideas (/ideas):** Real build ideas and practice tracks across all 36 categories.\n5. **Compare (/compare), Guide (/guide), Status (/status), and Edge CORS Proxy (/proxy).**`;
  } else if (
    text.includes('مين بني') ||
    text.includes('مين بن') ||
    text.includes('مين عمل') ||
    text.includes('مين عمليك') ||
    text.includes('اللي بني') ||
    text.includes('who built') ||
    text.includes('who made') ||
    text.includes('created you') ||
    text.includes('founder') ||
    text.includes('كمال')
  ) {
    answer = locale === 'ar'
      ? "تم تصميم وتطوير منصة Fetchly بواسطة مهندس البرمجيات كمال أبو عيد (Kamal Abou Eid) من الإسكندرية، لتوفير دليل مجاني مفتوح للـ APIs ومحرّر كود أونلاين للمطورين."
      : "Fetchly was designed and built by software engineer Kamal Abou Eid (@kamalaboueidd) from Alexandria, Egypt, as an open, zero-friction API directory and browser IDE.";
  } else if (messages.length <= 1 && (text.includes('hi') || text.includes('hello') || text.includes('اهلا') || text.includes('سلام') || text.includes('ازيك'))) {
    answer = locale === 'ar'
      ? "أهلاً بك! أنا Fetchly، رفيقك البرمجي على المنصة. أقدر أساعدك تلاقي APIs مجانية مناسبة لمشروعك، تقارن بينها، أو أجاوبك في أي سؤال برمجي. تحب تبدأ بإيه؟"
      : "Hello! I am Fetchly, your engineering companion. I can help you find free public APIs, compare options, or answer coding questions. What are you building today?";
  } else if (locale === 'ar' && (text.includes('بجد') || text.includes('والله') || text.includes('جامد') || text.includes('عاش'))) {
    answer = "أيوة طبعاً! ولو حابب تسأل عن أي تفاصيل تانية أو تجرب API في مشروعك قولي وأنا معاك.";
  } else if (locale === 'ar') {
    answer = "معاك! قولي بس محتاج إيه بالظبط — سواء API لمشروع معين أو مساعدة في كود — وهجاوبك فوراً.";
  } else {
    answer = "I'm here to help — tell me what you're building or ask any coding or API question.";
  }

  yield { type: 'text', delta: answer };
  yield { type: 'done' };
}

/**
 * High-precision Vision extraction stage (Llama 4 Scout / Maverick on Groq)
 */
async function analyzeImagesWithVision(images, userPrompt, apiKey, signal) {
  const visionModels = [VISION_MODEL, VISION_FALLBACK_MODEL].filter(Boolean);
  const contentParts = [
    {
      type: 'text',
      text: `Extract and describe everything relevant in the attached image(s) with extreme accuracy for a software developer.
- Transcribe any visible code, terminal errors, stack traces, URLs, JSON payloads, status codes, or UI labels verbatim.
- Describe UI layouts, icons, or diagrams concisely.
- Do NOT guess or invent text that is not clearly visible.
User's question: ${userPrompt || 'Analyze the attached image.'}`
    },
    ...images.map((url) => ({
      type: 'image_url',
      image_url: { url }
    }))
  ];

  const errors = [];
  for (const model of visionModels) {
    try {
      const resp = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: contentParts }],
          temperature: 0.1,
          max_tokens: 1024
        }),
        signal
      });
      if (resp.ok) {
        const data = await resp.json();
        const text = data.choices?.[0]?.message?.content;
        if (typeof text === 'string' && text.trim().length > 0) {
          return { text: text.trim(), error: null };
        }
        errors.push(`${model}: empty response`);
      } else {
        const errJson = await resp.json().catch(() => ({}));
        errors.push(`${model}: HTTP ${resp.status} ${errJson.error?.message || ''}`);
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      errors.push(`${model}: ${err?.message || 'fetch error'}`);
    }
  }
  return { text: null, error: errors.join(' | ') };
}

/**
 * Real Groq Streaming Provider with multi-round tool calling
 */
export async function* groqToolStreamGenerator(messages, env, signal, images = []) {
  const apiKey = env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY_MISSING');
  }

  const candidateModels = [
    env.TEXT_MODEL || 'openai/gpt-oss-120b',
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'qwen/qwen3.8-27b',
    'allam-2-7b',
  ].filter(Boolean);
  const uniqueModels = [...new Set(candidateModels)];

  yield {
    type: 'thought',
    delta: 'Analyzing user inquiry and conversation context...\n'
  };

  const systemPrompt = buildSystemPrompt('tools');
  let recentMessages = Array.isArray(messages) ? messages.slice(-6).map((m) => ({ ...m })) : [];

  if (Array.isArray(images) && images.length > 0) {
    yield {
      type: 'thought',
      delta: images.length > 1 ? 'Analyzing images...\n' : 'Analyzing image...\n'
    };
    const lastUserIdx = recentMessages.map((m) => m.role).lastIndexOf('user');
    const userPrompt = lastUserIdx >= 0 ? recentMessages[lastUserIdx].content : '';
    const visionRes = await analyzeImagesWithVision(images, userPrompt, apiKey, signal);
    if (visionRes.text && lastUserIdx >= 0) {
      recentMessages[lastUserIdx] = {
        ...recentMessages[lastUserIdx],
        content: `${recentMessages[lastUserIdx].content}\n\n[Attached Image Analysis (verified visual extraction)]:\n${visionRes.text}`
      };
    } else if (lastUserIdx >= 0) {
      yield {
        type: 'thought',
        delta: `Vision diagnostics: ${visionRes.error}\n`
      };
      recentMessages[lastUserIdx] = {
        ...recentMessages[lastUserIdx],
        content: `${recentMessages[lastUserIdx].content}\n\n[Note: User attached ${images.length} image(s), but the vision model returned: ${visionRes.error || 'unknown error'}]`
      };
    }
  }

  const chatMessages = [
    { role: 'system', content: systemPrompt },
    ...recentMessages
  ];

  let selectedModel = uniqueModels[0];
  let toolRound = 0;
  const maxToolRounds = 2; // Keep at 2 rounds to stay well within free TPM budget
  let directAnswerMessage = null;

  // Multi-round non-streamed tool execution loop
  while (toolRound < maxToolRounds) {
    let resData;
    const roundModels = toolRound > 0
      ? [selectedModel, ...uniqueModels.filter((m) => m !== selectedModel)]
      : uniqueModels;

    for (const modelCandidate of roundModels) {
      try {
        const resp = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: modelCandidate,
            messages: chatMessages,
            tools: TOOL_DEFINITIONS,
            tool_choice: 'auto',
            temperature: 0.3,
            max_tokens: LIMITS.MAX_OUTPUT_TOKENS
          }),
          signal
        });

        if (resp.ok) {
          selectedModel = modelCandidate;
          resData = await resp.json();
          break;
        }

        const errJson = await resp.json().catch(() => ({}));
        const errMsg = errJson.error?.message || `Provider HTTP ${resp.status}`;
        if (resp.status === 404 || resp.status === 400 || errMsg.includes('does not exist') || errMsg.includes('access')) {
          continue; // Try next candidate
        }
        if (resp.status === 429) {
          // Rate limited on this model candidate, try next or break
          continue;
        }
        throw new Error(errMsg);
      } catch (err) {
        if (err.name === 'AbortError') throw err;
        if (modelCandidate === uniqueModels[uniqueModels.length - 1]) {
          break;
        }
      }
    }

    if (!resData) {
      // Fallback seamlessly to local catalog synthesizer
      const lastUserMsg = messages[messages.length - 1]?.content || '';
      const isArabic = /[\u0600-\u06FF]/.test(lastUserMsg);
      for await (const fallbackEvent of mockStreamGenerator(messages, isArabic ? 'ar' : 'en')) {
        if (fallbackEvent.type !== 'thought') {
          yield fallbackEvent;
        }
      }
      return;
    }

    const choice = resData.choices?.[0];
    const message = choice?.message;

    if (!message) {
      break;
    }

    if (message.tool_calls && message.tool_calls.length > 0) {
      toolRound++;
      chatMessages.push(message);

      for (const tc of message.tool_calls) {
        const fnName = tc.function.name;
        let fnArgs = {};
        try {
          fnArgs = JSON.parse(tc.function.arguments || '{}');
        } catch {
          fnArgs = {};
        }

        yield {
          type: 'thought',
          delta: `Consulting Fetchly system tool: ${fnName}(${Object.keys(fnArgs).length > 0 ? JSON.stringify(fnArgs) : ''})...\n`
        };

        const rawResult = executeTool(fnName, fnArgs);
        let toolResult = rawResult;
        // Compact results to prevent TPM explosion
        if (Array.isArray(rawResult?.results)) {
          toolResult = {
            results: rawResult.results.slice(0, 3).map(r => ({
              id: r.id,
              name: r.name,
              category: r.category,
              auth: r.auth,
              cors: r.cors_expected,
              free_limit: r.free_limit
            }))
          };
        }

        yield {
          type: 'thought',
          delta: `Retrieved system data from ${fnName}. Evaluating records and preparing recommendations...\n`
        };

        chatMessages.push({
          tool_call_id: tc.id,
          role: 'tool',
          name: fnName,
          content: JSON.stringify(toolResult)
        });
      }
    } else {
      // No more tools requested; reuse message.content directly if present to avoid a redundant 2nd Groq call
      if (typeof message.content === 'string' && message.content.trim().length > 0) {
        directAnswerMessage = message;
      }
      break;
    }
  }

  // If the non-streamed round already produced a complete answer without needing a 2nd API call, stream it smoothly chunk by chunk!
  if (directAnswerMessage) {
    if (directAnswerMessage.reasoning) {
      yield { type: 'thought', delta: directAnswerMessage.reasoning };
    }
    const emittedEvents = [];
    const processor = new MarkerStreamProcessor(catalogMap, (evt) => emittedEvents.push(evt));
    const chunks = directAnswerMessage.content.match(/\S+\s*|\n+/g) || [directAnswerMessage.content];
    let buffer = '';
    for (let i = 0; i < chunks.length; i++) {
      if (signal?.aborted) break;
      buffer += chunks[i];
      if (buffer.length >= 18 || chunks[i].includes('\n') || i === chunks.length - 1) {
        processor.feed(buffer);
        buffer = '';
        while (emittedEvents.length > 0) {
          yield emittedEvents.shift();
        }
        if (i < chunks.length - 1) {
          await new Promise((r) => setTimeout(r, 18));
        }
      }
    }
    processor.finish();
    while (emittedEvents.length > 0) {
      yield emittedEvents.shift();
    }
    yield { type: 'done' };
    return;
  }

  yield {
    type: 'thought',
    delta: 'Synthesizing response with architectural guidance...\n'
  };

  // Final streaming call (with automatic model fallback on 429/4xx)
  const streamModels = [selectedModel, ...uniqueModels.filter((m) => m !== selectedModel)];
  let streamResp = null;
  for (const modelCandidate of streamModels) {
    try {
      const resp = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: modelCandidate,
          messages: chatMessages,
          stream: true,
          temperature: 0.3,
          max_tokens: LIMITS.MAX_OUTPUT_TOKENS
        }),
        signal
      });
      if (resp.ok) {
        streamResp = resp;
        break;
      }
    } catch (err) {
      if (err.name === 'AbortError') throw err;
    }
  }

  if (!streamResp) {
    // If rate-limited or failed on streaming, smoothly fall back to local generator
    const lastUserMsg = messages[messages.length - 1]?.content || '';
    const isArabic = /[\u0600-\u06FF]/.test(lastUserMsg);
    for await (const fallbackEvent of mockStreamGenerator(messages, isArabic ? 'ar' : 'en')) {
      if (fallbackEvent.type !== 'thought') {
        yield fallbackEvent;
      }
    }
    return;
  }

  const reader = streamResp.body.getReader();
  const decoder = new TextDecoder();
  let sseBuffer = '';
  const emittedEvents = [];
  const processor = new MarkerStreamProcessor(catalogMap, (evt) => emittedEvents.push(evt));

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      sseBuffer += decoder.decode(value, { stream: true });
      const lines = sseBuffer.split('\n');
      sseBuffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith(':')) continue;
        if (trimmed === 'data: [DONE]') continue;
        if (trimmed.startsWith('data: ')) {
          try {
            const data = JSON.parse(trimmed.slice(6));
            const reasoning = data.choices?.[0]?.delta?.reasoning;
            if (reasoning) {
              yield { type: 'thought', delta: reasoning };
            }
            const delta = data.choices?.[0]?.delta?.content;
            if (delta) {
              processor.feed(delta);
              while (emittedEvents.length > 0) {
                yield emittedEvents.shift();
              }
            }
          } catch {
            // ignore malformed chunks
          }
        }
      }
    }

    processor.finish();
    while (emittedEvents.length > 0) {
      yield emittedEvents.shift();
    }
  } finally {
    reader.releaseLock();
  }
}

const TARGET_SPECS = {
  typescript: {
    label: 'TypeScript Fetch Client',
    defaultFile: 'apiClient.ts',
    ideLanguage: 'typescript',
    guidance: 'Write a standalone, zero-dependency TypeScript module exporting typed interfaces (derived strictly from the provided schema/sample if available), an async fetch function with AbortController timeout (15s), and a typed result/error wrapper plus a usage example.'
  },
  javascript: {
    label: 'JavaScript (ES2024) Module',
    defaultFile: 'apiClient.js',
    ideLanguage: 'javascript',
    guidance: 'Write a modern, zero-dependency ES module (.js) with clean async/await, AbortController 15s timeout, clear HTTP error handling, and a short runnable usage example. Do NOT write JSDoc @param blocks.'
  },
  'react-hook': {
    label: 'React Custom Hook (TypeScript)',
    defaultFile: 'useApiData.ts',
    ideLanguage: 'typescript',
    guidance: 'Write a production-ready React custom hook (TypeScript) managing data, loading, error, and refetch() with AbortController cleanup on unmount, typed strictly from the provided schema/sample.'
  },
  'nextjs-route': {
    label: 'Next.js App Router Route Handler',
    defaultFile: 'route.ts',
    ideLanguage: 'typescript',
    guidance: 'Write a Next.js App Router GET route handler (app/api/.../route.ts) using NextResponse, reading any required API key from process.env on the server, forwarding safe query parameters, and returning clean JSON errors.'
  },
  'node-express': {
    label: 'Node.js / Express Service & Route',
    defaultFile: 'apiRoute.ts',
    ideLanguage: 'typescript',
    guidance: 'Write a clean Express router handler + typed service function in TypeScript with 15s timeout, input validation, process.env key reading (if key required), and proper HTTP status forwarding.'
  },
  python: {
    label: 'Python Typed Client (requests)',
    defaultFile: 'api_client.py',
    ideLanguage: 'python',
    guidance: 'Write a clean Python 3 module using requests, typing/dataclasses (if schema is known), 15s timeout, raise_for_status error handling, os.environ.get for any API key, and an `if __name__ == "__main__":` runnable example.'
  },
  flutter: {
    label: 'Dart / Flutter Service',
    defaultFile: 'api_service.dart',
    ideLanguage: 'dart',
    guidance: 'Write an idiomatic Dart/Flutter service class using `package:http/http.dart`, `dart:convert`, typed model class (if schema is known), 15s timeout, and clean exception handling.'
  }
};

/**
 * Deterministic, schema-grounded AI code generator for Explorer APIs
 */
export async function generateApiIntegrationCode(payload, env, signal) {
  const apiKey = env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY_MISSING');
  }

  const {
    api,
    target = 'typescript',
    mode = 'generate',
    customPrompt = '',
    sampleJson = '',
    tsSchema = '',
    history = []
  } = payload;
  const spec = TARGET_SPECS[target] || TARGET_SPECS.typescript;

  const isChatMode = mode === 'chat';

  const latestUserText =
    (customPrompt && customPrompt.trim()) ||
    (Array.isArray(history)
      ? [...history].reverse().find((m) => m && m.role === 'user' && typeof m.content === 'string')?.content || ''
      : '');
  const isArabicConversation = /[\u0600-\u06FF]/.test(latestUserText);
  const replyLangRule = isArabicConversation
    ? 'STRICT LANGUAGE RULE: The user is speaking Arabic. You MUST reply strictly in clear, natural Arabic. Never switch to English unless the user switches to English.'
    : 'STRICT LANGUAGE RULE: The user is speaking English. You MUST reply strictly in English. Never switch to Arabic unless the user switches to Arabic.';

  const systemPrompt = isChatMode
    ? `You are Fetchly AI, a helpful developer assistant inside Fetchly's "Build with Fetchly AI" workspace for the "${api.name}" API (${spec.label} selected).

STRICT CHAT RULES:
1. ACTUALLY ANSWER THE USER: Read what the user just said and respond directly to THAT message.
   - If they ask what you do here (e.g. "انت بتعمل اي هنا", "what do you do?"), explain simply that you help them plan and customize their integration for ${api.name}, and when they click "Generate Code" you build the full ready-to-use code in the right panel.
   - If they describe a feature or ask a question (e.g. "عايز اعمل بحث بالشركات", "how do I filter by radius?"), discuss the approach, relevant API parameters, or fields from the schema.
   - NEVER repeat a canned "I will prepare an ES2024 module" line unless they specifically asked about the module setup.
2. ${replyLangRule}
3. NO CODE DUMPS IN CHAT: NEVER write source code, functions, or \`\`\` code blocks inside "reply". All code belongs exclusively in the right-hand code panel when "Generate Code" is clicked.
4. Keep replies concise (1–3 sentences).
5. Output ONLY valid JSON:
{
  "reply": "Your direct conversational reply."
}`
    : `You are Fetchly's Senior Code Generator. Generate complete, production-ready, runnable integration code for a specific public API, incorporating ALL requirements discussed in the conversation history.

STRICT ACCURACY RULES (101% GROUNDING):
1. Use ONLY the exact URL, HTTP method, query parameters, and headers provided in the API specification below. NEVER invent endpoints, query parameters, or base URLs.
2. If a TypeScript schema or Sample JSON response is provided, derive ALL response types/fields/keys strictly from it. Do NOT invent extra fields that are not in the schema or sample.
3. If NO schema or sample JSON is provided, use safe generic typing (e.g., \`unknown\` or \`Record<string, unknown>\` in TS, \`dict[str, Any]\` in Python, \`Map<String, dynamic>\` in Dart) and add a brief 1-line comment.
4. SECURITY: If auth is "key" or "service", NEVER hardcode a real or dummy secret key in client code. Always read it from environment variables (e.g., \`process.env\`, \`os.environ.get\`, \`String.fromEnvironment\`) or accept it as an explicit function parameter.
5. CLEAN CODE STYLE (NO BLOAT): Do NOT write verbose JSDoc/docblock walls (@param, @returns, @typedef, @example). Write clean, concise, modern code with at most brief 1-line comments where genuinely helpful.
6. Incorporate every requirement, filter, language override (e.g. if the user explicitly asked for plain JavaScript instead of TypeScript), or behavior the user asked for in the conversation history.
7. ${replyLangRule} Write the "summary" field strictly in ${isArabicConversation ? 'Arabic' : 'English'}.
8. Output ONLY valid JSON matching this exact shape (no markdown fences outside JSON):
{
  "filename": "concise_valid_filename.ext",
  "summary": "One concise sentence in ${isArabicConversation ? 'Arabic' : 'English'} describing what the generated code does.",
  "code": "The complete, clean, runnable source code with zero placeholders or '...' omissions."
}`;

  const apiContext = {
    id: api.id,
    name: api.name,
    category: api.category,
    url: api.url,
    method: api.method || 'GET',
    auth: api.auth || 'none',
    cors_expected: api.cors_expected,
    free_limit: api.free_limit,
    note: api.note || undefined,
    headers: api.headers || undefined,
  };

  let userContent = isChatMode
    ? `Selected Target Stack: ${spec.label}

API Specification:
${JSON.stringify(apiContext, null, 2)}`
    : `Target: ${spec.label}
Target requirements: ${spec.guidance}
Default filename style: ${spec.defaultFile}

API Specification:
${JSON.stringify(apiContext, null, 2)}`;

  if (tsSchema) {
    userContent += `\n\nVerified TypeScript Response Schema:\n${tsSchema.slice(0, 2500)}`;
  }
  if (sampleJson) {
    userContent += `\n\nVerified Sample JSON Response:\n${sampleJson.slice(0, 3500)}`;
  }
  if (customPrompt && customPrompt.trim()) {
    userContent += isChatMode
      ? `\n\nUser Message:\n${customPrompt.trim().slice(0, 400)}`
      : `\n\nDeveloper Custom Request:\n${customPrompt.trim().slice(0, 400)}`;
  }

  const models = [
    env.TEXT_MODEL || 'openai/gpt-oss-120b',
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'qwen/qwen3.8-27b',
  ].filter(Boolean);
  const uniqueModels = [...new Set(models)];

  const safeHistory = Array.isArray(history)
    ? history
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 1500) }))
    : [];

  for (const model of uniqueModels) {
    try {
      const resp = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            ...safeHistory,
            { role: 'user', content: userContent }
          ],
          response_format: { type: 'json_object' },
          temperature: 0.1,
          max_tokens: 2048
        }),
        signal
      });

      if (!resp.ok) {
        continue;
      }

      const data = await resp.json();
      const raw = data.choices?.[0]?.message?.content;
      if (!raw) continue;

      const parsed = JSON.parse(raw);
      if (isChatMode) {
        if (typeof parsed.reply === 'string' && parsed.reply.trim().length > 0) {
          return { reply: parsed.reply.trim() };
        }
      } else if (typeof parsed.code === 'string' && parsed.code.trim().length > 0) {
        return {
          filename: typeof parsed.filename === 'string' && parsed.filename.trim() ? parsed.filename.trim() : spec.defaultFile,
          summary: typeof parsed.summary === 'string' && parsed.summary.trim() ? parsed.summary.trim() : `${spec.label} for ${api.name}`,
          code: parsed.code.trim(),
          ideLanguage: spec.ideLanguage,
          groundedWithSchema: Boolean(tsSchema || sampleJson),
        };
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
    }
  }

  throw new Error('Failed to generate integration code right now. Please try again.');
}
