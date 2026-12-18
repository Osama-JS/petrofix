<?php

namespace App\Http\Controllers;

use App\Models\BankTransfer;
use App\Models\Order;
use App\Models\OrderMessage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SecureMediaController extends Controller
{
    public function bankTransferReceipt(Request $request, BankTransfer $bankTransfer): StreamedResponse
    {
        $user = $request->user();
        $bankTransfer->loadMissing('order');

        $isOwner = $user && ((int) $bankTransfer->user_id === (int) $user->id || (int) $bankTransfer->order?->user_id === (int) $user->id);
        $isAuthorizedAdmin = $user && $user->isAdmin() && $user->hasPermission('manage_orders');

        abort_unless($isOwner || $isAuthorizedAdmin, 403, 'غير مصرح لك بعرض هذا الإيصال.');

        return $this->streamPrivateFile($bankTransfer->receipt_path);
    }

    public function codReceipt(Request $request, Order $order): StreamedResponse
    {
        $user = $request->user();
        $isOwner = $user && (int) $order->user_id === (int) $user->id;
        $isAuthorizedAdmin = $user && $user->isAdmin() && $user->hasPermission('manage_orders');

        abort_unless($isOwner || $isAuthorizedAdmin, 403, 'غير مصرح لك بعرض هذا الإيصال.');
        abort_if(empty($order->cod_receipt_path), 404);

        return $this->streamPrivateFile($order->cod_receipt_path);
    }

    public function orderMessageAttachment(Request $request, OrderMessage $orderMessage): StreamedResponse
    {
        $user = $request->user();
        $orderMessage->loadMissing('order');

        $isOwner = $user && (int) $orderMessage->order?->user_id === (int) $user->id;
        $isAuthorizedAdmin = $user && $user->isAdmin() && $user->hasPermission('manage_orders');

        abort_unless($isOwner || $isAuthorizedAdmin, 403, 'غير مصرح لك بعرض هذا المرفق.');
        abort_if(empty($orderMessage->attachment_path), 404);

        return $this->streamPrivateFile($orderMessage->attachment_path);
    }

    private function streamPrivateFile(?string $relativePath): StreamedResponse
    {
        abort_if(empty($relativePath), 404);

        // Guard against any path traversal
        $cleanPath = ltrim(str_replace(['..', '\\'], ['', '/'], $relativePath), '/');

        foreach (['local', 'public'] as $disk) {
            if (Storage::disk($disk)->exists($cleanPath)) {
                return Storage::disk($disk)->response($cleanPath, basename($cleanPath), [
                    'Cache-Control' => 'private, no-store, max-age=0',
                    'X-Content-Type-Options' => 'nosniff',
                ]);
            }
        }

        abort(404, 'الملف المطلوب غير موجود.');
    }
}
