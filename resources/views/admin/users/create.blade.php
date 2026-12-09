@extends('layouts.admin')

@section('title', 'Tambah Akun Admin Baru - Admin FireAware')
@section('page_title', 'Tambah Akun Admin')

@section('content')
    <div class="mb-4">
        <a href="{{ route('admin.users.index') }}" class="text-decoration-none small text-secondary fw-semibold">
            <i class="bi bi-arrow-left me-1" aria-hidden="true"></i> Kembali ke Daftar Akun Admin
        </a>
        <h1 class="h4 mt-2 mb-1 fw-semibold">Tambah Akun Pengelola Admin</h1>
        <p class="text-secondary-soft mb-0">
            Daftarkan akun Super Admin baru atau Admin Wilayah untuk salah satu provinsi di Indonesia.
        </p>
    </div>

    <form id="adminUserForm" action="{{ route('admin.users.store') }}" method="POST">
        @csrf
        @include('admin.users._form', ['isEdit' => false])
    </form>
@endsection
