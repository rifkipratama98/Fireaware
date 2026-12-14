<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Tambahkan kolom tautan dan judul video panduan YouTube pada tabel guides.
     */
    public function up(): void
    {
        Schema::table('guides', function (Blueprint $table) {
            $table->string('video_url', 255)->nullable()->after('source_notes');
            $table->string('video_title', 200)->nullable()->after('video_url');
        });
    }

    /**
     * Hapus kolom video panduan dari tabel guides.
     */
    public function down(): void
    {
        Schema::table('guides', function (Blueprint $table) {
            $table->dropColumn(['video_url', 'video_title']);
        });
    }
};
