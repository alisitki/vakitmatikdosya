# 2027 vakit yayını

**Başlatmak için** repo kökünde `python3 scripts/run_2027.py` çalıştırılır. Bu komut kullanıcı istediğinde çalışır. Mac üzerinde Python 3, Git, oturumu açık GitHub CLI ve Git commit kimliği kullanır. Çalışma kopyasını güncel `main` üzerinden geçici bir klasörde hazırlar.

**Prova için** `python3 scripts/run_2027.py --prova` kullanılır. Komut biçim testlerini, örnek Diyanet tablolarını, Git yazma erişimini, canlı siteyi ve indirilen dosyaları kontrol eder. Canlı kaynakla tam Türkiye provası için `python3 scripts/prayer_calendar.py 2026 turkiye` kullanılır.

`locations.tsv` Diyanet kimliği ve TXT yolunu içerir. Üçüncü sütunda yıl varsa konum yalnızca o yıla aittir. 2026 arşivinde 8.505 konum korunur. 24 Aralık 2026 tarihli Diyanet dizinine göre 2027 listesinde 208 ülke ve bölgeden 8.607 konum bulunur. İlk iki yayında Türkiye'de 869, KKTC dâhil Avrupa grubunda 4.494 konum kontrol edildi. Son grupta Letonya dâhil 157 ülke ve bölgeden 3.244 konum yer alır. Atlantik Okyanusu'ndaki 10.043 koordinat bu listeye dâhil değildir.

Avrupa grubunda 59 konum eklendi, 3 kimlik yenilendi ve 5 kayıt yalnızca 2026 için korundu. Son grupta 49 konum eklendi. Diyanet'in güncel dizininde yer almayan Şili'deki Punta Arenas yalnızca 2026 arşivinde tutulur. Yayımlanan 2027 dosyalarının sayısını `public/vakit-surumu.json` içindeki `available` alanı gösterir. Kaynakta eksik saatler varsa bu sayı dizin toplamından düşük olabilir.

Türkiye'nin 869 dosyası tamamlanınca yıl ve dosyalar tek Git commit’iyle yayımlanır. Varsayılan işlem Türkiye ve Avrupa ile sınırlıdır. Kalan ülkeler için ayrı olarak `python3 scripts/run_2027.py --bolge dunya` kullanılır. Her aşamada Vercel'deki yıl, TXT ve indirme API'si kontrol edilir. Eksik kayıtlar ilgili konum kimliği ve nedeniyle `.calendar-work/2027/*-errors.json` içinde tutulur. Yeniden çalıştırma doğrulanmış dosyaları kullanarak kaldığı yerden devam eder.

Yıllık tabloda konum kimliği, sütunlar, her tarih ve altı saat kontrol edilir. Aylık tabloyla saat farkı olsa bile Diyanet'in yıllık tablosundaki vakitler aynen kullanılır. Eksik dakika, tekrarlanan tarih veya başka konuma yönlendirme ilgili dosyayı durdurur. Başlığa kaynaktaki kıble açısı yazılır. Mevcut cihazların kullandığı CRLF, 12 ay sonu işareti ve K.SAT alanı korunur. Yenilenen dosyaların asılları `archive/2026` altında korunur. Web sayfası açıkça yayın yılını ister. Yıl göndermeyen istemciler için API, İstanbul saatine göre içinde bulunulan yılı sunar. `npm run build` ve `npm run dev` takvimleri paketler.
