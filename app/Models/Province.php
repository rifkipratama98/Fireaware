<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Province extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'slug', 'code', 'center_lat', 'center_lng'];

    public function hotspots(): HasMany
    {
        return $this->hasMany(Hotspot::class);
    }

    public function airQualityStations(): HasMany
    {
        return $this->hasMany(AirQualityStation::class);
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }
}
