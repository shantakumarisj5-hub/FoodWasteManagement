// src/components/routes/LiveMapTracker.jsx
import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet default marker icon issue in Vite/Webpack
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Helper component to recenter map when coordinates change
function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat && lng) {
      map.setView([lat, lng], map.getZoom());
    }
  }, [lat, lng, map]);
  return null;
}

export default function LiveMapTracker({ 
  restaurantLat, 
  restaurantLng, 
  restaurantName = "Restaurant", 
  ngoLat, 
  ngoLng, 
  ngoName = "NGO" 
}) {
  const defaultCenter = [14.4644, 75.9218]; // Default fallback (e.g., Davanagere center)
  
  const centerLat = restaurantLat || defaultCenter[0];
  const centerLng = restaurantLng || defaultCenter[1];

  return (
    <div className="w-full h-64 rounded-2xl overflow-hidden border border-slate-200 shadow-inner relative z-0">
      <MapContainer 
        center={[centerLat, centerLng]} 
        zoom={14} 
        style={{ width: '100%', height: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Restaurant Marker */}
        {restaurantLat && restaurantLng && (
          <Marker position={[restaurantLat, restaurantLng]}>
            <Popup>
              <strong>🍽️ {restaurantName}</strong> <br /> Surplus Food Pickup Point
            </Popup>
          </Marker>
        )}

        {/* NGO Real-time Live Marker */}
        {ngoLat && ngoLng && (
          <Marker position={[ngoLat, ngoLng]}>
            <Popup>
              <strong>{ngoName ? `🚚 ${ngoName}` : '🚚 NGO Live Location'}</strong>
            </Popup>
          </Marker>
        )}

        <RecenterMap lat={centerLat} lng={centerLng} />
      </MapContainer>
    </div>
  );
}