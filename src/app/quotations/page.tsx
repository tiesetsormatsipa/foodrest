import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { formatPrice, formatDate, QUOTATION_STATUS_COLORS, cn } from '@/lib/utils';
import { FileText, ChevronRight, Calendar, Plus } from 'lucide-react';

export const metadata = { title: 'My Quotations' };
export const dynamic = 'force-dynamic';

async function getQuotations(userId: string) {
  return prisma.quotation.findMany({
    where: { customerId: userId },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      restaurant: { select: { id: true, name: true, slug: true, logoImage: true } },
      items: { take: 2 },
    },
  });
}

export default async function QuotationsListPage() {
  const session = await getSession();
  if (!session?.user) redirect('/login?callbackUrl=/quotations');

  const quotations = await getQuotations(session.user.id);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-stone-50 py-8 pb-24 md:pb-8">
        <div className="section-container max-w-2xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="font-display font-bold text-2xl text-stone-900">My Quotations</h1>
              <p className="text-sm text-muted mt-0.5">{quotations.length} total quotation request{quotations.length !== 1 ? 's' : ''}</p>
            </div>
            <Link href="/quotations/request" className="btn btn-primary btn-md">
              <Plus className="w-4 h-4" /> New Quote
            </Link>
          </div>

          {quotations.length === 0 ? (
            <div className="card p-12 text-center">
              <FileText className="w-14 h-14 text-stone-200 mx-auto mb-4" />
              <h2 className="font-semibold text-stone-700 mb-2">No quotations yet</h2>
              <p className="text-sm text-muted mb-6 max-w-xs mx-auto">
                Request a quote for your next event, party, or bulk food order from any restaurant.
              </p>
              <Link href="/quotations/request" className="btn btn-primary btn-md">Request Your First Quote</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {quotations.map((q: any) => (
                <Link
                  key={q.id}
                  href={`/quotations/${q.id}`}
                  className="card-hover flex items-start gap-4 p-4"
                >
                  {/* Restaurant logo */}
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-stone-100 flex-shrink-0">
                    {q.restaurant.logoImage ? (
                      <img src={q.restaurant.logoImage} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xl">📋</div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div>
                        <p className="text-sm font-semibold text-stone-900">{q.restaurant.name}</p>
                        <p className="text-xs text-muted">{q.quotationNumber}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className={cn('badge text-[10px]', QUOTATION_STATUS_COLORS[q.status])}>
                          {q.status.replace(/_/g, ' ')}
                        </span>
                        <ChevronRight className="w-4 h-4 text-stone-300" />
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-muted mb-1.5">
                      {q.eventType && <span>📅 {q.eventType}</span>}
                      {q.eventDate && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {formatDate(q.eventDate)}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-muted line-clamp-1">
                      {q.items.map((i: any) => `${i.quantity}× ${i.name}`).join(', ')}
                      {q.items.length === 0 && 'No items listed'}
                    </p>

                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-muted">{formatDate(q.createdAt)}</span>
                      {q.total > 0 && (
                        <span className="text-sm font-bold text-primary">{formatPrice(q.total)}</span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
      <MobileBottomNav />
    </>
  );
}
