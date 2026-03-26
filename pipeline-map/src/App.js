import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, FeatureGroup, useMap } from 'react-leaflet';
import { EditControl } from "react-leaflet-draw";
import { Factory, Loader2, Navigation, Zap, Droplets, Flame } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw/dist/leaflet.draw.css';

// Fix Leaflet icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function MapController({ center }) {
  const map = useMap();
  useEffect(() => { 
    map.panTo(center); 
    map.invalidateSize();
  }, [center, map]);
  return null;
}

function App() {
  const [searchPoint, setSearchPoint] = useState([32.338, -102.551]);
  const [utilities, setUtilities] = useState([]); 
  const [utilityType, setUtilityType] = useState('gas'); // 'gas', 'electric', or 'water'
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const featureGroupRef = useRef();

  // Configuration for UI elements based on utility type
  const utilityConfig = {
    gas: { color: '#1d13a9', icon: <Flame size={18} />, label: 'Natural Gas', path: 'gas' },
    electric: { color: '#f59e0b', icon: <Zap size={18} />, label: 'Electricity', path: 'electric' },
    water: { color: '#0ea5e9', icon: <Droplets size={18} />, label: 'Water Systems', path: 'water' }
  };

  const fetchUtilities = (lat, lon, type) => {
    setLoading(true);
    setSelectedItem(null);
    
    // Dynamically build the URL based on the dropdown selection
    const endpoint = `http://localhost:8000/api/v1/${utilityConfig[type].path}/?lat=${lat}&lon=${lon}`;

    fetch(endpoint)
      .then(res => res.json())
      .then(data => {
        setUtilities(Array.isArray(data) ? data : []);
      })
      .catch(err => {
        console.error("Fetch Error:", err);
        setUtilities([]); 
      })
      .finally(() => setLoading(false));
  };

  // Trigger fetch when point OR utility type changes
  useEffect(() => {
    fetchUtilities(searchPoint[0], searchPoint[1], utilityType);
  }, [searchPoint, utilityType]);

  const _onCreated = (e) => {
    const { layerType, layer } = e;
    if (featureGroupRef.current) featureGroupRef.current.clearLayers();

    let newLat, newLon;
    if (layerType === 'marker') {
      const { lat, lng } = layer.getLatLng();
      newLat = lat; newLon = lng;
    } else {
      const center = layer.getBounds().getCenter();
      newLat = center.lat; newLon = center.lng;
    }

    if (newLat && newLon) {
      setSearchPoint([newLat, newLon]);
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'Inter, sans-serif', backgroundColor: '#f8fafc' }}>
      
      {/* SIDEBAR */}
      <div style={{ width: '400px', padding: '24px', borderRight: '1px solid #e2e8f0', overflowY: 'auto', backgroundColor: '#fff', zIndex: 1000 }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#1e293b', marginBottom: '30px' }}>
          <Factory color="#2563eb" /> Atelic Map OS
        </h2>

        {/* UTILITY SELECTOR */}
        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold', color: '#64748b', marginBottom: '8px', textTransform: 'uppercase' }}>
            Infrastructure Type
          </label>
          <select 
            value={utilityType}
            onChange={(e) => setUtilityType(e.target.value)}
            style={{ 
              width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', 
              fontSize: '14px', outline: 'none', cursor: 'pointer', backgroundColor: '#fff' 
            }}
          >
            <option value="gas">🔥 Natural Gas</option>
            <option value="electric">⚡ Electricity Grid</option>
            <option value="water">💧 Water Boundaries</option>
          </select>
        </div>

        <hr style={{ border: '0', borderTop: '1px solid #f1f5f9', marginBottom: '20px' }} />
        
        {/* LOADING STATE */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 0', color: '#64748b' }}>
            <Loader2 className="animate-spin" size={32} color="#2563eb" />
            <p style={{ marginTop: '12px', fontSize: '14px' }}>Querying {utilityConfig[utilityType].label} data...</p>
          </div>
        ) : (
          <div style={{ marginTop: '10px' }}>
            <p style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '15px' }}>
              Found {utilities.length} assets near analysis point
            </p>
            
            {Array.isArray(utilities) && utilities.length > 0 ? (
              utilities.map((item, idx) => (
                <div 
                  key={idx} 
                  onClick={() => setSelectedItem(item)}
                  style={{
                    padding: '16px', marginBottom: '12px', cursor: 'pointer', borderRadius: '12px',
                    backgroundColor: selectedItem === item ? '#f0f9ff' : '#fff',
                    border: selectedItem === item ? `2px solid ${utilityConfig[utilityType].color}` : '1px solid #e2e8f0',
                    boxShadow: selectedItem === item ? '0 4px 6px -1px rgb(0 0 0 / 0.1)' : 'none',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ fontWeight: '600', color: '#1e293b', fontSize: '14px' }}>{item.operator}</div>
                    {utilityConfig[utilityType].icon}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '8px', fontSize: '12px', color: '#64748b' }}>
                    <Navigation size={12} /> {item.distance_m}m away
                  </div>
                </div>
              ))
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8' }}>
                <p>No {utilityConfig[utilityType].label} infrastructure detected in this 30km radius.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* MAP */}
      <div style={{ flex: 1, position: 'relative' }}>
        <MapContainer center={searchPoint} zoom={11} style={{ height: '100%', width: '100%' }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapController center={searchPoint} />
          
          <FeatureGroup ref={featureGroupRef}>
            <EditControl 
              position="topright" 
              onCreated={_onCreated} 
              draw={{ 
                circle: false, polyline: false, circlemarker: false, 
                rectangle: true, marker: true, polygon: true 
              }} 
            />
          </FeatureGroup>

          <Marker position={searchPoint}><Popup>Origin</Popup></Marker>

          {Array.isArray(utilities) && utilities.map((item, idx) => (
            <Polyline 
              key={`${utilityType}-${idx}`} 
              positions={item.coordinates[0]} 
              pathOptions={{ 
                color: selectedItem === item ? '#000' : utilityConfig[utilityType].color, 
                weight: selectedItem === item ? 6 : 4,
                opacity: selectedItem === item ? 1 : 0.7
              }}
              eventHandlers={{ click: () => setSelectedItem(item) }}
            >
              <Popup>
                <div style={{ padding: '5px' }}>
                  <strong style={{ fontSize: '14px' }}>{item.operator}</strong><br/>
                  <span style={{ color: '#64748b' }}>{item.type}</span>
                </div>
              </Popup>
            </Polyline>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}

export default App;