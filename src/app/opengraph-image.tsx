import { ImageResponse } from 'next/og';
import { calendarYear } from '@/lib/calendar';

export const alt = `Eski Vakitmatik ${calendarYear} vakit dosyası ve program indirme sayfası`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

const fieldStyle = {
  width: '100%',
  height: 54,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '0 18px',
  border: '1px solid #334155',
  borderRadius: 13,
  background: '#171c24',
  color: '#f8fafc',
  fontSize: 17,
} as const;

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 54,
          background: '#000000',
          color: '#f8fafc',
        }}
      >
        <div
          style={{
            width: 790,
            height: 470,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '32px 36px',
            border: '1px solid #29313d',
            borderRadius: 26,
            background: '#101114',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div
                style={{
                  display: 'flex',
                  color: '#3ba8ff',
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: 4,
                }}
              >
                ESKİ SİSTEM İNDİRMELERİ
              </div>
              <div
                style={{
                  display: 'flex',
                  marginTop: 12,
                  fontSize: 37,
                  fontWeight: 800,
                  letterSpacing: -1.4,
                }}
              >
                {calendarYear} vakit dosyasını indirin
              </div>
              <div style={{ display: 'flex', marginTop: 8, color: '#9aa4b2', fontSize: 16 }}>
                Ülke, şehir ve gerekiyorsa ilçenizi seçin.
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '8px 13px',
                border: '1px solid #245b84',
                borderRadius: 999,
                background: '#0d1c2a',
                color: '#3ba8ff',
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              VAKİTMATİK
            </div>
          </div>

          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ width: '49%', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', marginBottom: 7, color: '#9aa4b2', fontSize: 10, fontWeight: 700, letterSpacing: 2.5 }}>
                ÜLKE
              </div>
              <div style={fieldStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div
                    style={{
                      width: 7,
                      height: 7,
                      display: 'flex',
                      borderRadius: 999,
                      background: '#3ba8ff',
                    }}
                  />
                  <div style={{ display: 'flex', fontWeight: 700 }}>TÜRKİYE</div>
                </div>
              </div>
            </div>

            <div style={{ width: '49%', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', marginBottom: 7, color: '#9aa4b2', fontSize: 10, fontWeight: 700, letterSpacing: 2.5 }}>
                ŞEHİR
              </div>
              <div style={fieldStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div
                    style={{
                      width: 7,
                      height: 7,
                      display: 'flex',
                      borderRadius: 999,
                      background: '#3ba8ff',
                    }}
                  />
                  <div style={{ display: 'flex', color: '#9aa4b2' }}>Şehir Seçiniz</div>
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              width: '100%',
              height: 56,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid #3ba8ff',
              borderRadius: 14,
              background: '#151c24',
              color: '#f8fafc',
              fontSize: 16,
              fontWeight: 800,
              letterSpacing: 1.5,
            }}
          >
            {calendarYear} YILI DOSYASI İNDİR · WINDOWS PROGRAMINI İNDİR
          </div>
        </div>
      </div>
    ),
    size
  );
}
