# 2027 vakit yayını

**Başlatmak için** repo kökünde `python3 scripts/run_2027.py` çalıştırılır. Bu komut kullanıcı istediğinde çalışır. Mac üzerinde Python 3, Git, oturumu açık GitHub CLI ve Git commit kimliği kullanır. Çalışma kopyasını güncel `main` üzerinden geçici bir klasörde hazırlar.

**Prova için** `python3 scripts/run_2027.py --prova` kullanılır. Komut biçim testlerini, örnek Diyanet tablolarını, Git yazma erişimini, canlı siteyi ve indirilen dosyaları kontrol eder. Canlı kaynakla tam Türkiye provası için `python3 scripts/prayer_calendar.py 2026 turkiye` kullanılır.

`locations.tsv` Diyanet kimliği ve TXT yolunu içerir. Üçüncü sütunda yıl varsa konum yalnızca o yıla aittir. 2026 arşivinde 8.505 konum korunur. 24 Aralık 2026 tarihinde Diyanet dizininden doğrulanan Avrupa grubunda KKTC dâhil 4.494 konum vardır. 59 yeni konum eklendi, 3 konumun Diyanet kimliği yenilendi ve artık ayrı listelenmeyen 5 kayıt 2026 arşivinde bırakıldı. 2027 listesi 869 Türkiye, 4.494 Avrupa ve henüz güncellenmemiş 3.196 diğer konumdan oluşur.

Türkiye'nin 869 dosyası tamamlanınca yıl ve dosyalar tek Git commit’iyle yayımlanır. Varsayılan işlem Türkiye ve Avrupa ile sınırlıdır. Kalan ülkeler için ayrı olarak `python3 scripts/run_2027.py --bolge dunya` kullanılır. Her aşamada Vercel'deki yıl, TXT ve indirme API'si kontrol edilir. Eksik kayıtlar ilgili konum kimliği ve nedeniyle `.calendar-work/2027/*-errors.json` içinde tutulur. Yeniden çalıştırma doğrulanmış dosyaları kullanarak kaldığı yerden devam eder.

Yıllık tabloda konum kimliği, sütunlar, her tarih ve altı saat kontrol edilir. Eksik dakika, tekrarlanan tarih veya başka konuma yönlendirme ilgili dosyayı durdurur. Başlığa kaynaktaki kıble açısı yazılır. Mevcut cihazların kullandığı CRLF, 12 ay sonu işareti ve K.SAT alanı korunur. Yenilenen dosyaların asılları `archive/2026` altında korunur. Web sayfası açıkça yayın yılını ister. Yıl göndermeyen istemciler için API, İstanbul saatine göre içinde bulunulan yılı sunar. `npm run build` ve `npm run dev` takvimleri paketler.
