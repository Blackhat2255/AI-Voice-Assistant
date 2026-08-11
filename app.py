from flask import Flask, render_template, request, jsonify
import os

from utils.speech import speech_to_text
from utils.llm import ask_llm
from utils.tts import speak

app = Flask(__name__)


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/chat", methods=["POST"])
def chat():

    try:
        # Check if audio was received
        if "audio" not in request.files:
            return jsonify({
                "error": "No audio file received."
            }), 400

        audio = request.files["audio"]

        # Vercel filesystem is read-only.
        # /tmp is the writable directory.
        audio_path = "/tmp/input.wav"

        audio.save(audio_path)

        print("Audio saved:", audio_path)

        # Speech to text
        text = speech_to_text(audio_path)

        print("Recognized text:", text)

        if not text:
            return jsonify({
                "error": "Could not understand the audio."
            }), 400

        # Ask LLM
        reply = ask_llm(text)

        print("LLM reply:", reply)

        # Generate speech
        audio_data = speak(reply)

        if not audio_data:
            return jsonify({
                "error": "Text-to-speech failed."
            }), 500

        return jsonify({
            "text": text,
            "reply": reply,
            "audio": audio_data
        })

    except Exception as e:

        print("CHAT ERROR:", repr(e))

        return jsonify({
            "error": str(e)
        }), 500


if __name__ == "__main__":
    app.run(debug=True)