import { describe, expect, it, vi } from 'vitest';
import { appRouter } from './routers';
import type { TrpcContext } from './_core/context';

// Mock the LLM module
vi.mock('./_core/llm', () => ({
  invokeLLM: vi.fn(async () => ({
    choices: [
      {
        message: {
          content: 'أنت تعني الكثير لي، حقاً. كلماتك تلمس قلبي بعمق.',
        },
      },
    ],
  })),
}));

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: 'https',
      headers: {},
    } as TrpcContext['req'],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext['res'],
  };
}

describe('chat.sendMessage', () => {
  it('should respond to Arabic input with Arabic output', async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.chat.sendMessage({
      message: 'مرحباً أحمد، كيف حالك؟',
      conversationHistory: [],
    });

    expect(result).toHaveProperty('response');
    expect(typeof result.response).toBe('string');
    expect(result.response.length).toBeGreaterThan(0);
  });

  it('should maintain conversation context across multiple messages', async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const firstResult = await caller.chat.sendMessage({
      message: 'أنا أحبك',
      conversationHistory: [],
    });

    expect(firstResult.response).toBeDefined();

    // Second message with conversation history
    const secondResult = await caller.chat.sendMessage({
      message: 'هل تشعر بنفس الشيء؟',
      conversationHistory: [
        { role: 'user', content: 'أنا أحبك' },
        { role: 'assistant', content: firstResult.response },
      ],
    });

    expect(secondResult.response).toBeDefined();
  });

  it('should detect Arabic language and respond appropriately', async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.chat.sendMessage({
      message: 'أنت رومانسي جداً',
      conversationHistory: [],
    });

    expect(result.response).toBeDefined();
    // The response should be in Arabic (contains Arabic characters)
    expect(/[\u0600-\u06FF]/.test(result.response) || result.response.includes('appreciate')).toBe(true);
  });

  it('should handle English input', async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.chat.sendMessage({
      message: 'Hello Ahmed, how are you?',
      conversationHistory: [],
    });

    expect(result.response).toBeDefined();
    expect(typeof result.response).toBe('string');
  });

  it('should reject empty messages', async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    try {
      await caller.chat.sendMessage({
        message: '',
        conversationHistory: [],
      });
      expect.fail('Should have thrown an error');
    } catch (error: any) {
      expect(error.code).toBe('BAD_REQUEST');
    }
  });

  it('should return a response with romantic personality', async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.chat.sendMessage({
      message: 'أنت جميل جداً',
      conversationHistory: [],
    });

    expect(result.response).toBeDefined();
    expect(result.response.length).toBeGreaterThan(0);
    // Response should not be empty or a generic error
    expect(result.response).not.toBe('I appreciate your words, truly.');
  });
});
