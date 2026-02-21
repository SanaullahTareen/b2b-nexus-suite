// Lazy loading image component with optimization
'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';

interface LazyImageProps {
    src: string;
    alt: string;
    width?: number;
    height?: number;
    className?: string;
    priority?: boolean;
    quality?: number;
    placeholder?: 'blur' | 'empty';
    blurDataURL?: string;
    objectFit?: 'contain' | 'cover' | 'fill' | 'none' | 'scale-down';
    onLoad?: () => void;
}

export default function LazyImage({
    src,
    alt,
    width,
    height,
    className = '',
    priority = false,
    quality = 80,
    placeholder = 'blur',
    blurDataURL,
    objectFit = 'cover',
    onLoad,
}: LazyImageProps) {
    const [isLoaded, setIsLoaded] = useState(false);
    const [isInView, setIsInView] = useState(false);
    const imgRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (priority) {
            setIsInView(true);
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setIsInView(true);
                        observer.disconnect();
                    }
                });
            },
            {
                rootMargin: '50px', // Start loading 50px before image enters viewport
            }
        );

        if (imgRef.current) {
            observer.observe(imgRef.current);
        }

        return () => {
            observer.disconnect();
        };
    }, [priority]);

    // Generate blur data URL if not provided
    const defaultBlurDataURL = blurDataURL ||
        'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgZmlsbD0iI2UwZTBlMCIvPjwvc3ZnPg==';

    return (
        <div ref={imgRef} className={`relative overflow-hidden ${className}`}>
            {(isInView || priority) ? (
                <Image
                    src={src}
                    alt={alt}
                    width={width}
                    height={height}
                    quality={quality}
                    priority={priority}
                    placeholder={placeholder}
                    blurDataURL={defaultBlurDataURL}
                    className={`transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
                    style={{ objectFit }}
                    onLoad={() => {
                        setIsLoaded(true);
                        onLoad?.();
                    }}
                />
            ) : (
                <div
                    className="w-full h-full bg-gray-200 animate-pulse"
                    style={{ aspectRatio: width && height ? `${width}/${height}` : undefined }}
                />
            )}
        </div>
    );
}
