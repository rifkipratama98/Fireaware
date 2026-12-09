<?php

namespace App\Http\Controllers;

use App\Models\NotificationLog;
use App\Services\Notifications\NotificationDispatcherService;
use Illuminate\Http\JsonResponse;

class NotificationController extends Controller
{
    public function __construct(
        private readonly NotificationDispatcherService $dispatcher
    ) {
    }

    /**
     * Endpoint JSON publik untuk feed notifikasi peramban masyarakat (tanpa login).
     */
    public function activePublicAlerts(): JsonResponse
    {
        $alerts = $this->dispatcher->getActivePublicAlerts(5);

        return response()->json([
            'status' => 'ok',
            'count' => $alerts->count(),
            'data' => $alerts->map(fn (NotificationLog $log) => [
                'id' => $log->id,
                'title' => $log->title,
                'message' => $log->message,
                'category' => $log->category,
                'level' => $log->level,
                'province' => $log->province?->name ?? 'Seluruh Indonesia',
                'sent_at' => $log->sent_at?->diffForHumans() ?? 'Baru saja',
            ]),
        ]);
    }
}
