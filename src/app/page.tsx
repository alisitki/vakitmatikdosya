'use client';

import Image from 'next/image';
import { calendarYear, initialCalendarDate, pendingLocations } from '@/lib/calendar';
import { useState, useEffect } from 'react';
import { SelectPill } from '@/components/ui/SelectPill';
import { TimesGrid } from '@/components/prayer/TimesGrid';
import { YearDownloadCard } from '@/components/download/YearDownloadCard';
import {
  ArrowUpRight,
  Building,
  CheckCircle2,
  Globe,
  MapPin,
  MonitorDown,
  Smartphone,
} from 'lucide-react';

interface LocationOption {
  value: string;
  name: string;
  leaf?: boolean;
}

interface PrayerTimes {
  date: string;
  times: {
    imsak: string;
    gunes: string;
    ogle: string;
    ikindi: string;
    aksam: string;
    yatsi: string;
  };
}

const MONTHS_TR = [
  "OCAK", "SUBAT", "MART", "NISAN", "MAYIS", "HAZIRAN",
  "TEMMUZ", "AGUSTOS", "EYLUL", "EKIM", "KASIM", "ARALIK"
];

export default function Home() {
  const [countries, setCountries] = useState<LocationOption[]>([]);
  const [cities, setCities] = useState<LocationOption[]>([]);
  const [districts, setDistricts] = useState<LocationOption[]>([]);

  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');

  const [loadingCountries, setLoadingCountries] = useState(true);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);

  const [previewData, setPreviewData] = useState<PrayerTimes | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [displayDate, setDisplayDate] = useState(initialCalendarDate);

  // Handlers
  const handleCountryChange = (val: string) => {
    setSelectedCountry(val);
    setCities([]);
    setSelectedCity('');
    setDistricts([]);
    setSelectedDistrict('');
    setPreviewData(null);
    setDisplayDate(initialCalendarDate());
  };

  const handleCityChange = (val: string) => {
    setSelectedCity(val);
    setDistricts([]);
    setSelectedDistrict('');
    setPreviewData(null);
    setDisplayDate(initialCalendarDate());
  };

  const handleDayChange = (offset: number) => {
    const newDate = new Date(displayDate);
    newDate.setDate(newDate.getDate() + offset);
    if (newDate.getFullYear() === calendarYear) {
      setDisplayDate(newDate);
    }
  };

  // Initial Fetch
  useEffect(() => {
    setLoadingCountries(true);
    fetch(`/api/countries?year=${calendarYear}`)
      .then((res) => res.json())
      .then((data: LocationOption[]) => {
        if (Array.isArray(data)) {
          setCountries(data);
          const turkiye = data.find(c => c.value === 'TURKIYE');
          if (turkiye) setSelectedCountry(turkiye.value);
        }
        setLoadingCountries(false);
      })
      .catch(() => setLoadingCountries(false));
  }, []);

  // Country Change -> Fetch Cities
  useEffect(() => {
    if (!selectedCountry) return;
    setLoadingCities(true);
    fetch(`/api/cities?year=${calendarYear}&countryId=${encodeURIComponent(selectedCountry)}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setCities(data);
        setLoadingCities(false);
      })
      .catch(() => setLoadingCities(false));
  }, [selectedCountry]);

  // City Change -> Fetch Districts
  useEffect(() => {
    const cityObj = cities.find((c) => c.value === selectedCity);
    if (selectedCity && cityObj && !cityObj.leaf && selectedCountry) {
      setLoadingDistricts(true);
      fetch(`/api/districts?year=${calendarYear}&countryId=${encodeURIComponent(selectedCountry)}&cityId=${encodeURIComponent(selectedCity)}`)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setDistricts(data);
          setLoadingDistricts(false);
        })
        .catch(() => setLoadingDistricts(false));
    }
  }, [selectedCity, selectedCountry, cities]);

  // Preview Logic
  useEffect(() => {
    const cityObj = cities.find((c) => c.value === selectedCity);
    const canDownload = cityObj?.leaf || (selectedDistrict && districts.length > 0);

    if (canDownload) {
      fetchPreview();
    } else {
      setPreviewData(null);
    }
  }, [selectedCountry, selectedCity, selectedDistrict, cities, districts, displayDate]);

  const fetchPreview = async () => {
    const countryObj = countries.find((c) => c.value === selectedCountry);
    const cityObj = cities.find((c) => c.value === selectedCity);

    if (!countryObj || !cityObj) return;

    let downloadUrl = `/api/download?year=${calendarYear}&country=${encodeURIComponent(countryObj.value)}&city=${encodeURIComponent(cityObj.value)}`;

    if (cityObj.leaf) {
      // 2-layer
    } else if (selectedDistrict) {
      const distObj = districts.find((d) => d.value === selectedDistrict);
      if (!distObj) return;
      downloadUrl += `&district=${encodeURIComponent(distObj.value)}`;
    } else {
      return;
    }

    setLoadingPreview(true);
    try {
      const res = await fetch(downloadUrl);
      if (!res.ok) throw new Error('Preview failed');
      const text = await res.text();
      parseAndSetPreview(text, displayDate);
    } catch (e) {
      console.error(e);
      setPreviewData(null);
    } finally {
      setLoadingPreview(false);
    }
  };

  const parseAndSetPreview = (text: string, targetDate: Date) => {
    const currentMonthIndex = targetDate.getMonth();
    const currentDay = targetDate.getDate();
    const currentMonthName = MONTHS_TR[currentMonthIndex];

    const monthRegex = new RegExp(`${calendarYear}\\s*-\\s*${currentMonthName}`, 'i');
    const monthMatch = monthRegex.exec(text);

    if (!monthMatch) return;

    const textFromMonth = text.slice(monthMatch.index);
    const dayStr = currentDay.toString().padStart(2, '0');
    const dayLineRegex = new RegExp(`^\\s*${dayStr}\\s+(\\d{2}\\s+\\d{2})\\s+(\\d{2}\\s+\\d{2})\\s+(\\d{2}\\s+\\d{2})\\s+(\\d{2}\\s+\\d{2})\\s+(\\d{2}\\s+\\d{2})\\s+(\\d{2}\\s+\\d{2})`, 'm');

    const dayMatch = dayLineRegex.exec(textFromMonth);

    if (dayMatch) {
      setPreviewData({
        date: `${currentDay} ${currentMonthName} ${targetDate.getFullYear()}`,
        times: {
          imsak: dayMatch[1].replace(/\s+/, ':'),
          gunes: dayMatch[2].replace(/\s+/, ':'),
          ogle: dayMatch[3].replace(/\s+/, ':'),
          ikindi: dayMatch[4].replace(/\s+/, ':'),
          aksam: dayMatch[5].replace(/\s+/, ':'),
          yatsi: dayMatch[6].replace(/\s+/, ':'),
        }
      });
    }
  };

  const handleDownload = () => {
    const countryObj = countries.find((c) => c.value === selectedCountry);
    const cityObj = cities.find((c) => c.value === selectedCity);

    if (!countryObj || !cityObj) return;

    let finalName = '';
    let downloadUrl = `/api/download?year=${calendarYear}&country=${encodeURIComponent(countryObj.value)}&city=${encodeURIComponent(cityObj.value)}`;

    if (cityObj.leaf) {
      finalName = cityObj.name;
    } else if (selectedDistrict) {
      const distObj = districts.find((d) => d.value === selectedDistrict);
      if (!distObj) return;
      finalName = distObj.name;
      downloadUrl += `&district=${encodeURIComponent(distObj.value)}`;
    } else {
      return;
    }

    downloadUrl += `&name=${encodeURIComponent(finalName)}`;

    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `${finalName}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const cityObj = cities.find((c) => c.value === selectedCity);
  const canDownload = cityObj?.leaf || (selectedDistrict && districts.length > 0);

  return (
    <div className="min-h-screen bg-black text-[var(--theme-text)]">
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-10">
        <header className="mb-7 md:mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--theme-text2)]">
              Eski Vakitmatik Destek Merkezi
            </p>
            <a
              href="https://www.vakitmatik.com.tr"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--theme-accent)]/40 bg-[var(--theme-accent)]/10 px-4 py-2 text-xs font-bold tracking-wide text-[var(--theme-accent)] transition-colors hover:border-[var(--theme-accent)] hover:bg-[var(--theme-accent)]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)]"
            >
              Yeni sistem: vakitmatik.com.tr
              <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
            </a>
          </div>
          <h1 className="mt-4 text-3xl sm:text-4xl md:text-5xl font-bold tracking-[-0.04em] text-white">
            Eski cihazınız için dosya ve programlar.
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-6 text-[var(--theme-text2)]">
            Bu sayfa, bilgisayardan dosya yüklenen eski nesil Vakitmatik cihazlar içindir.
            Konumunuzu seçerek {calendarYear} vakit dosyasını veya eski programı indirebilirsiniz.
            {pendingLocations > 0 && ' Listede yalnızca yıllık dosyası hazır olan konumlar görünür.'}
          </p>
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-stretch">
          <section className="flex h-full flex-col rounded-[28px] border border-white/10 bg-[#101114] p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--theme-accent)]">
                  Yeni Sisteme Geçiş
                </p>
                <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-white">
                  Vakitmatik ayarları artık cebinizde.
                </h2>
              </div>
              <div className="shrink-0 rounded-2xl border border-[var(--theme-accent)]/25 bg-[var(--theme-accent)]/10 p-3 text-[var(--theme-accent)]">
                <Smartphone aria-hidden="true" className="h-6 w-6" />
              </div>
            </div>

            <p className="mt-4 text-sm leading-6 text-[var(--theme-text2)]">
              Eski Vakitmatik cihazınızı, namaz vakitlerini mobil uygulamayla telefonunuzdan
              yükleyebileceğiniz yeni sisteme dönüştürüyoruz.
            </p>

            <div className="relative mt-4 flex h-56 items-end justify-center gap-5 overflow-hidden rounded-2xl border border-white/10 bg-black p-3 sm:h-60 sm:gap-7 lg:h-auto lg:min-h-[280px] lg:flex-1">
              <Image
                src="/images/vakitmatik-mobil-uygulama-namaz-vakti.webp"
                alt="Vakitmatik mobil uygulamasının namaz vakti yükleme ekranı"
                width={400}
                height={836}
                priority
                sizes="(max-width: 1024px) 30vw, 110px"
                className="relative z-10 h-[86%] w-auto shrink-0 rounded-[12px] border border-white/20 object-contain shadow-2xl"
              />
              <Image
                src="/images/vakitmatik-cami-saati.webp"
                alt="Yeni sisteme dönüştürülebilen mavi Vakitmatik cami saati"
                width={1122}
                height={1402}
                priority
                sizes="(max-width: 1024px) 50vw, 190px"
                className="h-full w-auto shrink-0 object-contain"
              />
            </div>

            <ul className="mt-4 space-y-2 text-sm text-[var(--theme-text)]">
              {[
                'Bilgisayara ihtiyaç duymadan güncelleme',
                'Mobil uygulama üzerinden kolay aktarım',
                'Güncel namaz vakitlerine hızlı erişim',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--theme-accent)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-auto grid gap-3 pt-5 sm:grid-cols-[0.85fr_1.15fr]">
              <div className="rounded-2xl border border-[var(--theme-accent)]/25 bg-[var(--theme-accent)]/[0.07] px-5 py-4">
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[var(--theme-text2)]">
                  Dönüşüm Bedeli
                </p>
                <div className="mt-1.5 flex items-end gap-2">
                  <span className="text-3xl font-bold tracking-[-0.04em] text-white">7.500 ₺</span>
                </div>
              </div>

              <a
                href="https://www.vakitmatik.com.tr"
                target="_blank"
                rel="noreferrer"
                className="flex min-h-20 w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-4 text-center text-sm font-bold text-black transition-colors hover:bg-[var(--theme-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                Dönüşüm için bilgi alın
                <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0" />
              </a>
            </div>
          </section>

          <section className="rounded-[28px] border border-white/10 bg-[#101114] p-6 sm:p-8">
            <div className="mb-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--theme-accent)]">
                Eski Sistem İndirmeleri
              </p>
              <h2 className="mt-3 text-2xl font-bold tracking-[-0.03em] text-white">
                {calendarYear} vakit dosyasını indirin
              </h2>
              <p className="mt-2 text-sm leading-6 text-[var(--theme-text2)]">
                Ülke, şehir ve gerekiyorsa ilçenizi seçin.
              </p>
            </div>

            <div className="space-y-6">
              <div className="space-y-4">
                <SelectPill
                  label="Ülke"
                  placeholder="Ülke Seçiniz"
                  icon={<Globe className="w-4 h-4" />}
                  value={selectedCountry}
                  onChange={handleCountryChange}
                  options={countries}
                  loading={loadingCountries}
                  disabled={loadingCountries}
                />

                <div className={`transition-all duration-300 ${selectedCountry ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
                  <SelectPill
                    label="Şehir"
                    placeholder="Şehir Seçiniz"
                    icon={<Building className="w-4 h-4" />}
                    value={selectedCity}
                    onChange={handleCityChange}
                    options={cities}
                    loading={loadingCities}
                    disabled={!selectedCountry || loadingCities}
                  />
                </div>

                <div className={`transition-all duration-300 lg:min-h-[66px] ${selectedCity && !cityObj?.leaf ? 'opacity-100' : 'opacity-0 pointer-events-none h-0 overflow-hidden lg:h-auto'}`}>
                  {(loadingDistricts || districts.length > 0) && (
                    <SelectPill
                      label="İlçe"
                      placeholder="İlçe Seçiniz"
                      icon={<MapPin className="w-4 h-4" />}
                      value={selectedDistrict}
                      onChange={setSelectedDistrict}
                      options={districts}
                      loading={loadingDistricts}
                      disabled={loadingDistricts}
                    />
                  )}
                </div>
              </div>

              {(canDownload || loadingPreview) && (
                <div className="lg:hidden">
                  <TimesGrid
                    data={previewData}
                    loading={loadingPreview}
                    onPrevDay={() => handleDayChange(-1)}
                    onNextDay={() => handleDayChange(1)}
                    isToday={displayDate.toDateString() === new Date().toDateString()}
                  />
                </div>
              )}

              <div className="rounded-2xl border border-white/10 bg-black/30 p-4 sm:p-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--theme-accent)]">
                  Eski Programla Aktarım
                </p>
                <p className="mt-2 text-xs leading-5 text-[var(--theme-text2)]">
                  Eski Vakitmatik programı Windows bilgisayarda çalışır. Dosyayı cihaza
                  yüklemek için:
                </p>
                <ol className="mt-3 space-y-2 text-xs leading-5 text-[var(--theme-text)]">
                  {[
                    'Vakitmatik cihazınızı bağlantı kablosuyla bilgisayara bağlayın.',
                    'Programı açıp cihazın göründüğü doğru COM portunu seçin.',
                    `İndirdiğiniz ${calendarYear} vakit dosyasını seçerek cihaza aktarın.`,
                  ].map((item, index) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--theme-accent)]/15 text-[10px] font-bold text-[var(--theme-accent)]">
                        {index + 1}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="space-y-3">
                <YearDownloadCard onDownload={handleDownload} disabled={!canDownload} />

                <a
                  href="/VakitmatikEskiProgram.zip"
                  download="VakitmatikEskiProgram.zip"
                  className="group relative block w-full overflow-hidden p-[1px] rounded-2xl bg-gradient-to-r from-[var(--theme-accent)] to-[var(--theme-accent)]/60 transition-all duration-300 hover:scale-[1.01] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--theme-card)]"
                >
                  <div className="flex items-center justify-center gap-3 px-6 py-4 rounded-2xl bg-[var(--theme-card)] transition-all duration-300 group-hover:bg-[var(--theme-accent)]/10">
                    <MonitorDown aria-hidden="true" className="w-5 h-5 text-[var(--theme-accent)]" />
                    <span className="text-sm font-bold tracking-wider text-[var(--theme-text)]">
                      PROGRAMI İNDİR
                    </span>
                  </div>
                </a>
              </div>
            </div>
          </section>
        </div>

        {(canDownload || loadingPreview) && (
          <section className="mt-6 hidden rounded-[28px] border border-white/10 bg-[#101114] p-6 lg:block">
            <div className="mb-5 flex items-center justify-between gap-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--theme-accent)]">
                  Günlük Namaz Vakitleri
                </p>
                <h2 className="mt-2 text-xl font-bold tracking-[-0.03em] text-white">
                  Seçilen konumun vakitleri
                </h2>
              </div>
              <p className="max-w-sm text-right text-xs leading-5 text-[var(--theme-text2)]">
                Oklarla önceki veya sonraki günün vakitlerini görüntüleyebilirsiniz.
              </p>
            </div>
            <TimesGrid
              data={previewData}
              loading={loadingPreview}
              onPrevDay={() => handleDayChange(-1)}
              onNextDay={() => handleDayChange(1)}
              isToday={displayDate.toDateString() === new Date().toDateString()}
              wide
            />
          </section>
        )}

        <footer className="mt-10 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--theme-text2)] opacity-50">
            © {calendarYear} REKSAN
          </p>
        </footer>
      </main>
    </div>
  );
}
