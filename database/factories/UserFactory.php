<?php

namespace Database\Factories;

use App\Models\Province;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'role' => User::ROLE_USER,
            'province_id' => null,
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
        ];
    }

    public function superAdmin(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => User::ROLE_SUPER_ADMIN,
            'province_id' => null,
        ]);
    }

    public function regionalAdmin(?Province $province = null): static
    {
        return $this->state(function (array $attributes) use ($province) {
            $provId = $province?->id ?? Province::query()->value('id');

            if ($provId === null) {
                $slug = 'kalimantan-barat-' . Str::lower(Str::random(6));
                $provId = Province::create([
                    'name' => 'Provinsi ' . Str::upper(Str::random(5)),
                    'slug' => $slug,
                    'code' => 'PROV',
                    'center_lat' => -0.5,
                    'center_lng' => 113.0,
                ])->id;
            }

            return [
                'role' => User::ROLE_REGIONAL_ADMIN,
                'province_id' => $provId,
            ];
        });
    }

    /**
     * Indicate that the model's email address should be unverified.
     */
    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }
}
