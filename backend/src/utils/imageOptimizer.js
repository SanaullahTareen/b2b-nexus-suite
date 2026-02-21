// Image optimization utility
const sharp = require('sharp');
const path = require('path');
const fs = require('fs').promises;

const optimizeImage = async (inputPath, outputPath, options = {}) => {
    const {
        width,
        height,
        quality = 80,
        format = 'webp',
    } = options;

    try {
        let pipeline = sharp(inputPath);

        // Resize if dimensions provided
        if (width || height) {
            pipeline = pipeline.resize(width, height, {
                fit: 'inside',
                withoutEnlargement: true,
            });
        }

        // Convert and optimize
        switch (format) {
            case 'webp':
                pipeline = pipeline.webp({ quality });
                break;
            case 'jpeg':
            case 'jpg':
                pipeline = pipeline.jpeg({ quality, progressive: true });
                break;
            case 'png':
                pipeline = pipeline.png({ quality, progressive: true });
                break;
        }

        await pipeline.toFile(outputPath);
        return { success: true, path: outputPath };
    } catch (error) {
        console.error('Image optimization failed:', error);
        return { success: false, error };
    }
};

const generateResponsiveImages = async (inputPath, outputDir, baseName) => {
    const sizes = [
        { width: 320, suffix: 'sm' },
        { width: 640, suffix: 'md' },
        { width: 1024, suffix: 'lg' },
        { width: 1920, suffix: 'xl' },
    ];

    const results = [];

    for (const size of sizes) {
        const outputPath = path.join(outputDir, `${baseName}-${size.suffix}.webp`);
        const result = await optimizeImage(inputPath, outputPath, {
            width: size.width,
            format: 'webp',
        });
        results.push({ ...result, size: size.suffix });
    }

    return results;
};

const convertToBase64 = async (imagePath) => {
    try {
        const buffer = await fs.readFile(imagePath);
        return buffer.toString('base64');
    } catch (error) {
        console.error('Base64 conversion failed:', error);
        return null;
    }
};

module.exports = {
    optimizeImage,
    generateResponsiveImages,
    convertToBase64,
};
