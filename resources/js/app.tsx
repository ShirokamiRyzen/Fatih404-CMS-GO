import '../css/app.css';
import 'katex/dist/katex.min.css';
import { createInertiaApp } from '@inertiajs/react';
import { ConfirmProvider } from '@/components/ui/confirm-dialog';
import { ToastProvider } from '@/components/ui/toast';

void createInertiaApp({
    serverHead: true,
    progress: {
        color: '#F53003',
    },
    withApp: (app, { page }) => {
        const flashStatus =
            typeof page.flash?.status === 'string'
                ? page.flash.status
                : typeof page.props?.status === 'string'
                  ? page.props.status
                  : undefined;

        return (
            <ToastProvider initialStatus={flashStatus}>
                <ConfirmProvider>{app}</ConfirmProvider>
            </ToastProvider>
        );
    },
});
