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


-- 4. "chatbot_documents" tablosu
-- Botların öğrenmesi için yüklenen dökümanların parçalarını ve embedding'lerini saklar.
-- Bu tablo pgvector extension kullanır, Supabase'de aktif olmalıdır.
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE chatbot_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chatbot_id uuid REFERENCES public.sohbet_botlari(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  embedding vector(1536), -- OpenAI text-embedding-3-small uses 1536 dimensions
  file_path TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Index for faster vector similarity search
CREATE INDEX ON chatbot_documents USING ivfflat (embedding vector_cosine_ops);

-- Güvenlik Kuralları (RLS) - chatbot_documents
ALTER TABLE chatbot_documents ENABLE ROW LEVEL SECURITY;

-- Kullanıcılar sadece kendi botlarının dökümanlarını görebilir
CREATE POLICY "Kullanıcılar kendi botlarının dökümanlarını görebilir"
ON chatbot_documents FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM sohbet_botlari
    WHERE sohbet_botlari.id = chatbot_documents.chatbot_id AND sohbet_botlari.user_id = auth.uid()
  )
);

-- Kullanıcılar sadece kendi botlarına döküman ekleyebilir
CREATE POLICY "Kullanıcılar kendi botlarına döküman ekleyebilir"
ON chatbot_documents FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM sohbet_botlari
    WHERE sohbet_botlari.id = chatbot_documents.chatbot_id AND sohbet_botlari.user_id = auth.uid()
  )
);

-- Kullanıcılar sadece kendi botlarının dökümanlarını silebilir
CREATE POLICY "Kullanıcılar kendi botlarının dökümanlarını silebilir"
ON chatbot_documents FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM sohbet_botlari
    WHERE sohbet_botlari.id = chatbot_documents.chatbot_id AND sohbet_botlari.user_id = auth.uid()
  )
);

-- Supabase RPC fonksiyonu: Vector similarity search
-- Bu fonksiyon, kullanıcının sorusuna en yakın döküman parçalarını bulmak için kullanılır.
CREATE OR REPLACE FUNCTION match_documents (
  query_embedding vector(1536),
  match_count int DEFAULT 5,
  p_chatbot_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  chatbot_id uuid,
  content text,
  file_path text,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    chatbot_documents.id,
    chatbot_documents.chatbot_id,
    chatbot_documents.content,
    chatbot_documents.file_path,
    1 - (chatbot_documents.embedding <=> query_embedding) as similarity
  FROM chatbot_documents
  WHERE chatbot_documents.chatbot_id = p_chatbot_id
  ORDER BY chatbot_documents.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
