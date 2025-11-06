'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import ChatbotPreview from './preview';

// Formun veri şemasını ve doğrulama kurallarını tanımlıyoruz.
const formSchema = z.object({
  name: z.string().min(2, {
    message: 'Bot adı en az 2 karakter olmalıdır.',
  }),
  welcome_message: z.string().optional(),
  primary_color: z.string().optional(),
  knowledge_text: z.string().optional(),
});

// Bileşenin alacağı propların tipini tanımlıyoruz.
type ChatbotEditFormProps = {
  chatbot: {
    id: string;
    name: string;
    customization_options: any;
    knowledge_text: string | null;
  } | null;
};

export default function ChatbotEditForm({ chatbot }: ChatbotEditFormProps) {
  const router = useRouter();
  const supabase = createClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  const [deletingFile, setDeletingFile] = useState<string | null>(null);

  const isNew = chatbot === null;

  // Formu başlatıyoruz.
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: chatbot?.name || '',
      welcome_message: chatbot?.customization_options?.welcome_message || '',
      primary_color: chatbot?.customization_options?.primary_color || '#000000',
      knowledge_text: chatbot?.knowledge_text || '',
    },
  });

  const watchedValues = form.watch();

  const fetchUploadedFiles = async () => {
    if (!chatbot) return;
    const { data, error } = await supabase.storage
      .from('documents')
      .list(chatbot.id, {
        limit: 100,
      });
    if (data && !error) {
      setUploadedFiles(data);
    } else {
      console.error('Error fetching files:', error);
    }
  };

  useEffect(() => {
    if (!isNew) {
      fetchUploadedFiles();
    }
  }, [isNew, chatbot]);

  // Form gönderildiğinde çalışacak fonksiyon.
  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setError('');

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError('Giriş yapmış bir kullanıcı bulunamadı.');
      setIsSubmitting(false);
      return;
    }

    const chatbotData = {
      user_id: user.id,
      name: values.name,
      customization_options: {
        welcome_message: values.welcome_message,
        primary_color: values.primary_color,
      },
      knowledge_text: values.knowledge_text,
    };

    if (isNew) {
      // Yeni bot oluşturma
      const { error } = await supabase.from('sohbet_botlari').insert([chatbotData]);
      if (error) {
        setError(`Hata: ${error.message}`);
      } else {
        router.push('/dashboard');
        router.refresh();
      }
    } else {
      // Mevcut botu güncelleme
      const { error } = await supabase
        .from('sohbet_botlari')
        .update(chatbotData)
        .eq('id', chatbot.id);
      if (error) {
        setError(`Hata: ${error.message}`);
      } else {
        router.push('/dashboard');
        router.refresh();
      }
    }

    setIsSubmitting(false);
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    if (event.target.files && event.target.files.length > 0) {
      const file = event.target.files[0];

      // Security: Validate file size (max 10MB)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        setUploadError('Dosya boyutu 10MB\'dan küçük olmalıdır.');
        event.target.value = '';
        return;
      }

      // Security: Validate file type
      const allowedTypes = ['application/pdf', 'text/plain', 'text/markdown'];
      const allowedExtensions = ['.pdf', '.txt', '.md'];
      const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));

      if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(fileExtension)) {
        setUploadError('Sadece PDF, TXT ve MD dosyaları yüklenebilir.');
        event.target.value = '';
        return;
      }

      // Security: Validate filename (no path traversal attempts)
      if (file.name.includes('..') || file.name.includes('/') || file.name.includes('\\')) {
        setUploadError('Geçersiz dosya adı.');
        event.target.value = '';
        return;
      }

      setSelectedFile(file);
    }
  };

  const handleFileUpload = async () => {
    if (!selectedFile || !chatbot) return;
    setIsUploading(true);
    setUploadError('');
    const file_path = `${chatbot.id}/${Date.now()}_${selectedFile.name}`;
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('documents')
      .upload(file_path, selectedFile, { cacheControl: '3600', upsert: false });

    if (uploadError || !uploadData) {
      setUploadError(`Dosya yüklenemedi: ${uploadError?.message || 'Bilinmeyen bir hata oluştu.'}`);
      setIsUploading(false);
      return;
    }

    try {
      const response = await fetch('/api/process-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath: uploadData.path, chatbotId: chatbot.id }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Doküman işlenirken bilinmeyen bir hata oluştu.' }));
        throw new Error(errorData.message);
      }
      alert('Dosya başarıyla yüklendi ve işlenmek üzere sıraya alındı.');
    } catch (error: any) {
      setUploadError(`İşleme hatası: ${error.message}`);
    } finally {
      setIsUploading(false);
      setSelectedFile(null);
      const fileInput = document.getElementById('file-upload') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
      fetchUploadedFiles();
    }
  };

  const handleFileDelete = async (fileName: string) => {
    if (!chatbot || !confirm(`'${fileName}' dosyasını kalıcı olarak silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`)) {
      return;
    }

    setDeletingFile(fileName);
    setUploadError(''); // Clear previous errors

    try {
      const response = await fetch('/api/delete-document', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileName: fileName,
          chatbotId: chatbot.id,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Dosya silinirken bir hata oluştu.' }));
        throw new Error(errorData.message);
      }

      // Refresh the file list on successful deletion
      fetchUploadedFiles();

    } catch (error: any) {
      setUploadError(`Silme hatası: ${error.message}`);
    } finally {
      setDeletingFile(null);
    }
  };

  const embedCode = `<script>/* ... embed code ... */</script>`;

  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(embedCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="grid md:grid-cols-2 gap-12">
      <div>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {/* Form Fields */}
            <FormField control={form.control} name="name" render={({ field }) => (<FormItem><FormLabel>Bot Adı</FormLabel><FormControl><Input placeholder="Örn: Destek Botu" {...field} /></FormControl><FormDescription>Bu, kontrol panelinde görünecek olan botunuzun adıdır.</FormDescription><FormMessage /></FormItem>)} />
            <FormField control={form.control} name="welcome_message" render={({ field }) => (<FormItem><FormLabel>Karşılama Mesajı</FormLabel><FormControl><Input placeholder="Merhaba, nasıl yardımcı olabilirim?" {...field} /></FormControl><FormDescription>Sohbet penceresi açıldığında kullanıcıya gösterilecek ilk mesaj.</FormDescription><FormMessage /></FormItem>)} />
            <FormField control={form.control} name="primary_color" render={({ field }) => (<FormItem><FormLabel>Ana Renk</FormLabel><FormControl><Input type="color" {...field} /></FormControl><FormDescription>Botun ana rengini belirler (başlık, butonlar vb.).</FormDescription><FormMessage /></FormItem>)} />
            <FormField control={form.control} name="knowledge_text" render={({ field }) => (<FormItem><FormLabel>Bilgi Metni</FormLabel><FormControl><Textarea placeholder="Bota öğretmek istediğiniz bilgileri buraya girin." className="resize-none" {...field} rows={10} /></FormControl><FormDescription>Bu metin, botun müşterilerinize cevap verirken kullanacağı bilgi kaynağıdır.</FormDescription><FormMessage /></FormItem>)} />
            {error && <p className="text-sm font-medium text-destructive">{error}</p>}
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Kaydediliyor...' : (isNew ? 'Oluştur' : 'Kaydet')}</Button>
          </form>
        </Form>

        {!isNew && (
          <>
            <div className="mt-12 space-y-4">
              <div>
                <h3 className="text-lg font-semibold">Bilgi Kaynakları</h3>
                <p className="text-sm text-muted-foreground">Botun cevap üretirken kullanacağı bilgi kaynaklarını (dökümanları) buradan yükleyebilirsiniz.</p>
              </div>
              <div className="flex items-center gap-2">
                <Input id="file-upload" type="file" accept=".pdf,.txt,.md" onChange={handleFileChange} className="flex-grow" />
                <Button onClick={handleFileUpload} disabled={!selectedFile || isUploading}>{isUploading ? 'Yükleniyor...' : 'Yükle'}</Button>
              </div>
              {uploadError && <p className="text-sm font-medium text-destructive">{uploadError}</p>}
              <div className="mt-6">
                <h4 className="font-semibold">Yüklenmiş Dosyalar</h4>
                {uploadedFiles.length === 0 ? (
                  <p className="text-sm text-muted-foreground mt-2">Henüz bir doküman yüklenmemiş.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {uploadedFiles.map((file) => (
                      <li key={file.id} className="flex items-center justify-between text-sm p-2 bg-gray-100 rounded-md">
                        <span>{file.name}</span>
                        <Button variant="destructive" size="sm" onClick={() => handleFileDelete(file.name)} disabled={deletingFile === file.name}>
                          {deletingFile === file.name ? 'Siliniyor...' : 'Sil'}
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <div className="mt-12">
              <h3 className="text-lg font-semibold">Entegrasyon Kodu</h3>
              <p className="text-sm text-muted-foreground mb-2">Bu kodu kopyalayıp web sitenizin `<body>` etiketinin sonuna yapıştırın.</p>
              <div className="relative bg-gray-900 text-white p-4 rounded-md">
                <pre className="overflow-x-auto"><code>{embedCode}</code></pre>
                <Button onClick={handleCopy} size="sm" variant="secondary" className="absolute top-2 right-2">{copied ? 'Kopyalandı!' : 'Kopyala'}</Button>
              </div>
            </div>
          </>
        )}
      </div>
      <div>
        <ChatbotPreview name={watchedValues.name || ''} welcome_message={watchedValues.welcome_message || ''} primary_color={watchedValues.primary_color || '#000000'} />
      </div>
    </div>
  );
}