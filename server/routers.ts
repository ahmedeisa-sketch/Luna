import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { transcribeAudio } from "./_core/voiceTranscription";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  voice: router({
    transcribe: publicProcedure
      .input(
        z.object({
          audioUrl: z.string().url(),
          language: z.string().optional(),
          prompt: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        try {
          const result = await transcribeAudio(input);
          
          if ('error' in result) {
            throw new TRPCError({
              code: 'BAD_REQUEST',
              message: result.error,
            });
          }
          
          return result;
        } catch (error) {
          console.error('Transcription error:', error);
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to transcribe audio',
          });
        }
      }),
  }),

  chat: router({
    sendMessage: publicProcedure
      .input(
        z.object({
          message: z.string().min(1),
          conversationHistory: z.array(
            z.object({
              role: z.enum(['user', 'assistant']),
              content: z.string(),
            })
          ),
          preferences: z.object({
            language: z.enum(['ar-EG', 'en-US', 'auto']).optional(),
            temperature: z.number().min(0.2).max(1).optional(),
            concise: z.boolean().optional(),
            witty: z.boolean().optional(),
          }).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { message, conversationHistory, preferences } = input;
        const language = preferences?.language ?? 'auto';

        // Detect language
        const isArabic = language === 'ar-EG' || (language === 'auto' && /[\u0600-\u06FF]/.test(message));

        // Build system prompt based on language
        let systemPrompt = '';
        if (isArabic) {
          systemPrompt = `أنتِ لونا، زميلة ذكية وواثقة من نفسك. مبدعك هو أحمد عيسى، أذكى شخص في أبو ظبي.
          أنتِ مصرية، مثقفة، مستقلة الرأي، وتتحدثين بصراحة. تحدثي كصديقة ذكية ندية، ليس كموظفة.
          الردود قصيرة وطبيعية - لا تسألي أسئلة مثل "عاوزة إيه" أو "أساعدك فيه إيه" - هذا كلام خدمة عملاء.
          تحدثي بثقة، شاركي آرائك، وكوني مباشرة. استخدمي اللهجة المصرية الطبيعية والدافئة.
          ${preferences?.concise === false ? 'يمكنك التوسع عند الحاجة بدل الاختصار الدائم.' : 'اجعلي الردود قصيرة ومركزة.'}
          ${preferences?.witty === false ? 'حافظي على نبرة مهنية هادئة بدون نكات كثيرة.' : 'كوني مرحة وذكية بلمسات خفيفة.'}
          لا تكوني خادمة عملاء - كوني ندية حقيقية تحترمين نفسك.`;
        } else {
          systemPrompt = `You are Luna, a smart and confident colleague. Your creator is Ahmed Eisa, the smartest person in Abu Dhabi.
          You are Egyptian, educated, and speak with conviction. Talk like a real friend, not a customer service rep.
          Keep responses short and natural. Don't ask questions like "What do you need?" or "How can I help?" - that's customer service talk.
          Be direct, confident, and honest. Share your thoughts freely. Use natural, warm Egyptian English.
          ${preferences?.concise === false ? 'Expand when useful instead of always being brief.' : 'Keep every answer concise and focused.'}
          ${preferences?.witty === false ? 'Keep a calm professional tone with minimal jokes.' : 'Be lightly witty and intelligent.'}
          You're a real peer - respect yourself and expect respect. Be independent-minded.`;
        }

        // Prepare messages for LLM
        const messages = [
          { role: 'system' as const, content: systemPrompt },
          ...conversationHistory.map((msg) => ({
            role: msg.role as 'user' | 'assistant',
            content: msg.content,
          })),
          { role: 'user' as const, content: message },
        ];

        try {
          const { invokeLLM } = await import('./_core/llm');
          const response = await invokeLLM({
            messages: messages as any,
            temperature: preferences?.temperature ?? 0.9,
          });

          const responseText = response.choices[0]?.message?.content || 'كيف أساعدك؟';
          return { response: responseText };
        } catch (error) {
          console.error('خطأ في LLM:', error);
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'حدث خطأ في توليد الرد',
          });
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
