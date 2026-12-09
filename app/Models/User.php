<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'email', 'password', 'role', 'province_id'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    public const ROLE_SUPER_ADMIN = 'super_admin';
    public const ROLE_REGIONAL_ADMIN = 'regional_admin';
    public const ROLE_LEGACY_ADMIN = 'admin';
    public const ROLE_USER = 'user';

    /** @var array<string, array{label: string, description: string}> */
    public const ROLES = [
        self::ROLE_SUPER_ADMIN => [
            'label' => 'Super Admin (Nasional)',
            'description' => 'Mengelola seluruh data Indonesia, konfigurasi API, notifikasi global, panduan, edukasi, dan akun admin.',
        ],
        self::ROLE_REGIONAL_ADMIN => [
            'label' => 'Admin Wilayah (Provinsi)',
            'description' => 'Mengelola pengumuman serta data wilayah khusus untuk provinsi yang ditugaskan.',
        ],
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password'          => 'hashed',
            'province_id'       => 'integer',
        ];
    }

    public function province(): BelongsTo
    {
        return $this->belongsTo(Province::class);
    }

    public function isSuperAdmin(): bool
    {
        return in_array($this->role, [self::ROLE_SUPER_ADMIN, self::ROLE_LEGACY_ADMIN], true);
    }

    public function isRegionalAdmin(): bool
    {
        return $this->role === self::ROLE_REGIONAL_ADMIN && $this->province_id !== null;
    }

    public function isAdmin(): bool
    {
        return $this->isSuperAdmin() || $this->isRegionalAdmin();
    }

    public function canManageProvince(?int $provinceId): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        return $this->isRegionalAdmin()
            && $provinceId !== null
            && (int) $this->province_id === $provinceId;
    }

    public function roleLabel(): string
    {
        if ($this->isSuperAdmin()) {
            return 'Super Admin';
        }

        if ($this->isRegionalAdmin()) {
            return 'Admin Wilayah';
        }

        return 'Pengguna';
    }

    public function scopeLabel(): string
    {
        if ($this->isSuperAdmin()) {
            return 'Seluruh Indonesia';
        }

        if ($this->isRegionalAdmin()) {
            return $this->province?->name ?? 'Provinsi Tertentu';
        }

        return '-';
    }
}
