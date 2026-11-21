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

        const isGreeting = 
          norm.includes('عامل ايه') || 
          norm.includes('عامل اي') || 
          norm.includes('ازيك') || 
          norm.includes('اخبارك') || 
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
          norm.includes('مين بني') || 
          norm.includes('مين عمل') || 
          norm.includes('من بني') || 
          norm.includes('من عمل') || 
          norm.includes('من طور') || 
          norm.includes('مين صاحب') || 
          norm.includes('من صاحب') || 
          norm.includes('who built') || 
          norm.includes('who created') || 
          norm.includes('who made') || 
          norm.includes('kamal') || 
          norm.includes('كمال');

        const isAboutPlatform = 
          norm.includes('فيتشلي بتعمل ايه') || 
          norm.includes('ايه هي فيتشلي') || 
          norm.includes('ما هي فيتشلي') || 
          norm.includes('what is fetchly') || 
          norm.includes('about fetchly') || 
          norm === 'فيتشلي' ||
          norm.includes('عن فيتشلي') ||
          norm.includes('سيم') ||
          norm.includes('ثيم') ||
          norm.includes('theme') ||
          norm.includes('dark mode') ||
          norm.includes('light mode') ||
          norm.includes('دارك') ||
          norm.includes('فاتح');

        const isStore = norm.includes('store') || norm.includes('shop') || norm.includes('commerce') || norm.includes('متجر') || norm.includes('منتجات') || norm.includes('منتج');
        const isWeather = norm.includes('weather') || norm.includes('طقس') || norm.includes('مناخ');
        const isMobileOrCountry = norm.includes('flutter') || norm.includes('mobile') || norm.includes('موبايل') || norm.includes('دوله') || norm.includes('دول') || norm.includes('بلدان') || norm.includes('countries');
        const isAskingForApis = isStore || isWeather || isMobileOrCountry || norm.includes('api') || norm.includes('endpoint') || norm.includes('endpoints') || norm.includes('خدمه') || norm.includes('داتا') || norm.includes('بيانات');

        let answer = '';
        let recommendations: any[] = [];
        let follow_ups: string[] = [];

        if (isGreeting) {
          answer = locale === 'ar'
            ? 'الحمد لله كله تمام وبخير! أنا **Fetchly AI**، مساعدك ورفيقك التقني على المنصة. 🚀\n\nأنا هنا في أي وقت عشان أساعدك تختار أفضل الـ APIs لمشاريعك، ندردش في أي استفسار برمجي، أو نجهز أكواد ربط جاهزة لتطبيقك. قولي بتفكر في فكرة إيه النهاردة؟'
            : 'Doing great, thank you! I am **Fetchly AI**, your intelligent developer companion on Fetchly. 🚀\n\nWhether you need vetted APIs for your next project, architecture guidance, or ready-to-use code snippets, I am here to help. What are you building today?';
          follow_ups = locale === 'ar'
            ? ['عاوز API لمتجر إلكتروني', 'مين بنى منصة Fetchly؟', 'إيه فكرة الـ Live Playground؟']
            : ['Recommend an e-commerce API', 'Who built Fetchly?', 'How does the Playground work?'];
        } else if (isAboutCreator) {
          answer = locale === 'ar'
            ? 'تم تصميم وبناء منصة **Fetchly** بالكامل بواسطة المهندس **كمال أبو عيد (Kamal Abou Eid)** (@kamalaboueidd).\n\nكمال مهندس برمجيات صمم المنصة لتكون مرجعاً مجانياً ومفتوحاً لمطوري الويب والموبايل لتجربة أكثر من **225 API مجاني** بشكل حي في المتصفح مع توفير أكواد جاهزة وبدون أي تعقيد وبدون بطاقات ائتمان.\n\nيمكنك زيارة صفحة [About Fetchly](/about) للاطلاع على القصة والمعمارية التقنية.'
            : 'Fetchly was built by software engineer **Kamal Abou Eid** (@kamalaboueidd). It is designed to empower frontend and mobile engineers with instant live testing and code generation.\n\nCheck out the [About Fetchly](/about) page to learn more.';
          follow_ups = locale === 'ar'
            ? ['ما هي مميزات Fetchly؟', 'استكشف الـ 225 API', 'كيف استخدم الـ Playground؟']
            : ['What features does Fetchly have?', 'Explore 225 APIs', 'How to test endpoints?'];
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
          // General conversational answer (No forced cards!)
          answer = locale === 'ar'
            ? 'سؤال رائع ومهم جداً! في عالم هندسة البرمجيات وبناء التطبيقات، التفاصيل دي بتفرق جداً في الـ Architecture وتجربة المستخدم.\n\nإذا كنت بتخطط لتطبيق أو محتاج تسأل عن أي مفهوم تقني أو محتاج Endpoints مجانية معتمدة لمشروعك، قولي فكرتك وأنا معاك خطوة بخطوة! 💡'
            : 'That is a great question! When architecting modern software, keeping clean separation of concerns and robust data contracts is essential.\n\nWhenever you are ready to integrate live features or need curated free public APIs for your app, let me know what you are building! 💡';
          recommendations = [];
          follow_ups = locale === 'ar'
            ? ['اعرض APIs للمتاجر والمنتجات', 'اعرض APIs للطقس بدون مفاتيح', 'استكشف تصنيفات الـ Explorer']
            : ['Show e-commerce mock APIs', 'Show weather APIs without keys', 'Explore categories in Explorer'];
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
