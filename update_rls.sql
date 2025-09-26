-- Bu script, `sohbet_botlari` tablosunun güvenlik politikalarını günceller.

-- Önceki geniş kapsamlı politikayı kaldırıyoruz.
DROP POLICY "Kullanıcılar kendi botlarını yönetebilir" ON sohbet_botlari;

-- --- YENİ POLİTİKALAR ---

-- 1. SELECT Politikası
-- Herkesin (anonim kullanıcılar dahil) botların genel ayarlarını okumasına izin ver.
-- Bu, gömülü widget'ın botun rengini ve adını bilmesi için gereklidir.
CREATE POLICY "Botların genel bilgileri herkes tarafından okunabilir"
ON public.sohbet_botlari FOR SELECT
USING (true);

-- 2. INSERT Politikası
-- Sadece giriş yapmış kullanıcıların yeni bot oluşturmasına izin ver.
CREATE POLICY "Giriş yapmış kullanıcılar yeni bot oluşturabilir"
ON public.sohbet_botlari FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- 3. UPDATE Politikası
-- Kullanıcıların sadece kendi botlarını güncellemesine izin ver.
CREATE POLICY "Kullanıcılar sadece kendi botlarını güncelleyebilir"
ON public.sohbet_botlari FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 4. DELETE Politikası
-- Kullanıcıların sadece kendi botlarını silmesine izin ver.
CREATE POLICY "Kullanıcılar sadece kendi botlarını silebilir"
ON public.sohbet_botlari FOR DELETE
USING (auth.uid() = user_id);
