<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AirQualityStation;
use App\Models\Announcement;
use App\Models\Province;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\View\View;

class RegionController extends Controller
{
    /**
     * Tampilkan data wilayah 5 provinsi di Kalimantan beserta ringkasan metrik.
     */
    public function index(): View
    {
        $user = auth()->user();
        $isRegionalAdmin = $user?->isRegionalAdmin() ?? false;
        $assignedProvinceId = $isRegionalAdmin ? (int) $user->province_id : null;

        $provinces = Province::query()
            ->when($isRegionalAdmin, fn ($q) => $q->where('id', $assignedProvinceId))
            ->withCount([
                'hotspots as hotspots_7d_count' => fn ($q) => $q->where('detected_at', '>=', now()->subDays(7)),
                'hotspots as hotspots_total_count',
            ])
            ->orderBy('name')
            ->get();

        // Ambil jumlah stasiun per provinsi
        $stationCounts = AirQualityStation::query()
            ->selectRaw('province_id, COUNT(*) as total')
            ->when($isRegionalAdmin, fn ($q) => $q->where('province_id', $assignedProvinceId))
            ->where('is_active', true)
            ->groupBy('province_id')
            ->pluck('total', 'province_id');

        // Ambil jumlah pengumuman aktif per provinsi
        $announcementCounts = Announcement::query()
            ->selectRaw('province_id, COUNT(*) as total')
            ->when($isRegionalAdmin, fn ($q) => $q->where('province_id', $assignedProvinceId))
            ->where('is_active', true)
            ->whereNotNull('province_id')
            ->groupBy('province_id')
            ->pluck('total', 'province_id');

        $provinces->transform(function ($prov) use ($stationCounts, $announcementCounts) {
            $prov->stations_count = $stationCounts->get($prov->id, 0);
            $prov->active_announcements_count = $announcementCounts->get($prov->id, 0);
            return $prov;
        });

        $totals = [
            'provinces'     => $provinces->count(),
            'hotspots_7d'   => $provinces->sum('hotspots_7d_count'),
            'hotspots_total'=> $provinces->sum('hotspots_total_count'),
            'stations'      => $stationCounts->sum(),
            'announcements' => $announcementCounts->sum(),
        ];

        return view('admin.regions.index', compact('provinces', 'totals', 'isRegionalAdmin'));
    }

    /**
     * Simpan data wilayah baru.
     */
    public function store(Request $request): RedirectResponse
    {
        if (! auth()->user()?->isSuperAdmin()) {
            abort(403, 'Hanya Super Admin yang dapat menambahkan wilayah baru.');
        }

        $validated = $request->validate([
            'name'       => ['required', 'string', 'max:100', 'unique:provinces,name'],
            'slug'       => ['nullable', 'string', 'max:100', 'unique:provinces,slug'],
            'code'       => ['nullable', 'string', 'max:10'],
            'center_lat' => ['nullable', 'required_with:center_lng', 'numeric', 'between:-11.5,7.0'],
            'center_lng' => ['nullable', 'required_with:center_lat', 'numeric', 'between:94.0,142.0'],
        ], [
            'center_lat.required_with' => 'Latitude dan Longitude wilayah harus diisi berpasangan.',
            'center_lng.required_with' => 'Latitude dan Longitude wilayah harus diisi berpasangan.',
            'center_lat.between' => 'Koordinat Latitude harus berada dalam cakupan wilayah Indonesia (-11.5 s/d 7.0).',
            'center_lng.between' => 'Koordinat Longitude harus berada dalam cakupan wilayah Indonesia (94.0 s/d 142.0).',
        ]);

        if (empty($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['name']);
        } else {
            $validated['slug'] = Str::slug($validated['slug']);
        }

        $baseSlug = $validated['slug'] ?: 'wilayah';
        $slug = $baseSlug;
        $counter = 1;
        while (Province::where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }
        $validated['slug'] = $slug;

        Province::create($validated);

        return redirect()->route('admin.regions.index')
            ->with('success', 'Wilayah <strong>' . e($validated['name']) . '</strong> berhasil ditambahkan ke sistem.');
    }

    /**
     * Perbarui koordinat dan metadata wilayah.
     */
    public function update(Request $request, Province $province): RedirectResponse
    {
        $user = auth()->user();

        if (! $user || ! $user->canManageProvince((int) $province->id)) {
            abort(403, 'Anda hanya dapat memperbarui data provinsi wilayah Anda sendiri.');
        }

        if ($user->isSuperAdmin()) {
            $validated = $request->validate([
                'name'       => ['required', 'string', 'max:100', 'unique:provinces,name,' . $province->id],
                'code'       => ['nullable', 'string', 'max:10'],
                'center_lat' => ['nullable', 'required_with:center_lng', 'numeric', 'between:-11.5,7.0'],
                'center_lng' => ['nullable', 'required_with:center_lat', 'numeric', 'between:94.0,142.0'],
            ], [
                'center_lat.required_with' => 'Latitude dan Longitude wilayah harus diisi berpasangan.',
                'center_lng.required_with' => 'Latitude dan Longitude wilayah harus diisi berpasangan.',
                'center_lat.between' => 'Koordinat Latitude harus berada dalam cakupan wilayah Indonesia (-11.5 s/d 7.0).',
                'center_lng.between' => 'Koordinat Longitude harus berada dalam cakupan wilayah Indonesia (94.0 s/d 142.0).',
            ]);
        } else {
            $validated = $request->validate([
                'center_lat' => ['nullable', 'required_with:center_lng', 'numeric', 'between:-11.5,7.0'],
                'center_lng' => ['nullable', 'required_with:center_lat', 'numeric', 'between:94.0,142.0'],
            ], [
                'center_lat.required_with' => 'Latitude dan Longitude wilayah harus diisi berpasangan.',
                'center_lng.required_with' => 'Latitude dan Longitude wilayah harus diisi berpasangan.',
                'center_lat.between' => 'Koordinat Latitude harus berada dalam cakupan wilayah Indonesia (-11.5 s/d 7.0).',
                'center_lng.between' => 'Koordinat Longitude harus berada dalam cakupan wilayah Indonesia (94.0 s/d 142.0).',
            ]);
        }

        $province->update($validated);

        return redirect()->route('admin.regions.index')
            ->with('success', 'Data koordinat dan informasi wilayah <strong>' . e($province->name) . '</strong> berhasil diperbarui.');
    }
}

