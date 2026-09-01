import { getUserById } from '@/lib/warera-api';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;
  try {
    const user = await getUserById(userId);
    return Response.json(user);
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
