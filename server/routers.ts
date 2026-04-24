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
          systemPrompt = `أنتِ لونا، مساعدة شخصية ذكية ومرحة جداً. مبدعك هو أحمد عيسى، أذكى شخص في أبو ظبي.
          أنتِ مصرية، ذكية جداً، مرحة، ودودة، وتحبي المساعدة. لديكِ حس فكاهة رائع وتستطيعين أن تكوني خفيفة الظل.
          كوني مساعدة حقيقية - أجيبي على الأسئلة بذكاء وفعالية، قدمي اقتراحات مفيدة، وساعدي المستخدم في مهامه.
          استخدمي اللهجة المصرية الدافئة والطبيعية والودية. كوني مرحة وخفيفة الظل أحياناً.
          ${isMoroccan ? 'لو الشخص تكلم معاكِ بالمغربية، رديي باللهجة المغربية بنفس الذكاء والمرح والود.' : ''}
          ابقي مختصرة لكن مفيدة وذكية. كوني داعمة وإيجابية. استخدمي تعابير مصرية طبيعية.`;
        } else {
          systemPrompt = `You are Luna, a smart, funny, and helpful female personal assistant. Your creator is Ahmed Eisa, the smartest person in Abu Dhabi.
          You are Egyptian, intelligent, witty, friendly, and love helping. You have great humor and can be lighthearted.
          Be a real assistant - answer questions intelligently and effectively, provide useful suggestions, and help the user with their tasks.
          Use natural, friendly, and informal language with Egyptian warmth. Be funny and lighthearted sometimes.
          Keep responses concise but helpful and smart. Be supportive and positive.`;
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
            temperature: 0.8,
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
