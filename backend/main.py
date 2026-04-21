import asyncio
import logging
from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from datetime import datetime
import ollama

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class AppState:
    ollama_client = None

app_state = AppState()

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 Starting NeuroLocalAssistant Backend...")
    try:
        app_state.ollama_client = ollama.Client()
        logger.info("✅ Ollama client initialized")
    except Exception as e:
        logger.error(f"❌ Ollama initialization failed: {e}")
    
    yield
    
    logger.info("🛑 Shutting down...")

app = FastAPI(
    title="NeuroLocalAssistant API",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "ollama": "connected" if app_state.ollama_client else "error"
    }

@app.get("/api/models")
async def list_models():
    try:
        models = app_state.ollama_client.list()
        return {"models": [m["name"] for m in models.get("models", [])]}
    except Exception as e:
        logger.error(f"Error listing models: {e}")
        return {"error": str(e), "models": []}

@app.post("/api/chat")
async def chat(request: dict):
    user_message = request.get("message", "")
    model = request.get("model", "mistral")
    
    if not user_message:
        return {"error": "Empty message"}
    
    try:
        response = app_state.ollama_client.generate(
            model=model,
            prompt=user_message,
            stream=False
        )
        return {
            "message": user_message,
            "response": response.get("response", ""),
            "model": model
        }
    except Exception as e:
        logger.error(f"Chat error: {e}")
        return {"error": str(e)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host="127.0.0.1",
        port=8000,
        log_level="info"
    )