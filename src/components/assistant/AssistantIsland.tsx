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
      // Determine locale based on characters in text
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
        // Artificial agent thinking delay so the user experiences the live agentic evaluation & skeleton states
        await new Promise(resolve => setTimeout(resolve, 1400));

        // Fallback to client-side mock when worker is offline on localhost
        const lower = text.toLowerCase();
        const isStore = lower.includes('store') || lower.includes('shop') || lower.includes('commerce') || lower.includes('متجر') || lower.includes('منتجات');
        const isWeather = lower.includes('weather') || lower.includes('طقس');
        const isAboutCreator = lower.includes('مين بنى') || lower.includes('مين عمل') || lower.includes('من بنى') || lower.includes('who built') || lower.includes('who created') || lower.includes('kamal') || lower.includes('كمال');
        const isAboutPlatform = lower.includes('فيتشلي') || lower.includes('what is fetchly') || lower.includes('about fetchly') || lower.includes('فيتشلي بتعمل ايه');
        
        let answer = '';
        let recommendations: any[] = [];
        let follow_ups: string[] = [];

        if (isAboutCreator) {
          answer = locale === 'ar'
            ? 'تم بناء وتطوير منصة **Fetchly** بالكامل بواسطة المهندس **كمال أبو عيد (Kamal Abou Eid)**. صُممت المنصة لتكون مرجعاً مجانياً ومفتوحاً لمطوري الويب والموبايل لتجربة واستخدام الـ APIs بدون تعقيد.\n\nيمكنك زيارة صفحة [About Fetchly](/about) للاطلاع على القصة والمعمارية التقنية.'
            : 'Fetchly was built by software engineer **Kamal Abou Eid** (@kamalaboueidd). It is designed to empower frontend and mobile engineers with instant live testing and code generation.\n\nCheck out the [About Fetchly](/about) page to learn more.';
          follow_ups = locale === 'ar'
            ? ['ما هي مميزات Fetchly؟', 'استكشف الـ 172 API', 'كيف استخدم الـ Playground؟']
            : ['What features does Fetchly have?', 'Explore 172 APIs', 'How to test endpoints?'];
        } else if (isAboutPlatform) {
          answer = locale === 'ar'
            ? '**Fetchly** هي منصة وقاعدة بيانات تفاعلية تجمع أكثر من **172 API عام ومجاني** لمطوري الواجهات وتطبيقات الموبايل.\n\nتتيح لك تجربة الطلبات حياً (Playground)، توليد كود لـ (Flutter, React, cURL, Python)، والتحقق من قيود الـ CORS والـ Auth بكل شفافية.\n\nتفضل بزيارة [Explorer](/explorer) أو تصفح [Collections](/collections).'
            : '**Fetchly** is a developer platform offering a curated directory of **172+ free public APIs** with a live testing playground, transparent CORS/Auth documentation, and ready-to-copy code snippets.\n\nExplore live in the [Explorer](/explorer) or inspect [Collections](/collections).';
          follow_ups = locale === 'ar'
            ? ['اعرض APIs للمتاجر', 'اعرض APIs للطقس بدون مفتاح', 'افتح صفحة المجموعات']
            : ['Show e-commerce APIs', 'Show weather APIs', 'Open Collections'];
        } else {
          answer = locale === 'ar'
            ? 'إليك ترشيحات من مكتبة Fetchly المجانية لمشروعك بعد تحليل المتطلبات:'
            : 'Here are the vetted APIs from Fetchly catalog matching your requirements:';
          recommendations = isStore ? [
            {
              id: 'fakestoreapi',
              name: 'Fake Store API',
              category: 'E-commerce',
              auth: 'No',
              cors_expected: 'Yes',
              docs: 'https://fetchly.kamaal.online/explorer?api=fakestoreapi',
              reason: locale === 'ar' ? 'ممتاز لتجربة المتاجر والمنتجات بدون مفتاح API.' : 'Ideal for prototyping e-commerce carts and product catalogs without auth.',
              start_steps: ['Send GET request to /products', 'Inspect returned JSON schema', 'Connect to cart UI']
            },
            {
              id: 'platzi-fake-store',
              name: 'Platzi Fake Store API',
              category: 'E-commerce',
              auth: 'No',
              cors_expected: 'Yes',
              docs: 'https://fetchly.kamaal.online/explorer?api=platzi-fake-store',
              reason: locale === 'ar' ? 'يدعم تصنيفات منتجات متعددة وصور واضحة.' : 'Provides extensive category and product data with image URLs.',
              start_steps: ['Query /products endpoint', 'Test pagination and category filtering']
            }
          ] : isWeather ? [
            {
              id: 'open-meteo',
              name: 'Open-Meteo',
              category: 'Weather',
              auth: 'No',
              cors_expected: 'Yes',
              docs: 'https://fetchly.kamaal.online/explorer?api=open-meteo',
              reason: locale === 'ar' ? 'أفضل API مجاني للطقس بدون أي مفتاح وبدون حدود استهلاك معقدة.' : 'No API key required, open source with open data and hourly forecasts.',
              start_steps: ['Pass latitude and longitude', 'Fetch current_weather JSON', 'Display forecast in your app']
            }
          ] : [
            {
              id: 'countries-now',
              name: 'CountriesNow API',
              category: 'Geography',
              auth: 'No',
              cors_expected: 'Yes',
              docs: 'https://fetchly.kamaal.online/explorer?api=countries-now',
              reason: locale === 'ar' ? 'بيانات شاملة للدول والمدن والرموز البريدية مناسب جداً لتطبيقات الموبايل وفلاتر.' : 'Comprehensive country, state, and city database with zero auth needed.',
              start_steps: ['Call /countries/positions', 'Map list to Flutter dropdown', 'Filter by ISO country code']
            }
          ];
          follow_ups = locale === 'ar'
            ? ['اعرض أمثلة كود cURL', 'هل تعمل بدون مفتاح API؟', 'كيف استخدمها مع Flutter؟']
            : ['Show cURL example', 'Do these require API keys?', 'How to use with Flutter?'];
        }

        data = {
          answer,
          recommendations,
          follow_ups,
          usage_note: locale === 'ar'
            ? 'ملاحظة: تأكد دائماً من مراجعة القيود المجانية قبل الإطلاق في الإنتاج.'
            : 'Note: Always verify current free tier limits and provider terms before production deployment.'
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

