<?php

namespace App\Services\Notifications;

use App\Models\NotificationLog;
use App\Models\NotificationSetting;
use App\Models\Province;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class NotificationDispatcherService
{
    /**
     * Mengevaluasi aturan dan mengirimkan notifikasi ke kanal yang aktif.
     *
     * @return array<string, mixed> Hasil pengiriman per kanal
     */
    public function dispatchAlert(
        string $category,
        string $title,
        string $message,
        string $level = 'info',
        ?int $provinceId = null,
        array $metadata = []
    ): array {
        $setting = NotificationSetting::current();
        $dispatched = [];

        // 1. Cek Sakelar Utama Sistem
        if (!$setting->is_enabled) {
            $this->logSuppression($category, $title, $message, $level, $provinceId, 'Notifikasi sistem dinonaktifkan oleh Administrator.');
            return ['status' => 'suppressed', 'reason' => 'Sistem notifikasi dinonaktifkan.'];
        }

        // 2. Cek Kategori Diaktifkan
        if (!$this->isCategoryEnabled($setting, $category, $metadata)) {
            $this->logSuppression($category, $title, $message, $level, $provinceId, "Jenis notifikasi '{$category}' dinonaktifkan atau berada di bawah ambang batas.");
            return ['status' => 'suppressed', 'reason' => 'Kategori berada di bawah ambang batas konfigurasi.'];
        }

        // 3. Cek Wilayah Terpantau
        if (!$setting->isProvinceMonitored($provinceId)) {
            $provName = Province::find($provinceId)?->name ?? "ID: {$provinceId}";
            $this->logSuppression($category, $title, $message, $level, $provinceId, "Wilayah '{$provName}' tidak termasuk dalam daftar pemantauan aktif.");
            return ['status' => 'suppressed', 'reason' => 'Wilayah di luar cakupan pemantauan.'];
        }

        // 4. Cek Jam Hening (Quiet Hours) - hanya berlaku untuk tingkat non-darurat
        if ($level !== 'danger' && $setting->isWithinQuietHours()) {
            $this->logSuppression($category, $title, $message, $level, $provinceId, "Notifikasi non-darurat ditekan karena berada dalam rentang jam hening ({$setting->quiet_hours_start} - {$setting->quiet_hours_end} WIB).");
            return ['status' => 'suppressed', 'reason' => 'Berada dalam jam hening.'];
        }

        // 5. Cek Aturan Frekuensi & Anti-Spam
        if ($this->isRateLimited($setting, $category, $provinceId, $level)) {
            $this->logSuppression($category, $title, $message, $level, $provinceId, "Ditekan oleh aturan anti-spam: notifikasi sejenis baru saja dikirim dalam kurun {$setting->frequency_limit_minutes} menit terakhir.");
            return ['status' => 'suppressed', 'reason' => 'Dibatasi oleh aturan frekuensi anti-spam.'];
        }

        // --- Kirim ke Kanal Yang Diaktifkan ---

        // Kanal 1: Browser (Masyarakat Kalimantan di Portal Publik)
        if ($setting->browser_enabled) {
            $dispatched['browser'] = $this->dispatchToBrowser($title, $message, $category, $level, $provinceId);
        }

        // Kanal 2: Email Posko
        if ($setting->email_enabled && filled($setting->email_recipients)) {
            $dispatched['email'] = $this->dispatchToEmail($setting->email_recipients, $title, $message, $category, $level, $provinceId);
        }

        // Kanal 3: Webhook Koordinasi
        if ($setting->webhook_enabled && filled($setting->webhook_url)) {
            $dispatched['webhook'] = $this->dispatchToWebhook($setting->webhook_url, $title, $message, $category, $level, $provinceId, $metadata);
        }

        return [
            'status' => 'dispatched',
            'channels' => $dispatched,
        ];
    }

    /**
     * Kirim notifikasi uji coba untuk memeriksa kanal yang aktif.
     */
    public function sendTestNotification(): array
    {
        $setting = NotificationSetting::current();
        $results = [];

        $title = 'Uji Coba Sistem Peringatan FireAware';
        $message = 'Ini adalah pesan uji coba verifikasi konektivitas kanal notifikasi dari panel administrator.';

        // Uji Browser
        if ($setting->browser_enabled) {
            $results['browser'] = $this->dispatchToBrowser($title, $message, 'test', 'info', null);
        }

        // Uji Email
        if ($setting->email_enabled && filled($setting->email_recipients)) {
            $results['email'] = $this->dispatchToEmail($setting->email_recipients, $title, $message, 'test', 'info', null);
        }

        // Uji Webhook
        if ($setting->webhook_enabled && filled($setting->webhook_url)) {
            $results['webhook'] = $this->dispatchToWebhook($setting->webhook_url, $title, $message, 'test', 'info', null, ['is_test' => true]);
        }

        if (empty($results)) {
            NotificationLog::create([
                'channel' => NotificationLog::CHANNEL_SYSTEM,
                'title' => $title,
                'message' => $message . ' (Tidak ada kanal eksternal yang diaktifkan)',
                'category' => 'test',
                'level' => 'info',
                'status' => NotificationLog::STATUS_SENT,
                'recipient_target' => 'Log Internal Sistem',
                'sent_at' => now(),
            ]);
            $results['system'] = 'Log uji coba tercatat pada sistem internal.';
        }

        return $results;
    }

    /**
     * Mengambil daftar notifikasi peringatan aktif untuk feed portal publik (masyarakat).
     */
    public function getActivePublicAlerts(int $limit = 5): Collection
    {
        $setting = NotificationSetting::current();

        if (!$setting->is_enabled || !$setting->browser_enabled) {
            return collect();
        }

        return NotificationLog::query()
            ->where('channel', NotificationLog::CHANNEL_BROWSER)
            ->where('status', NotificationLog::STATUS_SENT)
            ->where('created_at', '>=', now()->subHours(24))
            ->with('province')
            ->latest('id')
            ->take($limit)
            ->get();
    }

    private function dispatchToBrowser(string $title, string $message, string $category, string $level, ?int $provinceId): NotificationLog
    {
        return NotificationLog::create([
            'channel' => NotificationLog::CHANNEL_BROWSER,
            'title' => $title,
            'message' => $message,
            'category' => $category,
            'level' => $level,
            'province_id' => $provinceId,
            'recipient_target' => 'Masyarakat (Feed Portal Publik)',
            'status' => NotificationLog::STATUS_SENT,
            'sent_at' => now(),
        ]);
    }

    private function dispatchToEmail(string $recipients, string $title, string $message, string $category, string $level, ?int $provinceId): NotificationLog
    {
        $parsed = preg_split('/[\s,;]+/', trim($recipients)) ?: [];
        $validEmails = array_values(array_unique(array_filter(
            $parsed,
            fn($email) => is_string($email) && filter_var($email, FILTER_VALIDATE_EMAIL) !== false
        )));

        if ($validEmails === []) {
            return NotificationLog::create([
                'channel' => NotificationLog::CHANNEL_EMAIL,
                'title' => $title,
                'message' => $message,
                'category' => $category,
                'level' => $level,
                'province_id' => $provinceId,
                'recipient_target' => $recipients,
                'status' => NotificationLog::STATUS_FAILED,
                'error_message' => 'Tidak ada alamat email penerima yang valid.',
                'sent_at' => now(),
            ]);
        }

        $provinceName = $provinceId ? (Province::find($provinceId)?->name ?? 'Indonesia') : 'Seluruh Wilayah';
        $subject = '[FireAware ' . strtoupper($level) . '] ' . $title;
        $bodyText = "{$title}\n"
            . "Tingkat: " . strtoupper($level) . " | Wilayah: {$provinceName}\n"
            . "Waktu: " . now()->setTimezone('Asia/Makassar')->format('d M Y H:i') . " WITA\n\n"
            . "{$message}\n\n"
            . "--\nPesan otomatis dari Sistem Peringatan Dini FireAware.";

        try {
            Mail::raw($bodyText, function ($mail) use ($validEmails, $subject): void {
                $mail->to($validEmails)->subject($subject);
            });

            return NotificationLog::create([
                'channel' => NotificationLog::CHANNEL_EMAIL,
                'title' => $title,
                'message' => $message,
                'category' => $category,
                'level' => $level,
                'province_id' => $provinceId,
                'recipient_target' => implode(', ', $validEmails),
                'status' => NotificationLog::STATUS_SENT,
                'sent_at' => now(),
            ]);
        } catch (Throwable $e) {
            Log::error('Notification email dispatch failed.', [
                'recipients' => $validEmails,
                'error' => $e->getMessage(),
            ]);

            return NotificationLog::create([
                'channel' => NotificationLog::CHANNEL_EMAIL,
                'title' => $title,
                'message' => $message,
                'category' => $category,
                'level' => $level,
                'province_id' => $provinceId,
                'recipient_target' => implode(', ', $validEmails),
                'status' => NotificationLog::STATUS_FAILED,
                'error_message' => 'Gagal mengirim email posko: ' . $e->getMessage(),
                'sent_at' => now(),
            ]);
        }
    }

    /**
     * Validasi URL webhook untuk mencegah SSRF ke jaringan internal/loopback/metadata cloud.
     */
    public static function validateWebhookUrl(string $url, bool $resolveDns = true): ?string
    {
        $parts = parse_url(trim($url));
        if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) {
            return 'Format URL webhook tidak valid.';
        }

        $scheme = strtolower($parts['scheme']);
        if (!in_array($scheme, ['http', 'https'], true)) {
            return 'URL webhook wajib menggunakan protokol http atau https.';
        }

        if (isset($parts['user']) || isset($parts['pass'])) {
            return 'URL webhook tidak boleh menyertakan kredensial user/password.';
        }

        $host = strtolower(trim($parts['host'], '[]'));
        $blockedHosts = ['localhost', 'localhost.localdomain', 'metadata.google.internal', 'metadata'];
        if (
            in_array($host, $blockedHosts, true)
            || str_ends_with($host, '.local')
            || str_ends_with($host, '.internal')
            || str_ends_with($host, '.localhost')
        ) {
            return 'Host webhook internal atau lokal tidak diizinkan.';
        }

        if (filter_var($host, FILTER_VALIDATE_IP) !== false) {
            if (filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
                return 'Alamat IP privat, loopback, atau cadangan tidak diizinkan untuk webhook.';
            }

            return null;
        }

        if ($resolveDns) {
            $resolvedIps = [];
            $ipv4 = @gethostbynamel($host);
            if (is_array($ipv4)) {
                $resolvedIps = array_merge($resolvedIps, $ipv4);
            }

            if (function_exists('dns_get_record')) {
                $aaaaRecords = @dns_get_record($host, DNS_AAAA);
                if (is_array($aaaaRecords)) {
                    foreach ($aaaaRecords as $rec) {
                        if (! empty($rec['ipv6'])) {
                            $resolvedIps[] = $rec['ipv6'];
                        }
                    }
                }
            }

            foreach ($resolvedIps as $ip) {
                if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
                    return 'Domain webhook mengarah ke alamat IP internal atau terlarang.';
                }
            }
        }

        return null;
    }

    private function dispatchToWebhook(string $url, string $title, string $message, string $category, string $level, ?int $provinceId, array $metadata): NotificationLog
    {
        $ssrfError = self::validateWebhookUrl($url, resolveDns: true);
        if ($ssrfError !== null) {
            return NotificationLog::create([
                'channel' => NotificationLog::CHANNEL_WEBHOOK,
                'title' => $title,
                'message' => $message,
                'category' => $category,
                'level' => $level,
                'province_id' => $provinceId,
                'recipient_target' => $url,
                'status' => NotificationLog::STATUS_FAILED,
                'error_message' => 'URL webhook ditolak oleh kebijakan keamanan: ' . $ssrfError,
                'sent_at' => now(),
            ]);
        }

        $payload = [
            'event' => 'fireaware.alert',
            'title' => $title,
            'message' => $message,
            'category' => $category,
            'level' => $level,
            'province_id' => $provinceId,
            'timestamp' => now()->toIso8601String(),
            'metadata' => $metadata,
        ];

        try {
            $response = Http::withOptions(['allow_redirects' => false])
                ->timeout(5)
                ->retry(1, 200, throw: false)
                ->post($url, $payload);

            if ($response->successful()) {
                return NotificationLog::create([
                    'channel' => NotificationLog::CHANNEL_WEBHOOK,
                    'title' => $title,
                    'message' => $message,
                    'category' => $category,
                    'level' => $level,
                    'province_id' => $provinceId,
                    'recipient_target' => $url,
                    'status' => NotificationLog::STATUS_SENT,
                    'sent_at' => now(),
                ]);
            }

            return NotificationLog::create([
                'channel' => NotificationLog::CHANNEL_WEBHOOK,
                'title' => $title,
                'message' => $message,
                'category' => $category,
                'level' => $level,
                'province_id' => $provinceId,
                'recipient_target' => $url,
                'status' => NotificationLog::STATUS_FAILED,
                'error_message' => "Webhook merespons dengan kode HTTP {$response->status()}",
                'sent_at' => now(),
            ]);
        } catch (Throwable $e) {
            return NotificationLog::create([
                'channel' => NotificationLog::CHANNEL_WEBHOOK,
                'title' => $title,
                'message' => $message,
                'category' => $category,
                'level' => $level,
                'province_id' => $provinceId,
                'recipient_target' => $url,
                'status' => NotificationLog::STATUS_FAILED,
                'error_message' => 'Gagal menghubungi URL webhook: ' . $e->getMessage(),
                'sent_at' => now(),
            ]);
        }
    }

    private function isCategoryEnabled(NotificationSetting $setting, string $category, array $metadata): bool
    {
        return match ($category) {
            'hotspot' => $setting->notify_hotspots &&
                ($metadata['confidence'] ?? 100) >= $setting->hotspot_min_confidence &&
                ($metadata['frp'] ?? 100.0) >= $setting->hotspot_min_frp,
            'air_quality' => $setting->notify_air_quality &&
                ($metadata['pm25'] ?? 1000.0) >= $setting->air_quality_min_pm25,
            'announcement' => $setting->notify_announcements &&
                ($metadata['level'] ?? 3) >= $setting->announcement_min_level,
            'test' => true,
            default => true,
        };
    }

    private function isRateLimited(NotificationSetting $setting, string $category, ?int $provinceId, string $level = 'info'): bool
    {
        $minutes = max(1, $setting->frequency_limit_minutes);
        $threshold = now()->subMinutes($minutes);

        return NotificationLog::query()
            ->where('category', $category)
            ->where('status', NotificationLog::STATUS_SENT)
            ->when(
                $provinceId !== null,
                fn ($q) => $q->where('province_id', $provinceId),
                fn ($q) => $q->whereNull('province_id')
            )
            ->when($level === 'danger', fn ($q) => $q->where('level', 'danger'))
            ->where('sent_at', '>=', $threshold)
            ->exists();
    }

    private function logSuppression(string $category, string $title, string $message, string $level, ?int $provinceId, string $reason): void
    {
        NotificationLog::create([
            'channel' => NotificationLog::CHANNEL_SYSTEM,
            'title' => $title,
            'message' => $message,
            'category' => $category,
            'level' => $level,
            'province_id' => $provinceId,
            'status' => NotificationLog::STATUS_SUPPRESSED,
            'error_message' => $reason,
            'sent_at' => now(),
        ]);
    }
}
