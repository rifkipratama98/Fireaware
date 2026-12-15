<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * Model Guide - Panduan Keselamatan Masyarakat Indonesia.
 *
 * Digunakan untuk menyajikan artikel edukasi langkah aman mitigasi asap
 * dan peringatan dini kebakaran hutan/lahan dengan rujukan terpercaya.
 */
class Guide extends Model
{
    use HasFactory;

    public const STATUS_PUBLISHED = 'published';
    public const STATUS_DRAFT = 'draft';

    /**
     * Lima kategori resmi sesuai kebutuhan mitigasi karhutla di Indonesia.
     *
     * @var array<string, array{name: string, description: string, icon: string}>
     */
    public const CATEGORIES = [
        'menghadapi-asap' => [
            'name' => 'Menghadapi Asap',
            'description' => 'Langkah perlindungan diri, pertolongan pertama, dan mitigasi kesehatan saat asap mulai masuk ke lingkungan tinggal.',
            'icon' => 'bi-cloud-fog2',
        ],
        'mengurangi-paparan-asap' => [
            'name' => 'Mengurangi Paparan Asap',
            'description' => 'Upaya meminimalkan kontak dengan polutan udara, standar penggunaan masker, dan menjaga kualitas udara dalam ruangan.',
            'icon' => 'bi-shield-check',
        ],
        'persiapan-saat-kualitas-udara-memburuk' => [
            'name' => 'Persiapan Saat Kualitas Udara Memburuk',
            'description' => 'Kesiapsiagaan logistik, perlindungan kelompok rentan (anak, lansia, penderita asma), dan rencana darurat keluarga.',
            'icon' => 'bi-heart-pulse',
        ],
        'tindakan-ketika-melihat-indikasi-kebakaran' => [
            'name' => 'Tindakan Ketika Melihat Indikasi Kebakaran',
            'description' => 'Prosedur aman melapor ke posko siaga tanpa membahayakan keselamatan diri atau mendekati lokasi api berbahaya.',
            'icon' => 'bi-exclamation-triangle',
        ],
        'cara-memperoleh-informasi-resmi' => [
            'name' => 'Cara Memperoleh Informasi Resmi',
            'description' => 'Kanal pantauan terpercaya dari BMKG, KLHK SIPONGI, dan BNPB agar terhindar dari rumor dan disinformasi.',
            'icon' => 'bi-patch-check',
        ],
    ];

    protected $fillable = [
        'title',
        'slug',
        'category',
        'summary',
        'content',
        'source_name',
        'source_url',
        'source_notes',
        'video_url',
        'video_title',
        'reading_time_minutes',
        'status',
        'published_at',
    ];

    protected $casts = [
        'reading_time_minutes' => 'integer',
        'published_at' => 'datetime',
    ];

