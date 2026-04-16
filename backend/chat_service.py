# /app/backend/chat_service.py
# Lightweight Python FastAPI service for AI chat using Claude via emergentintegrations
# Runs on port 8002, proxied by Node.js backend

import os
import json
import uuid
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from emergentintegrations.llm.chat import LlmChat, UserMessage

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

EMERGENT_LLM_KEY = os.getenv("EMERGENT_LLM_KEY", "sk-emergent-aB25a9fF1F07257982")

SYSTEM_MESSAGE = """You are 958 AI Agent, an intelligent financial assistant for the 958 Neo Bank app. You help users manage their payment cards and spending preferences for agentic AI payments.

Your capabilities:
1. **Card Management**: Help users understand their saved cards and manage them
2. **Spending Preferences**: Help users set up and modify spending rules like:
   - Allow specific merchant subscriptions (e.g., "Allow Netflix up to $999/month")
   - Pre-approve payments from specific merchants (e.g., "Pre-approve Amazon up to $10,000")
   - Set spending limits per transaction or per period
3. **Payment Insights**: Explain how agentic payments work and answer questions

When a user wants to create a preference/rule, extract these details:
- Merchant name
- Maximum amount
- Period (per-transaction, monthly, yearly)
- Whether it's enabled

Respond in a helpful, concise manner befitting a premium banking app. Keep responses short and actionable.
If a user asks to add a card, tell them to use the card management button (top-left icon) to add a card through the secure form.

When you identify a command to create/update a preference, include a JSON block in your response wrapped in ```json tags with this structure:
{
  "action": "create_preference" | "update_preference" | "delete_preference",
  "merchantName": "string",
  "maxAmount": number,
  "period": "transaction" | "monthly" | "yearly",
  "isEnabled": boolean
}
"""

# In-memory chat sessions (keyed by session_id)
chat_sessions: dict = {}


class ChatRequest(BaseModel):
    session_id: str
    message: str
    user_email: Optional[str] = None


class ChatResponse(BaseModel):
    response: str
    session_id: str
    action: Optional[dict] = None


def get_or_create_chat(session_id: str) -> LlmChat:
    if session_id not in chat_sessions:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=SYSTEM_MESSAGE,
        )
        chat.with_model("anthropic", "claude-sonnet-4-5-20250929")
        chat_sessions[session_id] = chat
    return chat_sessions[session_id]


def extract_action(response_text: str) -> Optional[dict]:
    """Extract JSON action block from AI response if present."""
    try:
        if "```json" in response_text:
            json_start = response_text.index("```json") + 7
            json_end = response_text.index("```", json_start)
            json_str = response_text[json_start:json_end].strip()
            return json.loads(json_str)
    except (ValueError, json.JSONDecodeError):
        pass
    return None


@app.post("/chat", response_model=ChatResponse)
async def chat_endpoint(req: ChatRequest):
    try:
        chat = get_or_create_chat(req.session_id)
        user_msg = UserMessage(text=req.message)
        response = await chat.send_message(user_msg)

        # Extract any structured action from the response
        action = extract_action(response)

        # Clean response by removing JSON block for display
        clean_response = response
        if "```json" in clean_response:
            try:
                json_start = clean_response.index("```json")
                json_end = clean_response.index("```", json_start + 7) + 3
                clean_response = (
                    clean_response[:json_start] + clean_response[json_end:]
                ).strip()
            except ValueError:
                pass

        return ChatResponse(
            response=clean_response,
            session_id=req.session_id,
            action=action,
        )
    except Exception as e:
        print(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/health")
async def health():
    return {"status": "ok", "service": "958-ai-chat"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
