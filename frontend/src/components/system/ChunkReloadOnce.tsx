'use client';

import { useEffect } from 'react';

export default function ChunkReloadOnce() {
    useEffect(() => {
        const handler = (e: ErrorEvent) => {
            const msg = String(e?.message || '');
            const isChunkError =
                msg.includes('ChunkLoadError') ||
                msg.includes('Loading chunk') ||
                msg.includes('layout.js');

            if (isChunkError) {
                const key = 'chunk-reload-once';
                const already = sessionStorage.getItem(key);
                if (!already) {
                    sessionStorage.setItem(key, '1');
                    location.reload();
                } else {
                    sessionStorage.removeItem(key);
                }
            }
        };

        window.addEventListener('error', handler);
        return () => window.removeEventListener('error', handler);
    }, []);

    return null;
}
