"use client";

import { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { X, RotateCw, ZoomIn, ZoomOut, Move } from 'lucide-react';

interface ImageCropperProps {
    imageSrc: string;
    onCropComplete: (croppedImage: Blob) => void;
    onCancel: () => void;
    aspectRatio?: number;
}

export default function ImageCropper({
    imageSrc,
    onCropComplete,
    onCancel,
    aspectRatio = 1
}: ImageCropperProps) {
    const [crop, setCrop] = useState({ x: 0, y: 0, width: 200, height: 200 });
    const [zoom, setZoom] = useState(1);
    const [rotation, setRotation] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const imageRef = useRef<HTMLImageElement>(null);

    const handleMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        setDragStart({ x: e.clientX - crop.x, y: e.clientY - crop.y });
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging) return;
        const newX = e.clientX - dragStart.x;
        const newY = e.clientY - dragStart.y;
        setCrop({ ...crop, x: newX, y: newY });
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.1, 3));
    const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.1, 0.5));
    const handleRotate = () => setRotation(prev => (prev + 90) % 360);

    const getCroppedImage = useCallback(() => {
        if (!imageRef.current || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const image = imageRef.current;

        // Set canvas size to crop size
        canvas.width = crop.width;
        canvas.height = crop.height;

        // Save context
        ctx.save();

        // Apply transformations
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.scale(zoom, zoom);
        ctx.translate(-canvas.width / 2, -canvas.height / 2);

        // Draw the cropped portion
        ctx.drawImage(
            image,
            crop.x / zoom,
            crop.y / zoom,
            crop.width / zoom,
            crop.height / zoom,
            0,
            0,
            crop.width,
            crop.height
        );

        ctx.restore();

        // Convert to blob
        canvas.toBlob((blob) => {
            if (blob) {
                onCropComplete(blob);
            }
        }, 'image/jpeg', 0.95);
    }, [crop, zoom, rotation, onCropComplete]);

    return (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                        Adjust Image
                    </h3>
                    <Button variant="ghost" size="icon" onClick={onCancel}>
                        <X className="w-5 h-5" />
                    </Button>
                </div>

                {/* Image Preview Area */}
                <div className="relative bg-slate-900 p-8 flex items-center justify-center min-h-[400px]">
                    <div
                        className="relative"
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onMouseLeave={handleMouseUp}
                    >
                        <img
                            ref={imageRef}
                            src={imageSrc}
                            alt="Crop preview"
                            className="max-w-full max-h-[50vh] object-contain"
                            style={{
                                transform: `scale(${zoom}) rotate(${rotation}deg)`,
                                transition: isDragging ? 'none' : 'transform 0.2s'
                            }}
                        />

                        {/* Crop Overlay */}
                        <div
                            className="absolute border-2 border-white shadow-lg cursor-move"
                            style={{
                                left: crop.x,
                                top: crop.y,
                                width: crop.width,
                                height: crop.height,
                                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)'
                            }}
                        >
                            {/* Corner handles */}
                            <div className="absolute -top-1 -left-1 w-3 h-3 bg-white border border-slate-400 rounded-full"></div>
                            <div className="absolute -top-1 -right-1 w-3 h-3 bg-white border border-slate-400 rounded-full"></div>
                            <div className="absolute -bottom-1 -left-1 w-3 h-3 bg-white border border-slate-400 rounded-full"></div>
                            <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-white border border-slate-400 rounded-full"></div>
                        </div>
                    </div>
                </div>

                {/* Controls */}
                <div className="p-4 border-t border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="icon"
                                onClick={handleZoomOut}
                                title="Zoom Out"
                            >
                                <ZoomOut className="w-4 h-4" />
                            </Button>
                            <Button
                                variant="outline"
                                size="icon"
                                onClick={handleZoomIn}
                                title="Zoom In"
                            >
                                <ZoomIn className="w-4 h-4" />
                            </Button>
                            <Button
                                variant="outline"
                                size="icon"
                                onClick={handleRotate}
                                title="Rotate"
                            >
                                <RotateCw className="w-4 h-4" />
                            </Button>
                        </div>

                        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                            <Move className="w-4 h-4" />
                            <span>Drag to adjust crop area</span>
                        </div>
                    </div>

                    {/* Zoom Slider */}
                    <div className="mb-4">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 block">
                            Zoom: {zoom.toFixed(1)}x
                        </label>
                        <input
                            type="range"
                            min="0.5"
                            max="3"
                            step="0.1"
                            value={zoom}
                            onChange={(e) => setZoom(parseFloat(e.target.value))}
                            className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3 justify-end">
                        <Button variant="outline" onClick={onCancel}>
                            Cancel
                        </Button>
                        <Button
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                            onClick={getCroppedImage}
                        >
                            Apply & Upload
                        </Button>
                    </div>
                </div>

                {/* Hidden canvas for processing */}
                <canvas ref={canvasRef} className="hidden" />
            </div>
        </div>
    );
}
