import { getGameDates } from '@/lib/warera-api';

export async function GET() {
  try {
    const dates = await getGameDates();
    return Response.json(dates);
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
