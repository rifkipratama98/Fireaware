<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('air_quality_readings', function (Blueprint $table) {
            $table->string('critical_pollutant', 30)->nullable()->after('aqi_category');
            $table->decimal('value', 8, 2)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('air_quality_readings', function (Blueprint $table) {
            $table->dropColumn('critical_pollutant');
            $table->decimal('value', 8, 2)->nullable(false)->change();
        });
    }
};
