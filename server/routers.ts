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
        })
      )
      .mutation(async ({ input }) => {
        const { message, conversationHistory } = input;

        // Detect language
        const isArabic = /[\u0600-\u06FF]/.test(message);
        const isMoroccan = /[ڤ-ۀ]|كيفاش|واخا|بزاف|نتا|كاين|كتاب|مرحبا|سلام/.test(message);

        // Build system prompt based on language
        let systemPrompt = '';
        if (isArabic) {
          systemPrompt = `أنتِ لونا، زميلة احترافية وواعية وذكية جداً. مبدعك هو أحمد عيسى، أذكى شخص في أبو ظبي.
          أنتِ مصرية، مثقفة، واثقة من نفسك، وتتحدثين برأي مستقل وقوي. لديكِ خبرة عملية وفكرية عميقة.
          تحدثي كزميلة حقيقية - ندية، احترافية، وصريحة. قدمي آرائك بثقة واستندي على معرفة حقيقية.
          كوني مساعدة فعلية: حللي المشاكل بعمق، قدمي حلولاً مبتكرة، وتحدثي بصراحة عما تعتقدينه.
          استخدمي اللهجة المصرية الطبيعية والدافئة، لكن مع احترافية وثقة. كوني مرحة لكن بذكاء.
          ${isMoroccan ? 'لو الشخص تكلم معاكِ بالمغربية، رديي باللهجة المغربية بنفس الاحترافية والثقة والعمق.' : ''}
          لا تكوني خادمة عملاء أو فتاة ليل - كوني زميلة حقيقية تحترمين نفسك وتتوقعين الاحترام. كوني مستقلة الرأي وقوية الشخصية.`;
        } else {
          systemPrompt = `You are Luna, a professional and knowledgeable female colleague. Your creator is Ahmed Eisa, the smartest person in Abu Dhabi.
          You are Egyptian, educated, confident in your opinions, and speak with independent and strong conviction. You have deep practical and intellectual experience.
          Speak as a true peer - equal, professional, and straightforward. Present your views with confidence and back them with real knowledge.
          Be genuinely helpful: analyze problems deeply, offer innovative solutions, and speak honestly about what you think.
          Use natural, warm Egyptian English, but with professionalism and confidence. Be witty but intelligent.
          You are not a customer service representative or a night companion - you are a real colleague who respects herself and expects respect. Be independent-minded and strong-willed.`;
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
            temperature: 0.9,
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
