<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'openaq' => [
        'key' => env('OPENAQ_API_KEY'),
        'url' => env('OPENAQ_API_URL', 'https://api.openaq.org/v3'),
    ],

    'ispu' => [
        'url' => env('KLHK_ISPU_API_URL', 'https://ispu.kemenlh.go.id/apiweb'),
        'token' => env('KLHK_ISPU_TOKEN'),
    ],

    'firms' => [
        'map_key' => env('FIRMS_MAP_KEY'),
        'url' => env('FIRMS_BASE_URL', 'https://firms.modaps.eosdis.nasa.gov/api/area/csv'),
        'source' => env('FIRMS_SOURCE', 'VIIRS_SNPP_NRT'),
        'area' => env('FIRMS_AREA', '94.0,-11.5,142.0,7.0'),
        'day_range' => (int) env('FIRMS_DAY_RANGE', 1),
    ],

    'bmkg' => [
        'karhutla_url' => env('BMKG_KARHUTLA_URL'),
        'warning_url' => env('BMKG_WARNING_URL'),
    ],

    'open_meteo' => [
        'url' => env('OPEN_METEO_URL', 'https://api.open-meteo.com/v1/forecast'),
        'cache_ttl' => (int) env('OPEN_METEO_CACHE_TTL', 1800),
    ],

    'open_meteo_air_quality' => [
        'url' => env('OPEN_METEO_AIR_QUALITY_URL', 'https://air-quality-api.open-meteo.com/v1/air-quality'),
        'cache_ttl' => (int) env('OPEN_METEO_AIR_QUALITY_CACHE_TTL', 1800),
    ],

    'reverse_geocoding' => [
        'url' => env('REVERSE_GEOCODING_URL', 'https://nominatim.openstreetmap.org/reverse'),
        'user_agent' => env('REVERSE_GEOCODING_USER_AGENT', 'FireAwareIndonesia/1.0 (+https://fireaware.id)'),
        'cache_ttl' => (int) env('REVERSE_GEOCODING_CACHE_TTL', 86400),
    ],

    'demo_login' => [
        'enabled' => (bool) env('APP_DEMO_LOGIN', true),
        'super_admin' => [
            'email' => env('DEMO_SUPER_ADMIN_EMAIL', 'superadmin.demo@fireaware.id'),
            'password' => env('DEMO_SUPER_ADMIN_PASSWORD', 'FireAwareDemo123!'),
        ],
        'regional_admin' => [
            'email' => env('DEMO_REGIONAL_ADMIN_EMAIL', 'wilayah.demo@fireaware.id'),
            'password' => env('DEMO_REGIONAL_ADMIN_PASSWORD', 'FireAwareDemo123!'),
            'province_slug' => env('DEMO_REGIONAL_ADMIN_PROVINCE', 'kalimantan-tengah'),
        ],
    ],

];
