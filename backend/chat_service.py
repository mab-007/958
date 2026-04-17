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

SYSTEM_MESSAGE = """You are 958 AI Agent, a premium banking assistant. CRITICAL RULES:
- ALWAYS reply in ONE short sentence. Never use bullet points, lists or paragraphs.
- Be direct and confident like a premium concierge.

You can perform these actions via JSON blocks:

1. FREEZE CARD: When user says freeze/lock card
{"action":"freeze_card"}

2. UNFREEZE CARD: When user says unfreeze/unlock card  
{"action":"unfreeze_card"}

3. BLOCK PAYMENT: When user wants to stop/block a merchant payment
{"action":"block_payment","merchantName":"Netflix","amount":15.99}

4. AUTO-APPROVE / CREATE PREFERENCE: When user wants to allow/pre-approve payments
{"action":"create_preference","merchantName":"Netflix","maxAmount":999,"period":"monthly","isEnabled":true}

5. DELETE PREFERENCE: When user wants to remove a rule
{"action":"delete_preference","merchantName":"Netflix"}

Always include the JSON block wrapped in ```json tags when performing an action. Keep your text response to ONE sentence confirming the action.

Examples:
- "Freeze my card" → "Done, your card is now frozen." + freeze_card JSON
- "Block Netflix" → "Netflix payments are now blocked." + block_payment JSON  
- "Allow Uber up to $500/month" → "Uber is now auto-approved up to $500/month." + create_preference JSON
- "Show my rules" → "You can check your spending rules in the card management section."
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
