<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\AnnouncementRequest;
use App\Models\Announcement;
use App\Models\Province;
use App\Services\Notifications\NotificationDispatcherService;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AnnouncementController extends Controller
{
    public function __construct(
        private readonly ?NotificationDispatcherService $dispatcher = null
    ) {
    }
    /**
     * Tampilkan daftar pengumuman di panel admin.
     */
    public function index(Request $request): View
    {
        $user = auth()->user();
        $isRegionalAdmin = $user?->isRegionalAdmin() ?? false;
        $provinceFilter = $isRegionalAdmin ? (string) $user->province_id : (string) $request->query('provinsi_id', '');
        $level = $request->query('level');
        $status = trim((string) $request->query('status', ''));
        $search = trim((string) $request->query('q', ''));

        $query = Announcement::query()->with('province');

        if (! $isRegionalAdmin && $provinceFilter === 'nasional') {
            $query->whereNull('province_id');
        } elseif ($provinceFilter !== '' && ctype_digit($provinceFilter)) {
            $query->where('province_id', (int) $provinceFilter);
        }

        if ($level && array_key_exists((int) $level, Announcement::LEVELS)) {
            $query->where('level', (int) $level);
        }

        if ($status !== '' && in_array($status, [Announcement::STATUS_PUBLISHED, Announcement::STATUS_DRAFT], true)) {
            $query->where('status', $status);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('source_name', 'like', "%{$search}%")
                  ->orWhere('summary', 'like', "%{$search}%")
                  ->orWhere('body', 'like', "%{$search}%");
            });
        }

        $announcements = $query->orderByDesc('id')->paginate(12)->withQueryString();
        $provinces = Province::query()
            ->when($isRegionalAdmin, fn ($q) => $q->where('id', (int) $user->province_id))
            ->orderBy('name')
            ->get();

        $statsQuery = Announcement::query()
            ->when($isRegionalAdmin, fn ($q) => $q->where('province_id', (int) $user->province_id));

        $stats = [
            'total' => (clone $statsQuery)->count(),
            'published' => (clone $statsQuery)->where('status', Announcement::STATUS_PUBLISHED)->count(),
            'draft' => (clone $statsQuery)->where('status', Announcement::STATUS_DRAFT)->count(),
        ];

        return view('admin.announcements.index', [
            'announcements' => $announcements,
            'provinces' => $provinces,
            'levels' => Announcement::LEVELS,
            'stats' => $stats,
            'filterProvince' => $provinceFilter,
            'filterLevel' => $level,
            'filterStatus' => $status,
            'search' => $search,
            'isRegionalAdmin' => $isRegionalAdmin,
        ]);
    }

    /**
     * Formulir tambah pengumuman baru.
     */
    public function create(): View
    {
        $user = auth()->user();
        $isRegionalAdmin = $user?->isRegionalAdmin() ?? false;

        $announcement = new Announcement([
            'status' => Announcement::STATUS_PUBLISHED,
            'level' => Announcement::LEVEL_INFO,
            'province_id' => $isRegionalAdmin ? (int) $user->province_id : null,
            'is_demo' => false,
            'published_at' => now(),
        ]);

        return view('admin.announcements.create', [
            'announcement' => $announcement,
            'provinces' => Province::query()
                ->when($isRegionalAdmin, fn ($q) => $q->where('id', (int) $user->province_id))
                ->orderBy('name')
                ->get(),
            'levels' => Announcement::LEVELS,
            'isEdit' => false,
            'isRegionalAdmin' => $isRegionalAdmin,
            'assignedProvince' => $isRegionalAdmin ? $user->province : null,
        ]);
    }

    /**
     * Simpan pengumuman baru ke basis data.
     */
    public function store(AnnouncementRequest $request): RedirectResponse
    {
        $user = auth()->user();
        $validated = $request->validated();

        if ($user?->isRegionalAdmin()) {
            $validated['province_id'] = (int) $user->province_id;
        }

        if (empty($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['title']);
        } else {
            $validated['slug'] = Str::slug($validated['slug']);
        }

        if (empty($validated['slug'])) {
            $validated['slug'] = 'pengumuman';
        }

        $baseSlug = $validated['slug'];
        $counter = 1;
        while (Announcement::where('slug', $validated['slug'])->exists()) {
            $validated['slug'] = "{$baseSlug}-{$counter}";
            $counter++;
        }

        $validated['is_demo'] = $request->boolean('is_demo');
        $validated['is_active'] = ($validated['status'] === Announcement::STATUS_PUBLISHED);

        $announcement = Announcement::create($validated);

        if (! $request->boolean('skip_notification')) {
            $this->dispatchAnnouncementAlertIfEligible($announcement);
        }

        return redirect()->route('admin.announcements.index')
            ->with('success', 'Pengumuman "' . e($announcement->title) . '" berhasil ditambahkan.');
    }

    /**
     * Tampilkan rincian pengumuman untuk ditinjau admin.
     */
    public function show(Announcement $announcement): View
    {
        $this->authorizeAnnouncementAccess($announcement);
        $announcement->load('province');

        return view('admin.announcements.show', [
            'announcement' => $announcement,
            'levels' => Announcement::LEVELS,
            'isRegionalAdmin' => auth()->user()?->isRegionalAdmin() ?? false,
        ]);
    }

    /**
     * Formulir edit pengumuman.
     */
    public function edit(Announcement $announcement): View
    {
        $this->authorizeAnnouncementAccess($announcement);
        $user = auth()->user();
        $isRegionalAdmin = $user?->isRegionalAdmin() ?? false;

        return view('admin.announcements.edit', [
            'announcement' => $announcement,
            'provinces' => Province::query()
                ->when($isRegionalAdmin, fn ($q) => $q->where('id', (int) $user->province_id))
                ->orderBy('name')
                ->get(),
            'levels' => Announcement::LEVELS,
            'isEdit' => true,
            'isRegionalAdmin' => $isRegionalAdmin,
            'assignedProvince' => $isRegionalAdmin ? $user->province : null,
        ]);
    }

    /**
     * Perbarui data pengumuman.
     */
    public function update(AnnouncementRequest $request, Announcement $announcement): RedirectResponse
    {
        $this->authorizeAnnouncementAccess($announcement);
        $user = auth()->user();
        $validated = $request->validated();

        if ($user?->isRegionalAdmin()) {
            $validated['province_id'] = (int) $user->province_id;
        }

        if (empty($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['title']);
        } else {
            $validated['slug'] = Str::slug($validated['slug']);
        }

        if (empty($validated['slug'])) {
            $validated['slug'] = 'pengumuman';
        }

        $baseSlug = $validated['slug'];
        $counter = 1;
        while (Announcement::where('slug', $validated['slug'])->where('id', '!=', $announcement->id)->exists()) {
            $validated['slug'] = "{$baseSlug}-{$counter}";
            $counter++;
        }

        $validated['is_demo'] = $request->boolean('is_demo');
        $validated['is_active'] = ($validated['status'] === Announcement::STATUS_PUBLISHED);

        $wasPublished = $announcement->isPublished();
        $wasDemo = (bool) $announcement->is_demo;
        $previousLevel = (int) $announcement->level;
        $announcement->update($validated);

        $escalated = $wasPublished && ((int) $announcement->level > $previousLevel || ($wasDemo && ! $announcement->is_demo));
        if (! $request->boolean('skip_notification') && (! $wasPublished || $escalated)) {
            $this->dispatchAnnouncementAlertIfEligible($announcement);
        }

        return redirect()->route('admin.announcements.index')
            ->with('success', 'Pengumuman "' . e($announcement->title) . '" berhasil diperbarui.');
    }

    private function dispatchAnnouncementAlertIfEligible(Announcement $announcement): void
    {
        if ($announcement->is_demo || ! $announcement->isPublished()) {
            return;
        }

        if ($announcement->published_at !== null && $announcement->published_at->isFuture()) {
            return;
        }

        $alertLevel = match ((int) $announcement->level) {
            Announcement::LEVEL_DARURAT => 'danger',
            Announcement::LEVEL_WASPADA => 'warning',
            default => 'info',
        };

        $dispatcher = $this->dispatcher ?? app(NotificationDispatcherService::class);
        $dispatcher->dispatchAlert(
            category: 'announcement',
            title: $announcement->title,
            message: $announcement->excerpt(200),
            level: $alertLevel,
            provinceId: $announcement->province_id ? (int) $announcement->province_id : null,
            metadata: ['level' => (int) $announcement->level, 'announcement_id' => $announcement->id]
        );
    }

    /**
     * Hapus pengumuman dari basis data.
     */
    public function destroy(Announcement $announcement): RedirectResponse
    {
        $this->authorizeAnnouncementAccess($announcement);
        $title = $announcement->title;
        $announcement->delete();

        return redirect()->route('admin.announcements.index')
            ->with('success', 'Pengumuman <strong>"' . e($title) . '"</strong> telah berhasil dihapus.');
    }

    private function authorizeAnnouncementAccess(Announcement $announcement): void
    {
        $user = auth()->user();
        $provinceId = $announcement->province_id ? (int) $announcement->province_id : null;

        if (! $user || ! $user->canManageProvince($provinceId)) {
            abort(403, 'Anda hanya dapat mengelola pengumuman untuk provinsi wilayah Anda.');
        }
    }
}
