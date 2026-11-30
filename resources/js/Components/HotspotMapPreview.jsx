import React from 'react';
import UnifiedIndonesiaMap from '@/Components/UnifiedIndonesiaMap';

export function HotspotMapPreview({
    hotspots = [],
    stations = null,
    activeProvince = null,
    className,
}) {
    return (
        <UnifiedIndonesiaMap
            initialHotspots={hotspots}
            initialStations={stations}
            activeProvince={activeProvince}
            defaultActiveLayers={{
                fires: true,
                aqi: true,
                wind: true,
                heatmap: true,
                shelters: false,
                indoor: false,
            }}
            heightClass={className || 'h-[400px] sm:h-[460px]'}
        />
    );
}


