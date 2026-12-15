<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AirQualityStation;
use App\Models\Announcement;
use App\Models\EducationArticle;
use App\Models\Guide;
use App\Models\Hotspot;
use App\Models\NotificationLog;
use App\Models\Province;
use App\Models\SyncLog;
use App\Models\User;
use App\Services\Integrations\IntegrationManagerService;
use Illuminate\Support\Facades\DB;
use Illuminate\View\View;

class DashboardController extends Controller
{
    public function index(IntegrationManagerService $integrationManager): View
    {
        $user = auth()->user();
        $isSuperAdmin = $user?->isSuperAdmin() ?? false;
        $provinceId = $user?->isRegionalAdmin() ? (int) $user->province_id : null;

        return view('admin.dashboard', [
            'isSuperAdmin'        => $isSuperAdmin,
            'assignedProvince'    => $provinceId !== null ? $user->province : null,
            'contentStats'        => $this->contentStats($provinceId),
            'regionStats'         => $this->regionStats($provinceId),
            'adminStats'          => $isSuperAdmin ? [
                'total'          => User::where(function ($q) {
                    $q->whereIn('role', [User::ROLE_SUPER_ADMIN, User::ROLE_LEGACY_ADMIN])
                      ->orWhere(function ($sub) {
                          $sub->where('role', User::ROLE_REGIONAL_ADMIN)->whereNotNull('province_id');
                      });
                })->count(),
                'super_admin'    => User::whereIn('role', [User::ROLE_SUPER_ADMIN, User::ROLE_LEGACY_ADMIN])->count(),
                'regional_admin' => User::where('role', User::ROLE_REGIONAL_ADMIN)->whereNotNull('province_id')->count(),
            ] : null,
            'recentAnnouncements' => $provinceId !== null
                ? Announcement::query()->where('province_id', $provinceId)->orderByDesc('id')->limit(4)->get()
                : collect(),
            'nationalAnnouncements' => $provinceId !== null
                ? Announcement::query()->published()->whereNull('province_id')->orderByDesc('published_at')->limit(3)->get()
                : collect(),
            'recentProvinceNotifications' => $provinceId !== null
                ? NotificationLog::query()->where('province_id', $provinceId)->latestFirst()->limit(4)->get()
                : collect(),
            'integrations'        => $isSuperAdmin ? $integrationManager->getIntegrationStatuses() : [],
            'trendChart'          => $this->hotspotTrendChart($provinceId),
            'recentSyncLogs'   => $isSuperAdmin ? SyncLog::with('user')->latestFirst()->limit(8)->get() : collect(),
            'syncStats'        => $isSuperAdmin ? [
                'total'          => SyncLog::count(),
                'success'        => SyncLog::where('status', SyncLog::STATUS_SUCCESS)->count(),
                'failed'         => SyncLog::whereIn('status', [SyncLog::STATUS_FAILED, SyncLog::STATUS_TIMEOUT])->count(),
                'not_configured' => SyncLog::where('status', SyncLog::STATUS_NOT_CONFIGURED)->count(),
                'last_success_at'=> SyncLog::where('status', SyncLog::STATUS_SUCCESS)->max('completed_at'),
            ] : [],
            'provinceHotspots' => Province::query()
                ->when($provinceId !== null, fn ($q) => $q->where('id', $provinceId))
                ->withCount(['hotspots' => function ($q) {
                    $q->where('detected_at', '>=', now()->subDays(7));
                }])
                ->orderByDesc('hotspots_count')
                ->get(),
        ]);
    }

    private function contentStats(?int $provinceId = null): array
    {
        $activeAnnouncementsQuery = Announcement::where('status', Announcement::STATUS_PUBLISHED)
            ->where('is_active', true);
        $draftAnnouncementsQuery = Announcement::where('status', Announcement::STATUS_DRAFT);

        if ($provinceId !== null) {
            $activeAnnouncementsQuery->where('province_id', $provinceId);
            $draftAnnouncementsQuery->where('province_id', $provinceId);
        }

        return [
            'guides' => [
                'published' => Guide::where('status', Guide::STATUS_PUBLISHED)->count(),
                'draft'     => Guide::where('status', Guide::STATUS_DRAFT)->count(),
            ],
            'education' => [
                'published' => EducationArticle::where('status', EducationArticle::STATUS_PUBLISHED)->count(),
                'draft'     => EducationArticle::where('status', EducationArticle::STATUS_DRAFT)->count(),
            ],
            'announcements' => [
                'active' => $activeAnnouncementsQuery->count(),
                'draft'  => $draftAnnouncementsQuery->count(),
            ],
        ];
    }

    private function regionStats(?int $provinceId = null): array
    {
        $hotspotsQuery = Hotspot::query();
        $stationsQuery = AirQualityStation::where('is_active', true);

        if ($provinceId !== null) {
            $hotspotsQuery->where('province_id', $provinceId);
            $stationsQuery->where('province_id', $provinceId);
        }

        return [
            'provinces'  => $provinceId !== null ? 1 : Province::count(),
            'hotspots'   => [
                'total'  => (clone $hotspotsQuery)->count(),
                'recent' => (clone $hotspotsQuery)->where('detected_at', '>=', now()->subDays(7))->count(),
            ],
            'stations'   => $stationsQuery->count(),
        ];
    }

    private function hotspotTrendChart(?int $provinceId = null): array
    {
        $labels = [];
        $values = [];
        $countsByDate = Hotspot::query()
            ->when($provinceId !== null, fn ($q) => $q->where('province_id', $provinceId))
            ->where('detected_at', '>=', now()->subDays(6)->startOfDay())
            ->select(DB::raw('DATE(detected_at) as tgl'), DB::raw('COUNT(*) as total'))
            ->groupBy('tgl')
            ->pluck('total', 'tgl');

        for ($i = 6; $i >= 0; $i--) {
            $date = now()->subDays($i)->format('Y-m-d');
            $labels[] = now()->subDays($i)->translatedFormat('d M');
            $values[] = (int) ($countsByDate[$date] ?? 0);
        }

        return [
            'labels' => $labels,
            'values' => $values,
        ];
    }
}