    protected static function booted(): void
    {
        static::saving(function (self $guide): void {
            // Pastikan slug terisi
            if (empty($guide->slug)) {
                $guide->slug = Str::slug($guide->title);
            }

            // Hitung otomatis perkiraan waktu baca bila belum ditentukan
            if (empty($guide->reading_time_minutes) || $guide->reading_time_minutes < 1) {
                $wordCount = str_word_count(strip_tags((string) $guide->content));
                $guide->reading_time_minutes = max(1, (int) ceil($wordCount / 180));
            }

            // Set published_at jika status published dan tanggal masih kosong
            if ($guide->status === self::STATUS_PUBLISHED && empty($guide->published_at)) {
                $guide->published_at = now();
            }
        });
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    /**
     * Scope: Hanya panduan yang berstatus published dan tanggal terbit sudah lewat.
     */
    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_PUBLISHED)
            ->where(function (Builder $q) {
                $q->whereNull('published_at')
                  ->orWhere('published_at', '<=', now());
            });
    }

    /**
     * Scope: Filter berdasarkan kategori (slug kategori).
     */
    public function scopeCategory(Builder $query, ?string $categorySlug): Builder
    {
        if ($categorySlug !== null && $categorySlug !== '' && array_key_exists($categorySlug, self::CATEGORIES)) {
            return $query->where('category', $categorySlug);
        }

        return $query;
    }

    /**
     * Scope: Pencarian berdasarkan kata kunci pada judul atau ringkasan.
     */
    public function scopeSearch(Builder $query, ?string $keyword): Builder
    {
        $clean = trim((string) $keyword);
        if ($clean === '') {
            return $query;
        }

        return $query->where(function (Builder $q) use ($clean) {
            $q->where('title', 'like', "%{$clean}%")
              ->orWhere('summary', 'like', "%{$clean}%")
              ->orWhere('content', 'like', "%{$clean}%")
              ->orWhere('source_name', 'like', "%{$clean}%");
        });
    }

    /**
     * Nama kategori manusiawi.
     */
    public function categoryLabel(): string
    {
        return self::CATEGORIES[$this->category]['name'] ?? ucfirst(str_replace('-', ' ', (string) $this->category));
    }

    /**
     * Ikon bootstrap untuk kategori.
     */
    public function categoryIcon(): string
    {
        return self::CATEGORIES[$this->category]['icon'] ?? 'bi-journal-bookmark';
    }

    /**
     * Deskripsi singkat kategori.
     */
    public function categoryDescription(): string
    {
        return self::CATEGORIES[$this->category]['description'] ?? '';
    }

    /**
     * Gambar thumbnail tematik yang relevan berdasarkan kategori panduan.
     */
    public function thumbnailImage(): string
    {
        return match ($this->category) {
            'menghadapi-asap' => asset('images/smoke-haze.jpg'),
            'mengurangi-paparan-asap' => asset('images/smoke-haze.jpg'),
            'persiapan-saat-kualitas-udara-memburuk' => asset('images/peatland-gambut.jpg'),
            'tindakan-ketika-melihat-indikasi-kebakaran' => asset('images/conservation-action.jpg'),
            'cara-memperoleh-informasi-resmi' => asset('images/hero-forest.jpg'),
            default => asset('images/forest-canopy.jpg'),
        };
    }

    /**
     * Keterangan/alt teks gambar thumbnail.
     */
    public function thumbnailAlt(): string
    {
        return match ($this->category) {
            'menghadapi-asap', 'mengurangi-paparan-asap' => 'Ilustrasi kondisi kabut asap karhutla dan mitigasi kesehatan pernapasan',
            'persiapan-saat-kualitas-udara-memburuk' => 'Ilustrasi kawasan lahan gambut dan kesiapsiagaan penurunan kualitas udara',
            'tindakan-ketika-melihat-indikasi-kebakaran' => 'Ilustrasi patroli satgas darat dan pelaporan titik panas karhutla',
            'cara-memperoleh-informasi-resmi' => 'Ilustrasi kawasan hutan Indonesia dan rujukan informasi resmi terpercaya',
            default => 'Ilustrasi tutupan kanopi hutan hujan tropis Indonesia',
        };
    }

    /**
     * Status apakah artikel sudah diterbitkan.
     */
    public function isPublished(): bool
    {
        return $this->status === self::STATUS_PUBLISHED;
    }

    public function isScheduled(): bool
    {
        return $this->isPublished()
            && $this->published_at !== null
            && $this->published_at->isFuture();
    }

    public function isLivePublic(): bool
    {
        return $this->isPublished()
            && ($this->published_at === null || $this->published_at->lte(now()));
    }

    /**
     * Memecah konten menjadi paragraf untuk tampilan bersih.
     * Mendukung baris baru ganda sebagai pemisah paragraf.
     *
     * @return list<string>
     */
    public function contentParagraphs(): array
    {
        $text = trim((string) $this->content);
        if ($text === '') {
            return [];
        }

        $parts = preg_split('/\R{2,}/u', $text) ?: [];

        return array_values(array_filter(
            array_map(fn (string $p) => trim($p), $parts),
            fn (string $p) => $p !== ''
        ));
    }

    /**
     * Tanggal efektif untuk tampilan publik (diutamakan published_at, fallback created_at).
     */
    public function effectiveDate(): Carbon
    {
        return $this->published_at ?? $this->created_at ?? now();
    }

    /**
     * Ekstrak ID video YouTube (11 karakter) secara aman dari tautan YouTube resmi.
     */
    public static function extractYoutubeVideoId(?string $url): ?string
    {
        $raw = trim((string) $url);
        if ($raw === '') {
            return null;
        }

        $parsed = parse_url($raw);
        if (! is_array($parsed)) {
            return null;
        }

        $scheme = strtolower((string) ($parsed['scheme'] ?? ''));
        if (! in_array($scheme, ['http', 'https'], true)) {
            return null;
        }

        $host = strtolower((string) ($parsed['host'] ?? ''));
        $host = preg_replace('/^(www\.|m\.)/', '', $host) ?? $host;

        $candidate = null;
        $path = trim((string) ($parsed['path'] ?? ''), '/');

        if ($host === 'youtu.be') {
            $candidate = explode('/', $path)[0] ?? null;
        } elseif (in_array($host, ['youtube.com', 'youtube-nocookie.com'], true)) {
            if (! empty($parsed['query'])) {
                parse_str($parsed['query'], $queryParams);
                if (! empty($queryParams['v']) && is_string($queryParams['v'])) {
                    $candidate = $queryParams['v'];
                }
            }

            if ($candidate === null && preg_match('#^(?:embed|shorts|live|v)/([A-Za-z0-9_-]{11})(?:[/?]|$)#', $path, $m)) {
                $candidate = $m[1];
            }
        } else {
            return null;
        }

        if (! is_string($candidate) || ! preg_match('/^[A-Za-z0-9_-]{11}$/', $candidate)) {
            return null;
        }

        return $candidate;
    }

    public function youtubeVideoId(): ?string
    {
        return self::extractYoutubeVideoId($this->video_url);
    }

    public function youtubeEmbedUrl(): ?string
    {
        $id = $this->youtubeVideoId();

        return $id ? "https://www.youtube-nocookie.com/embed/{$id}?rel=0" : null;
    }

    public function youtubeWatchUrl(): ?string
    {
        $id = $this->youtubeVideoId();

        return $id ? "https://www.youtube.com/watch?v={$id}" : null;
    }
}
