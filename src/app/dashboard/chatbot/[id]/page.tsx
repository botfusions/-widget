import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import ChatbotEditForm from './edit-form';

export default async function ChatbotEditorPage({ params }: { params: { id: string } }) {
  const supabase = createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return redirect('/login');
  }

  let chatbot = null;
  const isNew = params.id === 'new';

  if (!isNew) {
    const { data, error } = await supabase
      .from('sohbet_botlari')
      .select('*')
      .eq('id', params.id)
      .eq('user_id', user.id)
      .single();

    if (error || !data) {
      // Bot bulunamadı veya kullanıcıya ait değilse dashboard'a yönlendir.
      return redirect('/dashboard');
    }
    chatbot = data;
  }

  return (
    <div className="flex flex-col h-screen">
      <header className="flex items-center justify-between p-4 border-b">
        <div>
          <Button asChild variant="outline">
            <Link href="/dashboard">← Geri</Link>
          </Button>
          <h1 className="text-xl font-bold ml-4 inline-block">
            {isNew ? 'Yeni Sohbet Botu Oluştur' : `Düzenle: ${chatbot?.name}`}
          </h1>
        </div>
      </header>
      <main className="flex-1 p-6">
        <ChatbotEditForm chatbot={chatbot} />
      </main>
    </div>
  );
}
