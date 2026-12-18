<?php

namespace App\Services\Payments\Contracts;

use App\Models\Order;
use Illuminate\Http\Request;

interface PaymentGatewayInterface
{
    public function gatewayKey(): string;

    /**
     * @return array{success: bool, redirect_url?: string, checkout_id?: string, external_id?: string, mode?: string, widget_url?: string, raw?: array, message?: string}
     */
    public function initiatePayment(Order $order, array $context = []): array;

    /**
     * @return array{success: bool, status: string, external_id?: string, raw?: array, message?: string}
     */
    public function verifyCallback(Request $request, Order $order): array;

    /**
     * @return array{valid: bool, paid: bool, order_number?: string, external_id?: string, raw?: array, message?: string}
     */
    public function handleWebhook(Request $request): array;
}
