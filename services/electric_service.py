import requests
import math
from shapely.geometry import Point, LineString
from pyproj import Geod

class ElectricService:
    def __init__(self):
        # US Electric Power Transmission Lines (HIFLD)
        self.api_url = "https://services1.arcgis.com/Hp6G80Pjy0ka68yb/ArcGIS/rest/services/Electric_Power_Transmission_Lines/FeatureServer/0/query"
        self.geod = Geod(ellps="WGS84")

    def get_electric_data(self, lat, lon, radius_meters=30000, max_results=5):
        """
        Fetch nearest electric transmission lines.
        """
        print(f"⚡ Fetching electric data for lat={lat}, lon={lon}")
        
        params = {
            'where': '1=1',
            'geometry': f"{lon},{lat}",
            'geometryType': 'esriGeometryPoint',
            'inSR': '4326',
            'outSR': '4326',
            'spatialRel': 'esriSpatialRelIntersects',
            'distance': radius_meters,
            'units': 'esriSRUnit_Meter',
            'outFields': 'OWNER,VOLTAGE,STATUS,TYPE',
            'returnGeometry': 'true',
            'f': 'json'
        }

        try:
            response = requests.get(self.api_url, params=params, timeout=15)
            response.raise_for_status()
            data = response.json()
            
            features = data.get('features', [])
            print(f"✅ Electric API Response: {len(features)} features found")

            if not features:
                return []

            user_point = Point(lon, lat)
            results = []

            for feature in data['features']:
                attrs = feature.get('attributes', {})
                geom = feature.get('geometry', {})
                
                # Electric lines use 'paths'
                paths = geom.get('paths')
                if not paths:
                    continue
                
                # Format for Leaflet: [[[lat, lon], ...]]
                coords = [[[p[1], p[0]] for p in path] for path in paths]
                
                # Safety: Use a large number instead of float('inf') for JSON compatibility
                best_dist = 999999.0
                
                for path in paths:
                    try:
                        line = LineString(path)
                        # Project user point onto the line to find the nearest point
                        nearest_p = line.interpolate(line.project(user_point))
                        _, _, dist_m = self.geod.inv(lon, lat, nearest_p.x, nearest_p.y)
                        
                        if dist_m < best_dist:
                            best_dist = dist_m
                    except Exception:
                        continue

                # Final JSON safety check
                final_dist = round(best_dist, 2) if math.isfinite(best_dist) else 999999.0

                results.append({
                    "operator": attrs.get('OWNER') or "Unknown Utility",
                    "type": f"{attrs.get('VOLTAGE', 'N/A')} kV ({attrs.get('TYPE', 'Line')})",
                    "status": attrs.get('STATUS') or "Active",
                    "distance_m": final_dist,
                    "coordinates": coords
                })

            # Sort by proximity
            results.sort(key=lambda x: x['distance_m'])
            return results[:max_results]

        except Exception as e:
            print(f"❌ Electric Service Error: {e}")
            return []