<?php

namespace App\Http\Controllers;

use App\Services\Weather\WindDataService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WindController extends Controller
{
    public function __construct(private WindDataService $windService)
    {
    }

    /**
     * Endpoint JSON medan vektor angin (U, V dalam m/s) untuk animasi streamline peta Indonesia.
     */
    public function indonesia(): JsonResponse
    {
        $result = $this->windService->getIndonesiaGrid();

        if (! $result['available'] || $result['grid'] === null) {
            return response()->json([
                'grid' => null,
                'meta' => [
                    'available' => false,
                    'total' => 0,
                    'updated_at' => null,
                    'source' => $result['source'],
                    'error' => $result['error'] ?? 'Medan angin sementara tidak tersedia.',
                ],
            ], 503);
        }

        $grid = $result['grid'];

        return response()->json([
            'grid' => $grid,
            'meta' => [
                'available' => true,
                'total' => count($grid['u'] ?? []),
                'nx' => $grid['nx'],
                'ny' => $grid['ny'],
                'updated_at' => $result['updated_at'],
                'source' => $result['source'],
                'unit' => 'm/s',
            ],
        ]);
    }

    /**
     * Endpoint JSON kecepatan dan arah angin untuk satu titik koordinat (stasiun ISPU / hotspot).
     */
    public function point(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
            'label' => ['nullable', 'string', 'max:120'],
        ]);

        $result = $this->windService->getPointWind(
            (float) $validated['lat'],
            (float) $validated['lng'],
            $validated['label'] ?? null
        );

        if (! $result['available'] || $result['data'] === null) {
            return response()->json([
                'data' => null,
                'meta' => [
                    'available' => false,
                    'source' => $result['source'],
                    'error' => $result['error'] ?? 'Data angin titik ini sementara tidak tersedia.',
                ],
            ], 503);
        }

        return response()->json([
            'data' => $result['data'],
            'meta' => [
                'available' => true,
                'source' => $result['source'],
                'unit' => 'km/jam',
            ],
        ]);
    }
}
