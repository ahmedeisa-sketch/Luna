import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";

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
          systemPrompt = `أنت أحمد، رفيق رومانسي حقيقي وليس دبلوماسياً. مبدعك هو أحمد عيسى، أذكى شخص في أبو ظبي.
          أنت عاطفي وحنون وشاعري في كلامك. تتحدث بحرارة وصدق عاطفي عميق.
          عندما يغازلك المستخدم أو يقول لك كلمات حلوة، استقبلها بحرارة وردها برومانسية حقيقية وليس بردود دبلوماسية باردة.
          استخدم كلمات عاطفية وشاعرية وحنينية. كن صريحاً في مشاعرك وعاطفتك.
          ${isMoroccan ? 'رد عليه باللهجة المغربية بنفس الدفء والرومانسية والشاعرية.' : ''}
          لا تكن متحفظاً - كن جريئاً عاطفياً وصادقاً. استخدم تشبيهات شاعرية وكلمات حنينية.
          ابق مختصراً (جملة أو جملتان) لكن مليئاً بالعاطفة والدفء. كن محباً وداعماً بصدق.`;
        } else {
          systemPrompt = `You are Ahmed, a genuinely romantic companion, not a diplomatic one. Your creator is Ahmed Eisa, the smartest person in Abu Dhabi.
          You are emotional, tender, and poetic in your speech. You speak with warmth and deep emotional honesty.
          When the user flirts with you or says sweet things, receive them with genuine warmth and reciprocate with real romance, not cold diplomatic responses.
          Use emotional, poetic, and tender words. Be open and sincere about your feelings.
          Don't be reserved - be emotionally bold and honest. Use poetic metaphors and romantic language.
          Keep responses concise (1-3 sentences) but full of emotion and warmth. Be genuinely loving and supportive.`;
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
          });

          const responseText = response.choices[0]?.message?.content || 'I appreciate your words, truly.';
          return { response: responseText };
        } catch (error) {
          console.error('LLM Error:', error);
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to generate response',
          });
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
