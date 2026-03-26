from fastapi import APIRouter
from services.gas_service import GasService
from services.water_service import WaterService
from services.electric_service import ElectricService

# 1. Initialize the router
gas_router = APIRouter(prefix="/api/v1/gas", tags=["Gas"])
water_router = APIRouter(prefix="/api/v1/water", tags=["Water"])
electric_router = APIRouter(prefix="/api/v1/electric", tags=["Electric"])

# 2. Initialize the Service Class
service = GasService()
water_service = WaterService()
electric_service = ElectricService()

@gas_router.get("/")
async def fetch_gas(lat: float, lon: float):
    # 3. Call the method from the class instance
    return service.get_gas_pipelines(lat, lon)

@electric_router.get("/")
async def fetch_electric(lat: float, lon: float):
    # 3. Call the method from the class instance
    return electric_service.get_electric_data(lat, lon)

@water_router.get("/")
async def fetch_gas(lat: float, lon: float):
    # 3. Call the method from the class instance
    return water_service.get_water_data(lat, lon)