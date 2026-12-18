<?php

namespace App\Services\Media;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class ImageOptimizationService
{
    /**
     * Optimize and convert an uploaded raster image (JPG/PNG/GIF/WEBP) to a lightweight WebP file.
     * Falls back cleanly to standard storage for non-raster formats (SVG/ICO/PDF) or if GD WebP is unavailable.
     */
    public function storeAsWebp(
        UploadedFile $file,
        string $directory,
        int $maxWidth = 1600,
        int $maxHeight = 1600,
        int $quality = 82,
        string $disk = 'public'
    ): string {
        $ext = strtolower((string) $file->getClientOriginalExtension());
        $mime = strtolower((string) $file->getMimeType());

        // Keep vector/icon/non-image files untouched
        if (in_array($ext, ['svg', 'ico', 'pdf'], true) || ! str_starts_with($mime, 'image/')) {
            return $file->store($directory, $disk);
        }

        if (! function_exists('imagewebp') || ! function_exists('imagecreatetruecolor')) {
            return $file->store($directory, $disk);
        }

        try {
            $sourcePath = $file->getRealPath();
            if (! $sourcePath || ! is_file($sourcePath)) {
                return $file->store($directory, $disk);
            }

            $raw = @file_get_contents($sourcePath);
            if ($raw === false) {
                return $file->store($directory, $disk);
            }

            $src = @imagecreatefromstring($raw);
            if (! $src) {
                return $file->store($directory, $disk);
            }

            $origW = imagesx($src);
            $origH = imagesy($src);

            if ($origW <= 0 || $origH <= 0) {
                imagedestroy($src);
                return $file->store($directory, $disk);
            }

            // Compute proportional resize if larger than max bounds
            $ratio = min($maxWidth / $origW, $maxHeight / $origH, 1.0);
            $newW = max(1, (int) round($origW * $ratio));
            $newH = max(1, (int) round($origH * $ratio));

            $dst = imagecreatetruecolor($newW, $newH);
            imagealphablending($dst, false);
            imagesavealpha($dst, true);
            $transparent = imagecolorallocatealpha($dst, 0, 0, 0, 127);
            imagefilledrectangle($dst, 0, 0, $newW, $newH, $transparent);

            imagecopyresampled($dst, $src, 0, 0, 0, 0, $newW, $newH, $origW, $origH);

            ob_start();
            $encoded = imagewebp($dst, null, $quality);
            $webpBinary = ob_get_clean();

            imagedestroy($src);
            imagedestroy($dst);

            if (! $encoded || empty($webpBinary)) {
                return $file->store($directory, $disk);
            }

            $relativePath = trim($directory, '/') . '/' . Str::ulid()->toBase32() . '.webp';
            Storage::disk($disk)->put($relativePath, $webpBinary);

            return $relativePath;
        } catch (Throwable) {
            return $file->store($directory, $disk);
        }
    }
}
