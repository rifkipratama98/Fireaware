@extends('layouts.admin')

@section('title', 'Edit Akun Admin: ' . $targetUser->name . ' - Admin FireAware')
@section('page_title', 'Edit Akun Admin')

@section('content')
    <div class="mb-4">
        <a href="{{ route('admin.users.index') }}" class="text-decoration-none small text-secondary fw-semibold">
            <i class="bi bi-arrow-left me-1" aria-hidden="true"></i> Kembali ke Daftar Akun Admin
        </a>
        <h1 class="h4 mt-2 mb-1 fw-semibold">Edit Akun Pengelola: {{ $targetUser->name }}</h1>
        <p class="text-secondary-soft mb-0">
            Perbarui identitas, peran akses, provinsi wilayah tugas, atau kata sandi akun admin.
        </p>
    </div>

    <form id="adminUserForm" action="{{ route('admin.users.update', $targetUser) }}" method="POST">
        @csrf
        @method('PUT')
        @include('admin.users._form', ['isEdit' => true])
    </form>
@endsection
