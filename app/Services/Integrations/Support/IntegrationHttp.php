<?php

namespace App\Services\Integrations\Support;

use Composer\CaBundle\CaBundle;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;

class IntegrationHttp
{
    /**
     * Kembalikan HTTP client dengan verifikasi sertifikat TLS tetap aktif.
     * Memakai CA bundle sistem bila tersedia, atau fallback ke Mozilla CA bundle
     * dari composer/ca-bundle jika php.ini lokal belum mengisi curl.cainfo.
     */
    public static function client(): PendingRequest
    {
        $caBundle = CaBundle::getSystemCaRootBundlePath();

        return Http::withOptions([
            'verify' => is_string($caBundle) && $caBundle !== '' ? $caBundle : true,
        ]);
    }

    public static function isTimeoutException(ConnectionException $e): bool
    {
        $msg = strtolower($e->getMessage());

        return str_contains($msg, 'curl error 28')
            || str_contains($msg, 'timed out')
            || str_contains($msg, 'timeout');
    }

    public static function isSslException(ConnectionException $e): bool
    {
        $msg = strtolower($e->getMessage());

        return str_contains($msg, 'curl error 60')
            || str_contains($msg, 'curl error 77')
            || str_contains($msg, 'ssl certificate')
            || str_contains($msg, 'unable to get local issuer certificate');
    }

    /**
     * Ganti nilai rahasia (API key / token) dengan placeholder sebelum dicatat ke log.
     *
     * @param  array<int, string>  $secrets
     */
    public static function sanitize(string $message, array $secrets = []): string
    {
        foreach ($secrets as $secret) {
            if ($secret !== '') {
                $message = str_replace($secret, '***KEY***', $message);
            }
        }

        return $message;
    }
}
