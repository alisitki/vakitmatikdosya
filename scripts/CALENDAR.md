# 2027 vakit yayını

Mac’teki görev 1 Ocak 2027 Türkiye saatiyle 00.17'de Diyanet'in yıllık tablosunu kontrol eder. Altı saatte bir yeniden dener ve eksikler tamamlandığında durur. Mac açık ve kullanıcı oturumu açık olmalıdır. Uykudan uyanınca veya yeniden oturum açılınca kaçırılan çalışmayı başlatır. Codex kapalı olabilir.

Kurulum için projede `python3 scripts/install_schedule.py` çalıştırılır. Görev kaydı `tr.vakitmatik.takvim-2027`, günlük ve doğrulanmış önbellek ise kullanıcının `Library/Application Support/VakitmatikCalendar/2027` klasöründedir. Her çalışmada GitHub’dan temiz bir kopya alınır. Kullanıcının mevcut GitHub oturumu ve Git kimliği yayına erişim sağlar. Yılbaşından önce ilk açılışta örnek indirme, site ve Git yazma yetkisi prova edilir.

`locations.tsv` mevcut sitedeki 8.505 TXT yolunu Diyanet konum kimliğiyle eşler. Konum adlarının veya ülke yazımının değişmesi eski indirme adreslerini bozmaz. Dünya okyanus koordinatları ve eski sitede bulunmayan yeni konumlar bu listenin dışındadır.

Türkiye'deki 869 dosya tamamlandığında iş akışı 2027 yılına geçer. Sonra Avrupa grubundaki hazır dosyaları, ardından kalan ülkelerin hazır dosyalarını ayrı Git commit'leriyle yayımlar. Her adımda üretim adresindeki yıl, gerçek TXT ve indirme API'si doğrulanır. Hazır olmayan konumlar yeni yıl listesine eklenmez. Önceki yılın dosyaları Git geçmişinden alınabilir.

Yıllık tabloda kimlik, sütunlar, yılın her günü ve altı saat kontrol edilir. Eksik dakika, tekrarlanan tarih veya başka konuma yönlendirme ilgili dosyayı durdurur. Kaynakta görünen kıble açısı başlığa yazılır. Eski programın CRLF, 12 ay sonu işareti ve K.SAT alanı korunur.

Prova için `python3 scripts/prayer_calendar.py 2026 turkiye --sample 9206 9220` çalıştırılır. Sonuçlar Git dışında tutulan `.calendar-work/2026/` klasörüne yazılır. Tam Türkiye provası için `--sample` parametresini kaldırın. Bir dosyayı kaynaktan yeniden denemek için ilgili yılın önbelleğindeki konum kimliğine ait TXT dosyasını kaldırın.

Yerel görevi hemen tekrar denemek için `launchctl kickstart gui/$(id -u)/tr.vakitmatik.takvim-2027` kullanılır. GitHub Actions kullanılabiliyorsa alternatif olarak **2027 Vakitmatik takvimi** iş akışını `main` dalında `yayin` seçeneğiyle çalıştırın. Hatalar çalıştırma özetinde görünür. GitHub üzerinden indirme veya Vercel yayını aksarsa aynı işlemler güncel `main` dalının temiz bir kopyasında yürütülebilir. Sırayla `python3 scripts/prayer_calendar.py 2027 turkiye --apply`, `avrupa` ve `dunya` kullanılır. Her aşamada yalnızca `public/download` ile `public/vakit-surumu.json` birlikte commit edilip gönderilir. Ardından `python3 scripts/verify_site.py turkiye --wait 720` (diğer aşamalarda ilgili bölge adıyla) çalıştırılır.
