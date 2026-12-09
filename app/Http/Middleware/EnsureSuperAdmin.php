<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureSuperAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! Auth::check()) {
            return redirect()->route('admin.login')
                ->with('status', 'Silakan masuk untuk mengakses halaman admin.');
        }

        if (! Auth::user()->isSuperAdmin()) {
            abort(403, 'Akses ditolak. Fitur ini hanya tersedia untuk Super Admin.');
        }

        return $next($request);
    }
}
