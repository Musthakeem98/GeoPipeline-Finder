from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import requests
from shapely.geometry import Point, LineString
from pyproj import Geod

app = FastAPI()

# Enable CORS so your React app (running on localhost:3000) can talk to this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_gas_pipeline_data(lat, lon, radius_meters=30000):
    api_url = "https://geo.dot.gov/server/rest/services/Hosted/Natural_Gas_Pipelines_US_EIA/FeatureServer/0/query"
    params = {
        'where': '1=1',
        'geometry': f"{lon},{lat}",
        'geometryType': 'esriGeometryPoint',
        'inSR': '4326',
        'outSR': '4326',
        'spatialRel': 'esriSpatialRelIntersects',
        'distance': radius_meters,
        'units': 'esriSRUnit_Meter',
        'outFields': 'operator,typepipe,status',
        'returnGeometry': 'true',
        'f': 'json'
    }

    try:
        response = requests.get(api_url, params=params)
        data = response.json()
        
        if 'features' not in data or not data['features']:
            return []

        geod = Geod(ellps="WGS84")
        user_point = Point(lon, lat)
        pipeline_results = []

        for feature in data['features']:
            attrs = feature['attributes']
            geom = feature.get('geometry')
            if not geom or 'paths' not in geom: continue
            
            paths = geom['paths']
            best_dist = float('inf')
            pipeline_coords = []
            
            for path in paths:
                formatted_path = [[p[1], p[0]] for p in path]
                pipeline_coords.append(formatted_path)
                
                line = LineString(path)
                nearest_p = line.interpolate(line.project(user_point))
                _, _, dist_m = geod.inv(lon, lat, nearest_p.x, nearest_p.y)
                
                if dist_m < best_dist:
                    best_dist = dist_m

            pipeline_results.append({
                "operator": attrs.get('operator') or attrs.get('Operator', 'Unknown'),
                "type": attrs.get('typepipe') or attrs.get('TYPEPIPE', 'N/A'),
                "status": attrs.get('status') or attrs.get('Status', 'N/A'),
                "distance_m": round(best_dist, 2),
                "coordinates": pipeline_coords
            })

        valid_results = [r for r in pipeline_results if r['distance_m'] == r['distance_m']]
        return sorted(valid_results, key=lambda x: x['distance_m'])[:5] # Return top 5

    except Exception as e:
        print(f"Error: {e}")
        return []

@app.get("/api/pipelines")
async def fetch_pipelines(lat: float, lon: float):
    # This endpoint will be called by React
    data = get_gas_pipeline_data(lat, lon)
    return data

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)