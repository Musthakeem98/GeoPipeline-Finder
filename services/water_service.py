import requests
import math
from shapely.geometry import Point, Polygon, LineString
from pyproj import Geod

class WaterService:
    def __init__(self):
        self.api_url = (
            "https://services.arcgis.com/cJ9YHowT8TU7DUyn/"
            "arcgis/rest/services/Water_System_Boundaries/FeatureServer/0/query"
        )
        self.geod = Geod(ellps="WGS84")

    def get_water_data(self, lat, lon, max_results=5):
        print(f"🔍 Fetching water data for lat={lat}, lon={lon}")

        params = {
            "where": "1=1",
            "geometry": f"{lon},{lat}",
            "geometryType": "esriGeometryPoint",
            "inSR": "4326",
            "spatialRel": "esriSpatialRelIntersects",
            "outFields": "*",
            "returnGeometry": "true",
            "f": "json"
        }

        try:
            response = requests.get(self.api_url, params=params, timeout=20)
            response.raise_for_status()
            data = response.json()
            features = data.get("features", [])
            print(f"✅ Water API Response: {len(features)} features found")

            if not features:
                return []

            user_point = Point(lon, lat)
            results = []

            for feature in features:
                attrs = feature.get("attributes", {})
                geom = feature.get("geometry", {})
                rings = geom.get("rings", [])

                if not rings:
                    continue

                best_dist_km = 999999.0
                inside = False

                for ring in rings:
                    try:
                        poly = Polygon(ring)
                        if poly.contains(user_point):
                            inside = True
                            best_dist_km = 0.0
                            break
                        else:
                            line = LineString(ring)
                            nearest = line.interpolate(line.project(user_point))
                            _, _, d_m = self.geod.inv(lon, lat, nearest.x, nearest.y)
                            d_km = d_m / 1000
                            if d_km < best_dist_km:
                                best_dist_km = d_km
                    except Exception:
                        continue

                final_dist_km = round(best_dist_km, 3) if math.isfinite(best_dist_km) else 999.999

                # Keep the original geometry and attributes unchanged
                results.append({
                    "attributes": attrs,
                    "geometry": {"rings": rings},
                    "inside": inside,
                    "distance_m": final_dist_km
                })

            # Sort by distance
            results.sort(key=lambda x: x["distance_km"])
            return results[:max_results]

        except Exception as e:
            print(f"❌ Error in Water Service: {e}")
            return []