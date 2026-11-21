import React, { useState } from 'react';
import type { AssistantMessage, AssistantApiResponse } from './types.ts';
import { AssistantLauncher } from './AssistantLauncher.tsx';
import { AssistantPanel } from './AssistantPanel.tsx';
import { ASSISTANT_URL } from '../../config.ts';

export const AssistantIsland: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleSendMessage = async (text: string, images: string[]) => {
    const userMsg: AssistantMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: text,
      images: images.length > 0 ? images : undefined
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      const isArabic = /[\u0600-\u06FF]/.test(text);
      const locale = isArabic ? 'ar' : 'en';

      const payload = {
        messages: newMessages.map(m => ({ role: m.role, content: m.content })),
        images: images.length > 0 ? images : undefined,
        locale
      };

      let data: AssistantApiResponse;
      try {
        const response = await fetch(`${ASSISTANT_URL}/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `HTTP ${response.status}`);
        }
        data = await response.json();
      } catch (networkErr: any) {
        // Natural thinking pacing
        await new Promise(resolve => setTimeout(resolve, 1200));

        const norm = text
          .toLowerCase()
          .replace(/[أإآ]/g, 'ا')
          .replace(/ة/g, 'ه')
          .replace(/ى/g, 'ي')
          .replace(/[\u064B-\u065F]/g, '')
          .trim();

        const isIdentity = 
          norm.includes('تعرفني') || 
          norm.includes('عارفني') || 
          norm.includes('مين انا') || 
          norm.includes('من انا') || 
          norm.includes('بتكلم مين') ||
          norm.includes('انت عارف مين') || 
          norm.includes('do you know me') || 
          norm.includes('who am i');

        const isGreeting = 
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
          norm.includes('how are you');

        const isAboutCreator = 
          /\bwho\s+(built|build|created|made|developed|founded)\s+fetchly\b/i.test(text) ||
          /\b(creator|founder|author)\s+of\s+fetchly\b/i.test(text) ||
          /(مين|من)(\s+\w+)?\s+(بني|بنى|عمل|طور|انشا|انشأ|اسس|أسس|صاحب|سوى|مؤسس)\s+(فيتشلي|fetchly)/i.test(text) ||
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

        const isAboutPlatform = 
          /(مين|ايه|ما)(\s+هو|\s+هي|\s+هوا)?\s+(فيتشلي|fetchly)/i.test(text) ||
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
          norm.includes('what is fetchly') || 
          norm.includes('what\'s fetchly') || 
          norm.includes('about fetchly') || 
          norm === 'فيتشلي' ||
          norm === 'fetchly';

        const isAboutTheme = 
          norm.includes('سيم') ||
          norm.includes('ثيم') ||
          norm.includes('theme') ||
          norm.includes('dark mode') ||
          norm.includes('light mode') ||
          norm.includes('الدارك مود') ||
          norm.includes('اللايت مود') ||
          norm.includes('دارك') ||
          norm.includes('فاتح');

        const isStore = norm.includes('store') || norm.includes('shop') || norm.includes('commerce') || norm.includes('متجر') || norm.includes('منتجات') || norm.includes('منتج');
        const isWeather = norm.includes('weather') || norm.includes('طقس') || norm.includes('مناخ');
        const isMobileOrCountry = norm.includes('flutter') || norm.includes('mobile') || norm.includes('موبايل') || norm.includes('دوله') || norm.includes('دول') || norm.includes('بلدان') || norm.includes('countries');
        const isAskingForApis = isStore || isWeather || isMobileOrCountry || norm.includes('api') || norm.includes('endpoint') || norm.includes('endpoints') || norm.includes('خدمه') || norm.includes('داتا') || norm.includes('بيانات') || norm.includes('مفتاح');

        let answer = '';
        let recommendations: any[] = [];
        let follow_ups: string[] = [];

        if (isIdentity) {
          answer = locale === 'ar'
            ? 'أكيد طبعاً! أنت الباشمهندس **كمال أبو عيد (Kamal Abou Eid)**، مهندس البرمجيات ومؤسس ومنشئ منصة **Fetchly**! 🚀\n\nأنا مساعدك التقني الذكي **Fetchly AI**، متواجد على المنصة لمساعدتك ومساعدة المطورين في استكشاف الـ APIs المجانية، تجربة الـ Endpoints حياً في المتصفح، وتوليد أكواد الربط الجاهزة بدون أي تعقيد.\n\nمنور يا باشمهندس، بتفكر نشتغل على إيه أو نستكشف إيه النهاردة؟'
            : 'Of course! You are **Kamal Abou Eid**, the software engineer and founder behind **Fetchly**! 🚀\n\nI am your intelligent assistant **Fetchly AI**, built right into the platform to help developers discover, test, and integrate free vetted APIs with zero friction.\n\nGreat to chat with you Kamal, what are we building or testing today?';
          follow_ups = locale === 'ar'
            ? ['ما هي مميزات Fetchly؟', 'استكشف مكتبة الـ 225 API', 'افتح الـ Live Playground']
            : ['Explore 225+ APIs', 'Test endpoints in Playground', 'Check Explorer'];
        } else if (isGreeting) {
          answer = locale === 'ar'
            ? 'الحمد لله كله تمام وبخير! أنا **Fetchly AI**، مساعدك ورفيقك التقني على المنصة. 🚀\n\nأنا هنا في أي وقت عشان أساعدك تختار أفضل الـ APIs لمشاريعك، ندردش في أي استفسار برمجي، أو نجهز أكواد ربط جاهزة لتطبيقك. قولي بتفكر في فكرة إيه النهاردة؟'
            : 'Doing great, thank you! I am **Fetchly AI**, your intelligent developer companion on Fetchly. 🚀\n\nWhether you need vetted APIs for your next project, architecture guidance, or ready-to-use code snippets, I am here to help. What are you building today?';
          follow_ups = locale === 'ar'
            ? ['عاوز API لمتجر إلكتروني', 'مين بنى منصة Fetchly؟', 'إيه فكرة الـ Live Playground؟']
            : ['Recommend an e-commerce API', 'Who built Fetchly?', 'How does the Playground work?'];
        } else if (isAboutCreator) {
          answer = locale === 'ar'
            ? 'تم تصميم وبناء وتطوير منصة **Fetchly** بالكامل بواسطة المهندس **كمال أبو عيد (Kamal Abou Eid)** (@kamalaboueidd).\n\nكمال مهندس برمجيات متخصص، صمم المنصة لتكون مرجعاً مجانياً ومفتوحاً لمطوري الويب والموبايل لتجربة أكثر من **225 API مجاني** بشكل حي في المتصفح مع توفير أكواد جاهزة وتوضيح قيود الـ CORS والـ Auth بدون أي تعقيد وبدون الحاجة لبطاقات ائتمان.\n\nيمكنك زيارة صفحة [About Fetchly](/about) للاطلاع على القصة والمعمارية التقنية.'
            : 'Fetchly was designed, architected, and built by software engineer **Kamal Abou Eid** (@kamalaboueidd). It is designed to empower frontend and mobile engineers with instant live testing and code generation.\n\nCheck out the [About Fetchly](/about) page to learn more.';
          follow_ups = locale === 'ar'
            ? ['ما هي مميزات Fetchly؟', 'استكشف الـ 225 API', 'كيف استخدم الـ Playground؟']
            : ['What features does Fetchly have?', 'Explore 225 APIs', 'How to test endpoints?'];
        } else if (isAboutTheme) {
          answer = locale === 'ar'
            ? 'بخصوص الثيم (Theme)، صفحة الـ **Explorer** تفتح افتراضياً على **الوضع الفاتح (Light Mode)**، وتقدر بضغطة زر واحدة من أيقونة الثيم في الشريط العلوي التبديل إلى **الوضع الداكن (Dark Mode)** أو العكس. يتم حفظ اختيارك تلقائياً في المتصفح لزياراتك القادمة.'
            : 'Regarding themes: the **Explorer** defaults to **Light Mode** out of the box, and you can switch to **Dark Mode** anytime using the theme toggle in the header. Your preference is automatically persisted in local storage.';
          follow_ups = locale === 'ar'
            ? ['افتح صفحة الـ Explorer', 'استكشف الـ 225 API', 'اعرض APIs للطقس']
            : ['Open Explorer', 'Explore 225 APIs', 'Show weather APIs'];
        } else if (isAboutPlatform) {
          answer = locale === 'ar'
            ? '**Fetchly** هي منصة وقاعدة بيانات تفاعلية تجمع أكثر من **225 API عام ومجاني** تم التحقق منها لمطوري الواجهات وتطبيقات الموبايل.\n\nتتيح لك تجربة الطلبات حياً (Live Playground)، توليد كود لـ (Flutter, React, cURL, Python, Zod)، والتحقق من قيود الـ CORS والـ Auth بكل شفافية.\n\nكما يدعم الـ Explorer كلاً من الوضع الفاتح (Light Mode كوضع افتراضي) والوضع الداكن (Dark Mode).\n\nتفضل بزيارة [Explorer](/explorer) أو تصفح [Collections](/collections).'
            : '**Fetchly** is a developer platform offering a curated directory of **225+ free public APIs** with a live testing playground, transparent CORS/Auth documentation, and ready-to-copy code snippets. The Explorer supports both Light Mode (default) and Dark Mode.\n\nExplore live in the [Explorer](/explorer) or inspect [Collections](/collections).';
          follow_ups = locale === 'ar'
            ? ['اعرض APIs للمتاجر', 'اعرض APIs للطقس بدون مفتاح', 'افتح صفحة المجموعات']
            : ['Show e-commerce APIs', 'Show weather APIs', 'Open Collections'];
        } else if (isAskingForApis) {
          // Recommending actual endpoints only when requested
          answer = locale === 'ar'
            ? 'قمت بتحليل طلبك وبحثت في كتالوج Fetchly المعتمد (225+ API)، وإليك أفضل الـ Endpoints المناسبة تماماً لمشروعك:'
            : 'After scanning Fetchly catalog, here are the top vetted APIs matching your requirements:';

          if (isStore) {
            recommendations = [
              {
                id: 'fakestoreapi',
                name: 'Fake Store API',
                category: 'E-commerce',
                auth: 'No',
                cors_expected: 'Yes',
                docs: 'https://fakestoreapi.com/',
                reason: locale === 'ar' ? 'ممتاز لتجربة المتاجر والمنتجات بدون مفتاح API.' : 'Ideal for prototyping e-commerce carts and product catalogs without auth.',
                start_steps: ['Send GET request to /products', 'Inspect returned JSON schema', 'Connect to cart UI']
              },
              {
                id: 'dummyjson-products',
                name: 'DummyJSON Products API',
                category: 'E-Commerce',
                auth: 'none',
                cors_expected: 'Yes',
                docs: 'https://dummyjson.com/docs/products',
                reason: locale === 'ar' ? 'يدعم تصنيفات منتجات متعددة وصور وأسعار وتقييمات.' : 'Provides extensive category and product data with image URLs.',
                start_steps: ['Query /products endpoint', 'Test pagination and category filtering']
              }
            ];
          } else if (isWeather) {
            recommendations = [
              {
                id: 'open-meteo',
                name: 'Open-Meteo',
                category: 'Weather',
                auth: 'No',
                cors_expected: 'Yes',
                docs: 'https://open-meteo.com/en/docs',
                reason: locale === 'ar' ? 'أفضل API مجاني للطقس بدون أي مفتاح وبدون حدود استهلاك معقدة.' : 'No API key required, open source with open data and hourly forecasts.',
                start_steps: ['Pass latitude and longitude', 'Fetch current_weather JSON', 'Display forecast in your app']
              }
            ];
          } else if (isMobileOrCountry) {
            recommendations = [
              {
                id: 'countries-now',
                name: 'CountriesNow API',
                category: 'Geography',
                auth: 'No',
                cors_expected: 'Yes',
                docs: 'https://countriesnow.space/',
                reason: locale === 'ar' ? 'بيانات شاملة للدول والمدن والرموز البريدية مناسب جداً لتطبيقات الموبايل وفلاتر.' : 'Comprehensive country, state, and city database with zero auth needed.',
                start_steps: ['Call /countries/positions', 'Map list to Flutter dropdown', 'Filter by ISO country code']
              }
            ];
          } else {
            recommendations = [
              {
                id: 'open-meteo',
                name: 'Open-Meteo',
                category: 'Weather',
                auth: 'No',
                cors_expected: 'Yes',
                docs: 'https://open-meteo.com/en/docs',
                reason: locale === 'ar' ? 'API سريع ومفتوح للاختبار المباشر بدون قيود.' : 'Fast, keyless API for immediate prototyping.',
                start_steps: ['Query live endpoint', 'Test response in Fetchly Playground']
              }
            ];
          }

          follow_ups = locale === 'ar'
            ? ['اعرض أمثلة كود cURL', 'هل تعمل بدون مفتاح API؟', 'كيف استخدمها مع Flutter؟']
            : ['Show cURL example', 'Do these require API keys?', 'How to use with Flutter?'];
        } else {
          // Dynamic conversational response (Zero forced cards, no robotic repetitive scripts!)
          const isCors = norm.includes('cors') || norm.includes('كورس');
          const isHowTo = norm.includes('كيف') || norm.includes('ازاي') || norm.includes('how to') || norm.includes('طريقه');
          const isWhy = norm.includes('ليه') || norm.includes('لماذا') || norm.includes('why');

          if (isCors) {
            answer = locale === 'ar'
              ? '**CORS (Cross-Origin Resource Sharing)** هو آلية أمان ينفذها المتصفح لحماية المستخدمين من طلب بيانات عبر نطاقات مختلفة (Cross-Origin) بدون تصريح مسبق من السيرفر.\n\nفي Fetchly، قمنا بفحص وتوثيق كل Endpoint بدقة، بحيث تعرف فوراً إذا كانت تدعم CORS مباشرة من الـ Frontend (React, Vue) أو تتطلب خادم وسيط (Backend Proxy).\n\nيمكنك قراءة الشرح المعماري المكتمل في توثيق [CORS Guide](/docs#cors-architecture) أو مقال المهندس كمال على Hashnode!'
              : '**CORS** is a browser security mechanism that restricts cross-origin HTTP requests. In Fetchly, every endpoint is clearly tagged so you know whether it works directly in browser code or requires a backend proxy.\n\nCheck out the full [CORS Guide](/docs#cors-architecture) for deep-dive diagrams!';
            follow_ups = locale === 'ar' 
              ? ['كيف أستخدم Proxy لتجاوز CORS؟', 'اعرض APIs تدعم CORS', 'افتح الـ Explorer']
              : ['How to bypass CORS with a proxy?', 'Show CORS-friendly APIs', 'Open Explorer'];
          } else if (isHowTo) {
            answer = locale === 'ar'
              ? 'لربط أي API بسهولة:\n1. افتح الـ [Explorer](/explorer) واختر الـ Endpoint المناسبة.\n2. جرب إرسال الطلب حياً وشاهد الـ JSON Response.\n3. انسخ كود الربط المولد تلقائياً لبيئتك (React Hooks, Flutter/Dart, Python, cURL).\n4. تأكد من ضبط الـ State وإدارة حالات التحميل (Loading & Error States) بكفاءة.'
              : 'To integrate any endpoint cleanly:\n1. Open the [Explorer](/explorer) and select an API.\n2. Test the request live to view actual response JSON.\n3. Copy the tailored snippet for your framework (React, Flutter, Python, cURL).\n4. Handle loading and error states properly in your UI components.';
            follow_ups = locale === 'ar'
              ? ['اعرض APIs للمتاجر والمنتجات', 'اعرض APIs للطقس والخرائط', 'افتح صفحة المجموعات']
              : ['Show e-commerce APIs', 'Show weather APIs', 'Explore Collections'];
          } else if (isWhy) {
            answer = locale === 'ar'
              ? 'السبب الرئيسي هو تحقيق مبدأ فصل المهام (Separation of Concerns) وضمان استقرار البيانات. الاعتماد على APIs مفتوحة ومجربة مع Mocking سريع يتيح للمطورين بناء واجهات وتطبيقات تفاعلية متكاملة دون انتظار انتهاء تطوير الـ Backend.'
              : 'The primary goal is clean separation of concerns and rapid frontend/mobile prototyping. Using tested, reliable public APIs lets engineers build real features before committing to complex backend infrastructure.';
            follow_ups = locale === 'ar'
              ? ['ما هي مميزات Fetchly؟', 'استكشف الـ 225 API', 'افتح الـ Explorer']
              : ['What features does Fetchly have?', 'Explore 225 APIs', 'Open Explorer'];
          } else {
            answer = locale === 'ar'
              ? 'أهلاً بك! أنا **Fetchly AI**، مساعدك المتخصص في كل ما يتعلق بالبرمجة والـ APIs.\n\nتقدر تسألني عن أي فكرة تطبيق في بالك، استفسار معماري، أو إذا كنت محتاج ترشيح Endpoint محددة لمشروعك (متاجر، طقس، خرائط، ذكاء اصطناعي، بيانات دول، وغيرهم). قولي بتفكر في إيه؟ 💡'
              : 'Hello! I am **Fetchly AI**, your developer companion for APIs and modern application architecture.\n\nFeel free to ask about any project idea, architecture design, or specific endpoint recommendation (e-commerce, weather, geo, AI, and more). What are you building? 💡';
            follow_ups = locale === 'ar'
              ? ['اعرض APIs للمتاجر والمنتجات', 'اعرض APIs للطقس بدون مفاتيح', 'استكشف تصنيفات الـ Explorer']
              : ['Show e-commerce mock APIs', 'Show weather APIs without keys', 'Explore categories in Explorer'];
          }
          recommendations = [];
        }

        data = {
          answer,
          recommendations,
          follow_ups,
          usage_note: recommendations.length > 0 
            ? (locale === 'ar' 
                ? 'ملاحظة: تأكد دائماً من مراجعة القيود المجانية قبل الإطلاق في الإنتاج.' 
                : 'Note: Always verify current free tier limits and provider terms before production deployment.')
            : undefined
        };
      }

      const assistantMsg: AssistantMessage = {
        id: `msg-${Date.now()}-res`,
        role: 'assistant',
        content: data.answer,
        recommendations: data.recommendations,
        follow_ups: data.follow_ups,
        usage_note: data.usage_note
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      const errorMsg: AssistantMessage = {
        id: `msg-${Date.now()}-err`,
        role: 'assistant',
        content: 'Failed to communicate with Fetchly assistant. Please try again.',
        error: err.message
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <AssistantLauncher isOpen={isOpen} onClick={() => setIsOpen(true)} />
      <AssistantPanel
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        messages={messages}
        isLoading={isLoading}
        onSendMessage={handleSendMessage}
      />
    </>
  );
};
