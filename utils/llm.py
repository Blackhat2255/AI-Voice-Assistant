
import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("GROQ_API_KEY")

client = Groq(api_key=api_key)

def ask_llm(prompt):
    system_prompt = """
You are a friendly AI Voice Assistant.

Rules:
- Keep answers short and natural.
- Answer in 2-3 sentences.
- Use simple English.
- Keep responses under 40 words whenever possible.
- Give detailed explanations when requested.
"""

    try:
        response = client.chat.completions.create(
            model="openai/gpt-oss-20b",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt}
            ],
            max_completion_tokens=256,
            temperature=0.6,
            stream=False
        )

        return response.choices[0].message.content or "I couldn't generate a response."

    except Exception as e:
        print("GROQ ERROR:", str(e))
        return "Sorry, I am having trouble connecting. Please try again."
