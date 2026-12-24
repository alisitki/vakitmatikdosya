import { NextResponse } from 'next/server';
import { fetchCountries, requestedYear } from '@/lib/diyanet';

export async function GET(request: Request) {
    try {
        const countries = await fetchCountries(requestedYear(request));
        return NextResponse.json(countries);
    } catch (error) {
        console.error('Error fetching countries:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Internal Server Error' },
            { status: 500 }
        );
    }
}
