import React, { useState, useEffect, useRef } from 'react';
import { 
  MapContainer, 
  TileLayer, 
  Polyline, 
  Marker, 
  Popup, 
  FeatureGroup, 
  Tooltip, 
  useMap 
} from 'react-leaflet';
import { EditControl } from "react-leaflet-draw";
import { Factory, Info, Loader2, Navigation, Trash2 } from 'lucide-react';

// Leaflet Assets
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw/dist/leaflet.draw.css';
import L from 'leaflet';

// CSS Fix to clean up the default Leaflet tooltip style
const tooltipCSS = `
  .leaflet-tooltip-top:before { border-top-color: transparent !important; }
  .leaflet-tooltip { 
    background: transparent !important; 
    border: none !important; 
    box-shadow: none !important; 
    pointer-events: none !important;
  }
`;

// Fix for default Leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Component to handle smooth map panning
function MapController({ center }) {
  const map = useMap();
  useEffect(() => {
    map.panTo(center);
  }, [center, map]);
  return null;
}

function App() {
  const [searchPoint, setSearchPoint] = useState([32.338442, -102.551278]);
  const [pipelines, setPipelines] = useState([]);
  const [selectedPipe, setSelectedPipe] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const featureGroupRef = useRef();

  const fetchPipelines = (lat, lon) => {
    setLoading(true);
    setSelectedPipe(null); 
    fetch(`http://localhost:8000/api/pipelines?lat=${lat}&lon=${lon}`)
      .then((res) => res.json())
      .then((data) => {
        setPipelines(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("API Error:", err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchPipelines(searchPoint[0], searchPoint[1]);
  }, []);

  const _onCreated = (e) => {
    const { layerType, layer } = e;
    if (featureGroupRef.current) {
      featureGroupRef.current.clearLayers();
    }

    let newLat, newLon;
    if (layerType === 'marker') {
      const { lat, lng } = layer.getLatLng();
      newLat = lat; newLon = lng;
    } else if (layerType === 'polygon' || layerType === 'rectangle') {
      const center = layer.getBounds().getCenter();
      newLat = center.lat; newLon = center.lng;
    }

    if (newLat && newLon) {
      setSearchPoint([newLat, newLon]);
      fetchPipelines(newLat, newLon);
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'Inter, sans-serif' }}>
      <style>{tooltipCSS}</style>
      
      {/* --- SIDEBAR --- */}
      <div style={{ width: '400px', padding: '24px', overflowY: 'auto', borderRight: '1px solid #e2e8f0', backgroundColor: '#fff' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#1e293b' }}>
          <Factory color="#2563eb" /> Pipeline Analysis
        </h2>
        
        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px', color: '#2563eb', backgroundColor: '#eff6ff', borderRadius: '8px' }}>
            <Loader2 className="animate-spin" size={18} /> Refreshing tooltips...
          </div>
        )}

        <div style={{ marginTop: '20px' }}>
          {pipelines.map((pipe, index) => (
            <div 
              key={`list-${index}`} 
              onClick={() => setSelectedPipe(pipe)}
              style={{
                padding: '16px', marginBottom: '12px', borderRadius: '12px', cursor: 'pointer',
                backgroundColor: selectedPipe === pipe ? '#f0f9ff' : '#f8fafc',
                border: selectedPipe === pipe ? '2px solid #3b82f6' : '1px solid #e2e8f0',
              }}
            >
              <h4 style={{ margin: '0 0 5px 0' }}>{pipe.operator}</h4>
              <p style={{ fontSize: '0.8rem', margin: 0, color: '#64748b' }}>
                <Navigation size={12} style={{ verticalAlign: 'middle' }} /> <b>{pipe.distance_m}m</b>
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* --- MAP AREA --- */}
      <div style={{ flex: 1 }}>
        <MapContainer center={searchPoint} zoom={13} style={{ height: '100%' }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <MapController center={searchPoint} />

          <FeatureGroup ref={featureGroupRef}>
            <EditControl
              position="topleft"
              onCreated={_onCreated}
              draw={{ rectangle: true, circle: false, marker: true, polygon: true, polyline: false, circlemarker: false }}
            />
          </FeatureGroup>

          <Marker position={searchPoint}>
            <Popup>Search Origin</Popup>
          </Marker>

          {/* --- PIPELINES RENDERING --- */}
          {pipelines.map((pipe, idx) => {
            // WE DEFINE THE KEY HERE
            const uniqueKey = `container-${idx}-${searchPoint[0]}-${searchPoint[1]}`;
            
            return (
              <React.Fragment key={uniqueKey}>
                <Polyline
                  positions={pipe.coordinates[0]}
                  pathOptions={{ 
                    color: selectedPipe === pipe ? '#ef4444' : '#3b82f6', 
                    weight: selectedPipe === pipe ? 7 : 4,
                    opacity: 0.8
                  }}
                  eventHandlers={{ click: () => setSelectedPipe(pipe) }}
                >
                  <Popup>
                    <strong>{pipe.operator}</strong><br/>
                    Dist: {pipe.distance_m}m
                  </Popup>
                </Polyline>
              </React.Fragment>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}

export default App;