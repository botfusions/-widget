# Proje Yapılacaklar Listesi (TODO)

Bu dosya, sohbet botu satış platformu projesinin geliştirme adımlarını takip etmek için oluşturulmuştur.

## Aşama 1: Proje Kurulumu ve Temel Yapı

- [x] **Veritabanı Tablolarını Oluştur:** Supabase için `sohbet_botlari`, `sohbetler` ve `mesajlar` tablolarının SQL kodunu hazırla ve kullanıcıya sun. (Tamamlandı)
- [x] **Arayüz Kütüphanesini Kur:** `shadcn/ui` kütüphanesini projeye ekle ve temel yapılandırmasını yap. (Tamamlandı)
- [ ] **README Dosyasını Güncelle:** Projenin yeni amacını (SaaS Platformu) açıklayan bir `README.md` dosyası oluştur.
- [x] **TODO Dosyasını Oluştur:** Bu yapılacaklar listesi dosyasını oluştur. (Tamamlandı)

## Aşama 2: Kontrol Paneli (Dashboard)

- [x] **Kontrol Panelini Güncelle:** `/dashboard` sayfasını, kullanıcının mevcut botlarını listeleyecek ve yeni bot oluşturma butonu içerecek şekilde yeniden tasarla. (Tamamlandı)
- [x] **Veritabanı Bağlantısı:** Listelenecek bot verilerini Supabase'den çek. (Tamamlandı)

## Aşama 3: Bot Oluşturma ve Düzenleme Arayüzü

- [x] **Yeni Sayfa Oluştur:** Bot oluşturma ve düzenleme için dinamik bir sayfa (`/dashboard/chatbot/[id]`) oluştur. (Tamamlandı)
- [x] **Bot Ayarları Formu:** Botun adını, karşılama mesajını, renk temasını vb. ayarları değiştirebileceği bir form oluştur. (Tamamlandı)
- [x] **Canlı Önizleme Bileşeni:** Ayarlar değiştikçe botun nasıl görüneceğini gösteren bir canlı önizleme alanı geliştir. (Tamamlandı)
- [x] **Veritabanı İşlemleri:** Formdaki değişiklikleri Supabase'deki `sohbet_botlari` tablosuna kaydet. (Tamamlandı)

## Aşama 4: Gömülebilir Sohbet Widget'ı

- [x] **Genel Widget Sayfası Oluştur:** Müşteri sitelerine gömülecek olan sohbet arayüzü için genel bir sayfa (`/embed/[chatbot_id]`) oluştur. (Tamamlandı)
- [x] **Entegrasyon Kodu Sağla:** Müşterilerin botu kendi sitelerine ekleyebilmeleri için bir `<script>` kodu oluştur ve bunu düzenleme sayfasında göster. (Tamamlandı)

## Aşama 5: Sohbet Kalıcılığı

- [x] **Oturum Yönetimi:** Her sohbet oturumu için benzersiz bir ID oluştur ve tarayıcıda sakla. (Tamamlandı)
- [x] **Mesajları Kaydetme:** Kullanıcı ve bot mesajlarını veritabanındaki `mesajlar` tablosuna kaydet. (Tamamlandı)
- [x] **Geçmişi Yükleme:** Widget yeniden yüklendiğinde, önceki sohbet geçmişini veritabanından çek ve göster. (Tamamlandı)

## Aşama 6: LLM Entegrasyonu ve Doküman İşleme

- [x] **Doküman Yükleme Arayüzü:** Bot düzenleme sayfasına (`/dashboard/chatbot/[id]`) müşterilerin bilgi dokümanlarını (PDF, TXT, MD) yükleyebileceği bir dosya yükleme bileşeni ekle. (Tamamlandı)
- [x] **Supabase Storage Kurulumu:** Yüklenen dosyaları Supabase Storage üzerinde her bota özel olarak saklamak için altyapıyı oluştur. (Tamamlandı)
- [x] **Doküman İşleme API'ı:** Dosya yüklendiğinde tetiklenecek bir API rotası oluştur. (Tamamlandı)

## Aşama 7: Akıllı Cevaplama API'ı

- [x] **Soru-Cevap API Rotası:** Sohbet widget'ından gelen soruları işleyecek bir API rotası oluştur. (Tamamlandı)

## Aşama 8: Arayüz Entegrasyonu ve Diğer İyileştirmeler

- [x] **Sohbet Arayüzü Güncellemesi:** Gömülü sohbet widget'ını, soruları Aşama 7'de oluşturulan yeni API'a gönderecek şekilde güncelle. (Tamamlandı)
- [x] **Yüklenmiş Dosyaları Listeleme:** Bot düzenleme sayfasında, o bota ait daha önce yüklenmiş dokümanların bir listesini göster ve silme işlevselliği ekle. (Tamamlandı)

## Aşama 9: Uluslararasılaştırma (i18n)

- [ ] **Dil Desteği Altyapısı:** Kontrol paneli ve web sitesi için çoklu dil (TR/EN) desteği altyapısını kur (örn: `next-intl`).
- [ ] **Arayüz Çevirileri:** Kontrol paneli ve diğer statik sayfaların metinlerini İngilizce ve Türkçe olarak ayarla.
- [ ] **Dinamik Dil Desteği (Bot):** Sohbet botunun, sorulan soruya göre cevap dilini otomatik olarak ayarlaması için `prompt` güncellemesi yap.

## Aşama 10: Gelişmiş Bot Kuralları ve Güvenlik

- [ ] **Katı Bilgi Sınırlaması:** Botun sadece verilen dokümanlar dahilinde cevap vermesi, alakasız sorulara "Bilgim yok" demesi için `prompt`'u daha katı hale getir.
- [ ] **İletişim Bilgisi Alanı:** Bot ayarlarına "Şirket İletişim Bilgisi" (opsiyonel e-posta/telefon) için yeni bir alan ekle.
- [ ] **"Yetkiliye Yönlendirme" Mantığı:** Botun, dokümanlarda cevabı bulamadığı ama konu şirketle ilgiliyse, ayarlardan aldığı iletişim bilgisini paylaşarak kullanıcıyı yetkiliye yönlendirmesi için `prompt`'u güncelle.

## Aşama 11: Versiyon Kontrolü

- [ ] **Git Reposu Kurulumu:** Lokal bir git reposu başlat ve projeyi GitHub'a göndermek için kullanıcıyı yönlendir.
