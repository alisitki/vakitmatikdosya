import { NextRequest, NextResponse } from 'next/server';
import { readCalendar, requestedYear } from '@/lib/diyanet';

export async function GET(request: NextRequest) {
    const params = request.nextUrl.searchParams;
    const country = params.get('country');
    const city = params.get('city');
    const district = params.get('district');
    if (!country || !city) {
        return NextResponse.json({ error: 'country and city are required' }, { status: 400 });
    }
    const locations = district ? [country, city, district] : [country, city];
    const year = requestedYear(request);
    const contents = await readCalendar(year, locations);
    if (!contents) {
        return NextResponse.json({ error: 'Bu yıl için dosya bulunamadı' }, { status: 404 });
    }
    const name = params.get('name') || district || city;
    return new NextResponse(contents, {
        headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(name)}.txt`,
            'Cache-Control': 'public, max-age=0, must-revalidate',
            'X-Calendar-Year': String(year),
        },
    });
}
