<?php

namespace App\Services\Mail;

use App\Services\Settings\StoreSettingsService;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Mail;
use Throwable;

class DynamicMailConfigurator
{
    public function __construct(private readonly StoreSettingsService $settings)
    {
    }

    public function isConfigured(): bool
    {
        $enabled = (bool) $this->settings->get('mail_enabled', false);
        $host = trim((string) $this->settings->get('mail_host', ''));
        $from = trim((string) $this->settings->get('mail_from_address', ''));

        return $enabled && $host !== '' && $from !== '';
    }

    public function apply(): bool
    {
        if (! $this->isConfigured()) {
            return false;
        }

        $encryptedPassword = (string) $this->settings->get('mail_password', '');
        $password = '';
        if ($encryptedPassword !== '') {
            try {
                $password = Crypt::decryptString($encryptedPassword);
            } catch (Throwable) {
                $password = $encryptedPassword;
            }
        }

        $encryption = (string) $this->settings->get('mail_encryption', 'tls');
        if ($encryption === 'none' || $encryption === '') {
            $encryption = null;
        }

        $fromAddress = trim((string) $this->settings->get('mail_from_address', ''));
        $fromName = trim((string) $this->settings->get('mail_from_name', ''))
            ?: (string) $this->settings->get('store_name', config('app.name', 'OilPro'));

        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.host' => trim((string) $this->settings->get('mail_host', '')),
            'mail.mailers.smtp.port' => (int) $this->settings->get('mail_port', 587),
            'mail.mailers.smtp.encryption' => $encryption,
            'mail.mailers.smtp.username' => trim((string) $this->settings->get('mail_username', '')) ?: null,
            'mail.mailers.smtp.password' => $password !== '' ? $password : null,
            'mail.from.address' => $fromAddress,
            'mail.from.name' => $fromName,
        ]);

        try {
            Mail::purge('smtp');
        } catch (Throwable) {
            // ignore
        }

        return true;
    }
}
