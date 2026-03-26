from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import gas_router, water_router, electric_router
import uvicorn

app = FastAPI(title="Atelic Energy API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include the Gas Router
app.include_router(gas_router)
app.include_router(water_router)
app.include_router(electric_router)

@app.get("/")
async def health_check():
    return {"status": "Backend is running"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)