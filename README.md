# Proje: Sohbet Botu Satış Platformu (SaaS)

Bu proje, kullanıcıların kendi web siteleri için özelleştirilebilir sohbet botları oluşturup yönetmelerini sağlayan bir SaaS (Software as a Service) platformudur. `n8nchatui.com` gibi platformlardan ilham alınarak geliştirilmektedir.

## Temel Özellikler

- **Kullanıcı Yönetimi:** Kullanıcıların platforma kaydolması ve giriş yapması.
- **Bot Oluşturma:** Kullanıcıların görsel bir arayüz üzerinden yeni sohbet botları oluşturması.
- **Özelleştirme:** Oluşturulan botların renk teması, karşılama mesajı gibi görsel ayarlarının yapılması.
- **Canlı Önizleme:** Yapılan değişikliklerin anlık olarak bir önizleme penceresinde görüntülenmesi.
- **Entegrasyon:** Oluşturulan her bot için, müşterilerin kendi web sitelerine kolayca ekleyebileceği bir `<script>` kodu sağlanması.

## Teknoloji Stack'i

- **Framework:** [Next.js](https://nextjs.org)
- **Veritabanı:** [Supabase](https://supabase.io)
- **Arayüz:** [React](https://reactjs.org), [Tailwind CSS](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com)
- **Dil:** [TypeScript](https://www.typescriptlang.org)

## Geliştirme Ortamını Başlatma

Projeyi yerel makinenizde çalıştırmak için:

1.  Gerekli paketleri yükleyin:
    ```bash
    npm install
    ```

2.  `.env.local` adında bir dosya oluşturun ve Supabase bilgilerinizi aşağıdaki gibi ekleyin:
    ```
    NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_URL
    NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
    ```

3.  Geliştirme sunucusunu başlatın:
    ```bash
    npm run dev
    ```

Tarayıcınızda [http://localhost:3000](http://localhost:3000) adresini açarak uygulamayı görebilirsiniz.

## Proje Takibi

Projenin geliştirme adımları ve ilerlemesi `TODO.md` dosyasından takip edilebilir.