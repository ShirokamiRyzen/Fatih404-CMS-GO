import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Paginator } from '@/types';

export default function PaginationBar({ paginator }: { paginator: Paginator<unknown> }) {
    if (paginator.last_page <= 1 && paginator.total === 0) {
        return null;
    }

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
            <p className="text-xs text-muted-foreground">
                {paginator.total > 0 && paginator.from !== null && paginator.to !== null
                    ? `Showing ${paginator.from}–${paginator.to} of ${paginator.total}`
                    : `${paginator.total} items`}
            </p>

            {paginator.last_page > 1 && (
                <div className="flex items-center gap-2">
                    {paginator.prev_page_url ? (
                        <Button asChild variant="outline" size="sm">
                            <Link href={paginator.prev_page_url} preserveScroll preserveState>
                                <ChevronLeft className="h-4 w-4" />
                                Previous
                            </Link>
                        </Button>
                    ) : (
                        <Button variant="outline" size="sm" disabled>
                            <ChevronLeft className="h-4 w-4" />
                            Previous
                        </Button>
                    )}

                    <span className="text-xs text-muted-foreground px-2">
                        Page {paginator.current_page} of {paginator.last_page}
                    </span>

                    {paginator.next_page_url ? (
                        <Button asChild variant="outline" size="sm">
                            <Link href={paginator.next_page_url} preserveScroll preserveState>
                                Next
                                <ChevronRight className="h-4 w-4" />
                            </Link>
                        </Button>
                    ) : (
                        <Button variant="outline" size="sm" disabled>
                            Next
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
