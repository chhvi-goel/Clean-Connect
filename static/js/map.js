// Global map variable
let appMap = null;
let markers = [];
let heatmapLayer = null;

function initMap() {
    if(appMap) return; // Already initialized

    appMap = L.map('leaflet-map').setView([40.7128, -74.0060], 12); // Default to NYC for demo

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> contributors',
        subdomains: 'abcd',
        maxZoom: 19
    }).addTo(appMap);

    fetchReportsForMap();
}

function fetchReportsForMap() {
    fetch('http://127.0.0.1:5000/api/reports')
        .then(res => res.json())
        .then(data => {
            // Clear existing markers
            markers.forEach(m => appMap.removeLayer(m));
            markers = [];

            data.forEach(report => {
                let color = '#3498db'; // Default
                if(report.severity === 'high') color = '#e74c3c';
                else if(report.severity === 'medium') color = '#f1c40f';

                // Create a custom marker icon
                const markerHtmlStyles = `
                    background-color: ${color};
                    width: 1.5rem;
                    height: 1.5rem;
                    display: block;
                    left: -0.75rem;
                    top: -0.75rem;
                    position: relative;
                    border-radius: 50%;
                    border: 2px solid #FFFFFF;
                    box-shadow: 0 0 10px ${color};
                `;

                const icon = L.divIcon({
                    className: "custom-pin",
                    iconAnchor: [0, 0],
                    labelAnchor: [0, 0],
                    popupAnchor: [0, 0],
                    html: `<span style="${markerHtmlStyles}" />`
                });

                const marker = L.marker([report.lat, report.lng], {icon: icon}).addTo(appMap);
                marker.bindPopup(`<b>Type:</b> ${report.waste_type}<br><b>Severity:</b> ${report.severity}`);
                markers.push(marker);
            });
        });
}

// Setup map when tab is opened
document.querySelector('[data-tab="map"]').addEventListener('click', () => {
    setTimeout(() => {
        initMap();
        if(appMap) appMap.invalidateSize();
    }, 100);
});
