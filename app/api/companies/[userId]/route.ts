import pLimit from 'p-limit';
import { getCompaniesByUserId, getCompanyById } from '@/lib/warera-api';
import type { CompanyFetchResult } from '@/lib/types';

const limit = pLimit(10);

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;
  try {
    const companyIds = await getCompaniesByUserId(userId);
    const results: CompanyFetchResult[] = await Promise.all(
      companyIds.map((companyId) =>
        limit(async () => {
          try {
            const company = await getCompanyById(companyId);
            return { company } as CompanyFetchResult;
          } catch (e) {
            return { companyId, error: String(e) } as CompanyFetchResult;
          }
        })
      )
    );
    return Response.json({ results });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
