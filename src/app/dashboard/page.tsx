import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import LogoutButton from './LogoutButton';

export default async function DashboardPage() {
  const supabase = createClient();

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return redirect('/login');
  }

  const { data: chatbots, error } = await supabase
    .from('sohbet_botlari')
    .select('*')
    .eq('user_id', user.id);

  return (
    <div className="flex flex-col min-h-screen">
      <header className="flex items-center justify-between p-4 border-b">
        <h1 className="text-xl font-bold">Kontrol Paneli</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm">{user.email}</span>
          <LogoutButton />
        </div>
      </header>

      <main className="flex-1 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold">Sohbet Botlarınız</h2>
          <Button asChild>
            <Link href="/dashboard/chatbot/new">+ Yeni Bot Oluştur</Link>
          </Button>
        </div>

        {
          chatbots && chatbots.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {chatbots.map((bot) => (
                <Card key={bot.id}>
                  <CardHeader>
                    <CardTitle>{bot.name || 'İsimsiz Bot'}</CardTitle>
                    <CardDescription>Oluşturulma Tarihi: {new Date(bot.created_at).toLocaleDateString()}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p>Bu alana bot ile ilgili istatistikler veya kısa bilgiler eklenebilir.</p>
                  </CardContent>
                  <CardFooter className="flex justify-end">
                    <Button asChild variant="secondary">
                      <Link href={`/dashboard/chatbot/${bot.id}`}>Düzenle</Link>
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-lg">
              <p className="text-lg text-muted-foreground">Henüz bir sohbet botu oluşturmadınız.</p>
              <Button asChild className="mt-4">
                <Link href="/dashboard/chatbot/new">İlk Botunu Oluştur</Link>
              </Button>
            </div>
          )
        }
      </main>
    </div>
  );
}
