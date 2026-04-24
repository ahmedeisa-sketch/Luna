import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, Loader2, Mic, Volume2, Square, Settings } from 'lucide-react';
import { trpc } from '@/lib/trpc';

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
      content: 'أهلاً وسهلاً! أنا لونا، مساعدتك الشخصية. أنا هنا عشان أساعدك في كل حاجة. إيه اللي أقدر أعمله ليك النهاردة؟',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [userName, setUserName] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load user name from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('lunaUserName');
    if (saved) setUserName(saved);
  }, []);

  const chatMutation = trpc.chat.sendMessage.useMutation();
  const transcribeMutation = trpc.voice.transcribe.useMutation();

  // Voice recording handler
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        try {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
          
          // Upload audio to storage
          const formData = new FormData();
          formData.append('file', audioBlob, 'recording.wav');
          
          // Upload to S3 via storage endpoint
          const uploadResponse = await fetch('/api/storage/upload', {
            method: 'POST',
            body: formData,
          }).catch(() => null);
          
          if (uploadResponse?.ok) {
            const uploadData = await uploadResponse.json();
            const audioUrl = uploadData.url;
            
            // Transcribe the audio
            try {
              const transcription = await transcribeMutation.mutateAsync({
                audioUrl,
                language: 'ar',
              });
              
              if (transcription.text) {
                setInput(transcription.text);
              }
            } catch (transcribeError) {
              console.error('Transcription failed:', transcribeError);
            }
          } else {
            console.log('Audio recording completed.');
          }
        } catch (error) {
          console.error('Error processing recording:', error);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error accessing microphone:', error);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Text-to-speech handler with Egyptian Arabic voice
  const playVoiceResponse = async (messageId: string, text: string) => {
    // Cancel any previous speech
    window.speechSynthesis.cancel();
    
    setPlayingMessageId(messageId);
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      
      // Use Egyptian Arabic voice (ar-EG) with female voice preference
      utterance.lang = 'ar-EG';
      utterance.rate = 0.95;
      utterance.pitch = 1.2; // Higher pitch for female voice
      utterance.volume = 1;
      
      // Try to select a female voice
      const voices = window.speechSynthesis.getVoices();
      const egyptianFemaleVoice = voices.find(
        (v) => v.lang.startsWith('ar') && v.name.toLowerCase().includes('female')
      ) || voices.find((v) => v.lang.startsWith('ar')) || voices[0];
      
      if (egyptianFemaleVoice) {
        utterance.voice = egyptianFemaleVoice;
      }
      
      utterance.onend = () => setPlayingMessageId(null);
      utterance.onerror = (event) => {
        console.error('Speech synthesis error:', event.error);
        setPlayingMessageId(null);
      };
      
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      console.error('Error playing voice:', error);
      setPlayingMessageId(null);
    }
  };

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
          content: typeof response.response === 'string' ? response.response : 'كيف أساعدك؟',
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

  const saveName = () => {
    if (userName.trim()) {
      localStorage.setItem('lunaUserName', userName);
      setShowSettings(false);
    }
  };

  return (
    <div className="fixed inset-0 flex flex-col bg-gradient-to-br from-blue-50 via-white to-blue-50 overflow-hidden">
      {/* Header with Luna's Avatar */}
      <div className="relative z-10 bg-gradient-to-r from-blue-300 to-blue-200 backdrop-blur-md border-b border-white/20 px-4 py-4 sm:px-6 sm:py-6">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-amber-400 to-amber-300 flex items-center justify-center shadow-lg overflow-hidden">
              <img 
                src="/manus-storage/1000200507_cc41a178.png"
                alt="Luna"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-blue-900">لونا</h1>
              <p className="text-xs sm:text-sm text-amber-600 font-semibold uppercase tracking-wider">
                مساعدتك الشخصية
              </p>
              {userName && (
                <p className="text-xs text-blue-800 mt-1">
                  مرحباً {userName} 👋
                </p>
              )}
            </div>
          </div>
          <Button
            onClick={() => setShowSettings(!showSettings)}
            variant="ghost"
            size="icon"
            className="text-blue-900 hover:bg-blue-200"
          >
            <Settings className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="bg-blue-100/80 backdrop-blur-md border-b border-blue-200 px-4 py-4 sm:px-6">
          <div className="max-w-4xl mx-auto">
            <h3 className="text-sm font-semibold text-blue-900 mb-3">الإعدادات</h3>
            <div className="flex gap-2">
              <Input
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="اسمك..."
                className="flex-1 bg-white/60 backdrop-blur-md border-blue-200/50 rounded-lg px-3 py-2 text-blue-900 placeholder-blue-400"
              />
              <Button
                onClick={saveName}
                className="bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-white rounded-lg"
              >
                حفظ
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 space-y-4 max-w-4xl mx-auto w-full bg-gradient-to-b from-white/50 to-blue-50/10">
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
              {message.role === 'assistant' && (
                <button
                  onClick={() => playVoiceResponse(message.id, message.content)}
                  disabled={playingMessageId !== null && playingMessageId !== message.id}
                  className="mt-2 flex items-center gap-1 text-xs opacity-70 hover:opacity-100 disabled:opacity-40 transition-opacity"
                  title="اسمعي رد لونا"
                >
                  <Volume2 className="w-4 h-4" />
                  {playingMessageId === message.id ? 'تشغيل...' : 'اسمع'}
                </button>
              )}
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
        <div className="max-w-4xl mx-auto flex gap-3">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="قول لي حاجة..."
            disabled={isLoading}
            className="flex-1 bg-white/60 backdrop-blur-md border-blue-200/50 rounded-full px-6 py-3 text-blue-900 placeholder-blue-400 focus:bg-white focus:border-amber-300 focus:outline-none transition-all"
          />
          {isRecording ? (
            <Button
              onClick={stopRecording}
              className="bg-red-500 hover:bg-red-600 text-white rounded-full p-3 transition-all"
              title="توقف التسجيل"
            >
              <Square className="w-5 h-5" />
            </Button>
          ) : (
            <Button
              onClick={startRecording}
              className="bg-blue-500 hover:bg-blue-600 text-white rounded-full p-3 transition-all"
              title="ابدأ التسجيل"
            >
              <Mic className="w-5 h-5" />
            </Button>
          )}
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
