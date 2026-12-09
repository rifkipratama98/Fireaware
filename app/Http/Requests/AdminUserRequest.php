<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AdminUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->isSuperAdmin();
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $target = $this->route('user');
        $targetId = $target instanceof User ? $target->id : $target;

        return [
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'email' => [
                'required',
                'string',
                'email',
                'max:160',
                Rule::unique('users', 'email')->ignore($targetId),
            ],
            'role' => ['required', Rule::in([User::ROLE_SUPER_ADMIN, User::ROLE_REGIONAL_ADMIN])],
            'province_id' => [
                'nullable',
                Rule::requiredIf(fn () => $this->input('role') === User::ROLE_REGIONAL_ADMIN),
                'exists:provinces,id',
            ],
            'password' => $this->isMethod('POST')
                ? ['required', 'string', 'min:8', 'confirmed']
                : ['nullable', 'string', 'min:8', 'confirmed'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama lengkap admin wajib diisi.',
            'name.min' => 'Nama admin minimal 3 karakter.',
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'email.unique' => 'Email ini sudah terdaftar pada akun admin lain.',
            'role.required' => 'Peran admin wajib dipilih.',
            'role.in' => 'Peran admin harus berupa Super Admin atau Admin Wilayah.',
            'province_id.required_if' => 'Provinsi tugas wajib dipilih untuk Admin Wilayah.',
            'province_id.exists' => 'Provinsi yang dipilih tidak terdaftar di sistem.',
            'password.required' => 'Kata sandi wajib diisi saat membuat akun baru.',
            'password.min' => 'Kata sandi minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak sesuai.',
        ];
    }
}
