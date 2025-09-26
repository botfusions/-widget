'use client';

import { MessageCircle } from 'lucide-react';

type PreviewProps = {
  name: string;
  welcome_message: string;
  primary_color: string;
};

export default function ChatbotPreview({ name, welcome_message, primary_color }: PreviewProps) {
  return (
    <div className="sticky top-24">
      <h3 className="text-lg font-semibold mb-4">Canlı Önizleme</h3>
      <div className="w-full h-[60vh] bg-gray-100 rounded-lg flex items-end justify-end p-4 relative overflow-hidden">
        {/* Chat Window */}
        <div className="absolute inset-0 flex flex-col bg-white w-full h-full rounded-lg shadow-lg">
          {/* Header */}
          <div
            className="flex items-center p-3 text-white rounded-t-lg"
            style={{ backgroundColor: primary_color || '#000000' }}
          >
            <MessageCircle className="mr-2" />
            <h4 className="font-bold">{name || 'Sohbet Botu'}</h4>
          </div>
          {/* Body */}
          <div className="flex-1 p-4">
            <div className="bg-gray-200 p-3 rounded-lg max-w-[80%]">
              <p className="text-sm">{welcome_message || 'Merhaba, nasıl yardımcı olabilirim?'}</p>
            </div>
          </div>
           {/* Footer Input */}
           <div className="p-2 border-t">
             <input 
                type="text" 
                placeholder="Mesajınızı yazın..."
                className="w-full border px-3 py-2 rounded text-sm"
                disabled
             />
           </div>
        </div>
      </div>
    </div>
  );
}
