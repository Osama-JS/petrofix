<?php

namespace App\Services\Invoices;

/**
 * Generates Saudi ZATCA Phase 1 (Simplified Tax Invoice) compliant TLV Base64 QR payload.
 * Tags:
 *  1 => Seller Name
 *  2 => VAT Registration Number (15 digits)
 *  3 => Timestamp (ISO-8601)
 *  4 => Invoice Total (including VAT)
 *  5 => VAT Amount
 */
class ZatcaQrService
{
    public function generateBase64Tlv(
        string $sellerName,
        string $vatNumber,
        string $isoTimestamp,
        float $invoiceTotal,
        float $vatAmount
    ): string {
        $tlv = $this->encodeTag(1, trim($sellerName))
            . $this->encodeTag(2, trim($vatNumber))
            . $this->encodeTag(3, trim($isoTimestamp))
            . $this->encodeTag(4, number_format($invoiceTotal, 2, '.', ''))
            . $this->encodeTag(5, number_format($vatAmount, 2, '.', ''));

        return base64_encode($tlv);
    }

    private function encodeTag(int $tag, string $value): string
    {
        $length = strlen($value);

        return chr($tag) . chr($length) . $value;
    }
}
