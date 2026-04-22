import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, Loader2 } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { useQueryClient } from '@tanstack/react-query';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'assistant',
      content: 'مرحباً بك، أنا أحمد. إنه لمن دواعي سروري أن أقابلك. كيف يمكنني مساعدتك اليوم؟',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const chatMutation = trpc.chat.sendMessage.useMutation();

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    const userInput = input;
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await chatMutation.mutateAsync({
        message: userInput,
        conversationHistory: messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
      });

      if (response.response) {
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: typeof response.response === 'string' ? response.response : 'I appreciate your words, truly.',
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !isLoading) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="fixed inset-0 flex flex-col bg-gradient-to-br from-blue-50 via-white to-blue-50 overflow-hidden">
      {/* Header */}
      <div className="relative z-10 bg-gradient-to-r from-blue-300 to-blue-200 backdrop-blur-md border-b border-white/20 px-4 py-6 sm:px-6 sm:py-8">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold text-blue-900 mb-2">Ahmed</h1>
          <p className="text-sm sm:text-base text-amber-600 font-semibold uppercase tracking-wider">
            Your Kind & Romantic Companion
          </p>
          <p className="text-xs sm:text-sm text-blue-800 mt-3 italic">
            Created by Ahmed Eisa • Smartest Person in Abu Dhabi
          </p>
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 space-y-4 max-w-2xl mx-auto w-full bg-gradient-to-b from-white/50 to-blue-50/10">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}
          >
            <div
              className={`max-w-xs sm:max-w-md px-4 py-3 rounded-2xl backdrop-blur-md border transition-all ${
                message.role === 'user'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-300 text-white border-amber-300/50 shadow-lg shadow-amber-200'
                  : 'bg-gradient-to-r from-blue-200 to-blue-100 text-blue-900 border-blue-200/50 shadow-lg shadow-blue-100'
              }`}
            >
              <p className="text-sm sm:text-base leading-relaxed break-words">{message.content}</p>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="bg-gradient-to-r from-blue-200 to-blue-100 backdrop-blur-md border border-blue-200/50 px-4 py-3 rounded-2xl">
              <div className="flex gap-2">
                <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="relative z-10 bg-gradient-to-t from-white via-white to-white/80 backdrop-blur-md border-t border-white/20 px-4 py-4 sm:px-6 sm:py-6">
        <div className="max-w-2xl mx-auto flex gap-3">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Write something beautiful..."
            disabled={isLoading}
            className="flex-1 bg-white/60 backdrop-blur-md border-blue-200/50 rounded-full px-6 py-3 text-blue-900 placeholder-blue-400 focus:bg-white focus:border-amber-300 focus:outline-none transition-all"
          />
          <Button
            onClick={sendMessage}
            disabled={isLoading || !input.trim() || chatMutation.isPending}
            className="bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-white rounded-full p-3 shadow-lg shadow-amber-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isLoading || chatMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
