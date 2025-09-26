/* 
  Sohbet Botu Satış Platformu İçin Veritabanı Şeması
*/

-- 1. "sohbet_botlari" tablosu
-- Müşterilerinizin oluşturduğu her bir botun ayarlarını saklar.
CREATE TABLE sohbet_botlari (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) NOT NULL,
  name TEXT,
  customization_options JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Güvenlik Kuralları (RLS) - sohbet_botlari
ALTER TABLE sohbet_botlari ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Kullanıcılar kendi botlarını yönetebilir" 
ON sohbet_botlari FOR ALL 
USING (auth.uid() = user_id);


-- 2. "sohbetler" tablosu
-- Müşterilerinizin web sitelerindeki son kullanıcılar tarafından başlatılan sohbet oturumlarını saklar.
CREATE TABLE sohbetler (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chatbot_id uuid REFERENCES public.sohbet_botlari(id) ON DELETE CASCADE NOT NULL,
  end_user_identifier TEXT, -- Ziyaretçiyi tanımak için (ör: session_id)
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Güvenlik Kuralları (RLS) - sohbetler
-- Not: Bu tabloya dışarıdan (müşteri sitelerinden) veri ekleneceği için 
-- anonim (anon) kullanıcıların yeni sohbet eklemesine izin veriyoruz.
ALTER TABLE sohbetler ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Herkes yeni sohbet oluşturabilir" 
ON sohbetler FOR INSERT WITH CHECK (true);

CREATE POLICY "Kullanıcılar kendi botlarının sohbetlerini görebilir" 
ON sohbetler FOR SELECT 
USING (
  EXISTS (
    SELECT 1
    FROM sohbet_botlari
    WHERE sohbet_botlari.id = sohbetler.chatbot_id AND sohbet_botlari.user_id = auth.uid()
  )
);


-- 3. "mesajlar" tablosu
-- Sohbetlerdeki tüm mesajları saklar.
CREATE TABLE mesajlar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid REFERENCES public.sohbetler(id) ON DELETE CASCADE NOT NULL,
  content TEXT,
  sender TEXT, -- 'user' veya 'bot'
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Güvenlik Kuralları (RLS) - mesajlar
-- Not: Bu tabloya da dışarıdan veri ekleneceği için 
-- anonim (anon) kullanıcıların yeni mesaj eklemesine izin veriyoruz.
ALTER TABLE mesajlar ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Herkes yeni mesaj oluşturabilir" 
ON mesajlar FOR INSERT WITH CHECK (true);

CREATE POLICY "Kullanıcılar kendi botlarının mesajlarını görebilir" 
ON mesajlar FOR SELECT 
USING (
  EXISTS (
    SELECT 1
    FROM sohbetler
    JOIN sohbet_botlari ON sohbetler.chatbot_id = sohbet_botlari.id
    WHERE sohbetler.id = mesajlar.conversation_id AND sohbet_botlari.user_id = auth.uid()
  )
);
