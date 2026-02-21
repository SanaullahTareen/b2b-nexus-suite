"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2, ArrowLeft, Upload, X, Image as ImageIcon, Video as VideoIcon } from "lucide-react";
import Link from "next/link";

export default function AddProductPage() {
    const router = useRouter();
    const { token } = useAuth();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        description: "",
        category: "",
        brand: "",
        moq: 1,
        stock: 0,
    });

    const [images, setImages] = useState<string[]>([]);
    const [video, setVideo] = useState<string | null>(null);
    const [videoSize, setVideoSize] = useState<number | null>(null);
    const [errors, setErrors] = useState<{ images?: string; video?: string }>({});
    const [priceTiers, setPriceTiers] = useState([{ minQty: 1, price: 0 }]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData({ ...formData, [e.target.id]: e.target.value });
    };

    const handleTierChange = (index: number, field: "minQty" | "price", value: string) => {
        const newTiers = [...priceTiers];
        newTiers[index][field] = Number(value);
        setPriceTiers(newTiers);
    };

    const addTier = () => {
        setPriceTiers([...priceTiers, { minQty: 0, price: 0 }]);
    };

    const removeTier = (index: number) => {
        const newTiers = priceTiers.filter((_, i) => i !== index);
        setPriceTiers(newTiers);
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files) return;

        const newErrors = { ...errors };
        delete newErrors.images;

        if (images.length + files.length > 6) {
            newErrors.images = 'Maximum 6 images allowed';
            setErrors(newErrors);
            return;
        }

        const fileArray = Array.from(files);
        const promises = fileArray.map(file => {
            return new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result as string);
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
        });

        Promise.all(promises).then(base64Images => {
            setImages(prev => [...prev, ...base64Images]);
            setErrors(newErrors);
        });

        e.target.value = '';
    };

    const removeImage = (index: number) => {
        setImages(prev => prev.filter((_, i) => i !== index));
        const newErrors = { ...errors };
        delete newErrors.images;
        setErrors(newErrors);
    };

    const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const newErrors = { ...errors };
        delete newErrors.video;

        const maxSize = 200 * 1024 * 1024; // 200MB
        if (file.size > maxSize) {
            newErrors.video = 'Video size must not exceed 200MB';
            setErrors(newErrors);
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            setVideo(reader.result as string);
            setVideoSize(file.size);
            setErrors(newErrors);
        };
        reader.readAsDataURL(file);

        e.target.value = '';
    };

    const removeVideo = () => {
        setVideo(null);
        setVideoSize(null);
        const newErrors = { ...errors };
        delete newErrors.video;
        setErrors(newErrors);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validate images
        const newErrors: { images?: string; video?: string } = {};
        if (images.length < 1) {
            newErrors.images = 'At least 1 image is required';
        }
        if (images.length > 6) {
            newErrors.images = 'Maximum 6 images allowed';
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        setIsLoading(true);

        try {
            const payload = {
                ...formData,
                images,
                video,
                videoSize,
                priceTiers,
            };

            const res = await fetch("http://localhost:5000/api/products", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            });

            if (res.ok) {
                router.push("/vendor/products");
            } else {
                const data = await res.json();
                alert(data.message || "Failed to create product");
            }
        } catch (error) {
            console.error(error);
            alert("Error creating product");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center gap-4">
                <Link href="/vendor/products">
                    <Button variant="ghost" size="icon">
                        <ArrowLeft className="w-4 h-4" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Add New Product</h1>
                    <p className="text-slate-500 dark:text-slate-400">Fill in the details to list your product</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Basic Information</h2>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2 col-span-2">
                            <label htmlFor="name" className="text-sm font-medium">Product Name</label>
                            <Input id="name" value={formData.name} onChange={handleChange} required placeholder="e.g. Wireless Headphones" />
                        </div>

                        <div className="space-y-2">
                            <label htmlFor="category" className="text-sm font-medium">Category</label>
                            <Input id="category" value={formData.category} onChange={handleChange} required placeholder="e.g. Electronics" />
                        </div>

                        <div className="space-y-2">
                            <label htmlFor="brand" className="text-sm font-medium">Brand</label>
                            <Input id="brand" value={formData.brand} onChange={handleChange} placeholder="e.g. Sony" />
                        </div>

                        <div className="space-y-2 col-span-2">
                            <label htmlFor="description" className="text-sm font-medium">Description</label>
                            <textarea
                                id="description"
                                className="flex min-h-[80px] w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950 dark:ring-offset-slate-950 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                                value={formData.description}
                                onChange={handleChange}
                                required
                                placeholder="Describe your product..."
                            />
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Inventory & Pricing</h2>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label htmlFor="stock" className="text-sm font-medium">Stock Quantity</label>
                            <Input id="stock" type="number" value={formData.stock} onChange={handleChange} required />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="moq" className="text-sm font-medium">Minimum Order Quantity (MOQ)</label>
                            <Input id="moq" type="number" value={formData.moq} onChange={handleChange} required />
                        </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-medium">Volume Pricing Tiers</label>
                            <Button type="button" variant="outline" size="sm" onClick={addTier} className="gap-2">
                                <Plus className="w-4 h-4" /> Add Tier
                            </Button>
                        </div>

                        {priceTiers.map((tier, index) => (
                            <div key={index} className="flex items-end gap-4">
                                <div className="flex-1 space-y-2">
                                    <label className="text-xs text-slate-500">Min Qty</label>
                                    <Input
                                        type="number"
                                        value={tier.minQty}
                                        onChange={(e) => handleTierChange(index, "minQty", e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="flex-1 space-y-2">
                                    <label className="text-xs text-slate-500">Unit Price ($)</label>
                                    <Input
                                        type="number"
                                        value={tier.price}
                                        onChange={(e) => handleTierChange(index, "price", e.target.value)}
                                        required
                                    />
                                </div>
                                {index > 0 && (
                                    <Button type="button" variant="ghost" size="icon" onClick={() => removeTier(index)} className="text-red-500 hover:text-red-600 hover:bg-red-50">
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Media</h2>

                    {/* Images Upload */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-medium text-slate-900 dark:text-white">
                                Product Images <span className="text-red-500">*</span>
                            </label>
                            <span className="text-xs text-slate-500">
                                {images.length}/6 images
                            </span>
                        </div>
                        <p className="text-xs text-slate-500">Minimum 1 image required, maximum 6 images allowed</p>

                        {errors.images && (
                            <p className="text-xs text-red-500">{errors.images}</p>
                        )}

                        {/* Image Preview Grid */}
                        {images.length > 0 && (
                            <div className="grid grid-cols-3 gap-3">
                                {images.map((img, index) => (
                                    <div key={index} className="relative aspect-square rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 group">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={img} alt={`Product ${index + 1}`} className="w-full h-full object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => removeImage(index)}
                                            className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                        {index === 0 && (
                                            <span className="absolute bottom-2 left-2 px-2 py-1 bg-blue-500 text-white text-xs rounded">Primary</span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Upload Button */}
                        {images.length < 6 && (
                            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg cursor-pointer hover:border-blue-500 dark:hover:border-blue-400 transition-colors">
                                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                    <ImageIcon className="w-8 h-8 mb-2 text-slate-400" />
                                    <p className="text-sm text-slate-500 dark:text-slate-400">Click to upload images</p>
                                    <p className="text-xs text-slate-400">PNG, JPG, WEBP (max 10MB each)</p>
                                </div>
                                <input
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                    className="hidden"
                                />
                            </label>
                        )}
                    </div>

                    {/* Video Upload */}
                    <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-medium text-slate-900 dark:text-white">
                                Product Video <span className="text-slate-400">(Optional)</span>
                            </label>
                            {videoSize && (
                                <span className="text-xs text-slate-500">
                                    {(videoSize / (1024 * 1024)).toFixed(2)} MB / 200 MB
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-slate-500">Upload a product video (max 200MB)</p>

                        {errors.video && (
                            <p className="text-xs text-red-500">{errors.video}</p>
                        )}

                        {/* Video Preview */}
                        {video ? (
                            <div className="relative aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 group">
                                {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
                                <video src={video} controls className="w-full h-full object-cover" />
                                <button
                                    type="button"
                                    onClick={removeVideo}
                                    className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        ) : (
                            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg cursor-pointer hover:border-blue-500 dark:hover:border-blue-400 transition-colors">
                                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                    <VideoIcon className="w-8 h-8 mb-2 text-slate-400" />
                                    <p className="text-sm text-slate-500 dark:text-slate-400">Click to upload video</p>
                                    <p className="text-xs text-slate-400">MP4, MOV, AVI (max 200MB)</p>
                                </div>
                                <input
                                    type="file"
                                    accept="video/*"
                                    onChange={handleVideoUpload}
                                    className="hidden"
                                />
                            </label>
                        )}
                    </div>
                </div>

                <div className="flex justify-end gap-4">
                    <Link href="/vendor/products">
                        <Button type="button" variant="outline">Cancel</Button>
                    </Link>
                    <Button type="submit" className="bg-slate-900 text-white hover:bg-slate-800 min-w-[150px]" disabled={isLoading}>
                        {isLoading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Saving...
                            </>
                        ) : (
                            "Create Product"
                        )}
                    </Button>
                </div>
            </form>
        </div>
    );
}
