'use client';

import { createClient } from '@/lib/supabase/client';
import { useEffect, useState, useRef } from 'react';
import { Send } from 'lucide-react';

// Use role to match OpenAI's format
type Message = {
  role: 'user' | 'assistant';
  content: string;
};

export default function EmbedPage({ params }: { params: { chatbot_id: string } }) {
  const supabase = createClient();
  const [chatbotName, setChatbotName] = useState('Sohbet Botu');
  const [primaryColor, setPrimaryColor] = useState('#000000');
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(true); // For initial page load
  const [isBotReplying, setIsBotReplying] = useState(false); // For bot reply loading
  const [conversationId, setConversationId] = useState<string | null>(null);
  
  const messagesEndRef = useRef<null | HTMLDivElement>(null);

  useEffect(() => {
    const manageConversation = async () => {
      let convId = localStorage.getItem(`conversation_id_${params.chatbot_id}`);
      let initialMessages: Message[] = [];

      if (convId) {
        setConversationId(convId);
        const { data: pastMessages } = await supabase
          .from('mesajlar')
          .select('content, sender') // sender is 'user' or 'bot' in DB
          .eq('conversation_id', convId)
          .order('created_at', { ascending: true });

        if (pastMessages) {
          // Map 'sender' to 'role'
          initialMessages = pastMessages.map(m => ({ content: m.content, role: m.sender === 'user' ? 'user' : 'assistant' }));
        }
      } else {
        const { data, error } = await supabase
          .from('sohbetler')
          .insert({ chatbot_id: params.chatbot_id })
          .select('id')
          .single();

        if (data) {
          convId = data.id;
          localStorage.setItem(`conversation_id_${params.chatbot_id}`, convId);
          setConversationId(convId);
        }
      }

      const { data: botSettings } = await supabase
        .from('sohbet_botlari')
        .select('name, customization_options')
        .eq('id', params.chatbot_id)
        .single();

      if (botSettings) {
        setChatbotName(botSettings.name || 'Sohbet Botu');
        setPrimaryColor(botSettings.customization_options?.primary_color || '#000000');
        const welcomeMessage = botSettings.customization_options?.welcome_message || 'Merhaba, nasıl yardımcı olabilirim?';
        
        if (initialMessages.length === 0) {
          setMessages([{ content: welcomeMessage, role: 'assistant' }]);
        } else {
          setMessages(initialMessages);
        }
      }
      setIsLoading(false);
    };

    manageConversation();
  }, [params.chatbot_id, supabase]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isBotReplying]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || !conversationId || isBotReplying) return;

    const userMessage: Message = { content: userInput, role: 'user' };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setUserInput('');
    setIsBotReplying(true);

    // Save user message to DB
    await supabase.from('mesajlar').insert([
      { conversation_id: conversationId, content: userInput, sender: 'user' },
    ]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages,
          chatbotId: params.chatbot_id,
        }),
      });

      if (!response.ok) {
        throw new Error('API request failed');
      }

      const botResponse: Message = await response.json();
      
      setMessages(prev => [...prev, botResponse]);

      await supabase.from('mesajlar').insert([
        { conversation_id: conversationId, content: botResponse.content, sender: 'bot' },
      ]);

    } catch (error) {
      console.error("Error calling chat API:", error);
      const errorResponse: Message = { content: 'Üzgünüm, bir hata oluştu. Lütfen tekrar deneyin.', role: 'assistant' };
      setMessages(prev => [...prev, errorResponse]);
    } finally {
      setIsBotReplying(false);
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-screen">Yükleniyor...</div>;
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50 font-sans">
      <div 
        className="p-4 text-white flex items-center shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        <h1 className="font-bold text-lg">{chatbotName}</h1>
      </div>

      <div className="flex-1 p-4 space-y-4 overflow-y-auto">
        {messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div 
              className={`p-3 rounded-lg max-w-[80%] text-white ${msg.role === 'user' ? 'bg-blue-500' : 'bg-gray-700'}`}
            >
              <p className="text-sm">{msg.content}</p>
            </div>
          </div>
        ))}
        {isBotReplying && (
          <div className="flex justify-start">
            <div className="p-3 rounded-lg max-w-[80%] bg-gray-700 text-white">
              <p className="text-sm animate-pulse">Yazıyor...</p>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-2 border-t bg-white">
        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
          <input 
            type="text"
            placeholder="Mesajınızı yazın..."
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            disabled={isBotReplying}
            className="w-full border px-3 py-2 rounded-full text-sm focus:outline-none focus:ring-2 disabled:bg-ray-100"
            style={{ ringColor: primaryColor }}
          />
          <button 
            type="submit"
            disabled={isBotReplying}
            className="p-3 rounded-full text-white disabled:bg-gray-400"
            style={{ backgroundColor: primaryColor }}
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}