<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Services\Invoices\ZatcaQrService;
use App\Services\Settings\StoreSettingsService;
use Illuminate\Http\Request;
use Illuminate\View\View;

class InvoiceController extends Controller
{
    public function __construct(
        private readonly StoreSettingsService $settings,
        private readonly ZatcaQrService $zatcaQr
    ) {
    }

    public function show(Request $request, Order $order): View
    {
        $user = $request->user();
        abort_unless($user && ((int) $order->user_id === (int) $user->id || $user->isAdmin()), 403);

        $orderStatus = is_object($order->status) ? $order->status->value : (string) $order->status;
        abort_if(
            $orderStatus === OrderStatus::Cancelled->value,
            403,
            'لا يمكن طباعة أو إصدار فاتورة لطلب ملغي.'
        );

        $order->load(['items', 'user']);

        $storeName = (string) $this->settings->get('store_name', 'بتروفكس | Petrofix');
        $legalName = (string) ($this->settings->get('tax_legal_name') ?: $storeName);
        $taxEnabled = (bool) $this->settings->get('tax_enabled', true);
        $taxIncludedInPrice = (bool) $this->settings->get('tax_included_in_price', false);
        $vatNumber = (string) $this->settings->get('vat_number', '300000000000003');
        $crNumber = (string) $this->settings->get('cr_number', '1010000000');
        $vatRate = $taxEnabled ? (float) $this->settings->get('vat_rate', 15) : 0.0;
        $isTaxInvoice = $taxEnabled || (float) $order->tax_amount > 0;
        $storeAddress = (string) ($this->settings->get('tax_national_address') ?: $this->settings->get('contact_address', 'المملكة العربية السعودية'));
        $taxInvoiceNotes = (string) $this->settings->get('tax_invoice_notes', '');

        $timestamp = ($order->created_at ?? now())->utc()->format('Y-m-d\TH:i:s\Z');

        $zatcaBase64 = $isTaxInvoice
            ? $this->zatcaQr->generateBase64Tlv(
                sellerName: $legalName,
                vatNumber: $vatNumber,
                isoTimestamp: $timestamp,
                invoiceTotal: (float) $order->total,
                vatAmount: (float) $order->tax_amount
            )
            : null;

        return view('invoices.zatca-tax-invoice', [
            'order' => $order,
            'storeName' => $storeName,
            'legalName' => $legalName,
            'storeLogo' => $this->settings->get('store_logo'),
            'themePrimary' => (string) $this->settings->get('theme_primary', '#AC2424'),
            'themeSecondary' => (string) $this->settings->get('theme_secondary', '#18181B'),
            'themeAccent' => (string) $this->settings->get('theme_accent', '#DC9C10'),
            'storePhone' => $this->settings->get('contact_phone', ''),
            'storeEmail' => $this->settings->get('contact_email', ''),
            'storeAddress' => $storeAddress,
            'vatNumber' => $vatNumber,
            'crNumber' => $crNumber,
            'vatRate' => $vatRate,
            'taxEnabled' => $taxEnabled,
            'isTaxInvoice' => $isTaxInvoice,
            'taxIncludedInPrice' => $taxIncludedInPrice,
            'taxInvoiceNotes' => $taxInvoiceNotes,
            'zatcaBase64' => $zatcaBase64,
            'autoPrint' => $request->boolean('download', false),
        ]);
    }
}
