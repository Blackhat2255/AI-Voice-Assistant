import os
import base64
from dotenv import load_dotenv
import azure.cognitiveservices.speech as speechsdk

load_dotenv()

speech_key = os.getenv("AZURE_SPEECH_KEY")
service_region = os.getenv("AZURE_SPEECH_REGION")


def speak(text):

    try:

        if not speech_key:
            raise Exception("AZURE_SPEECH_KEY is missing.")

        if not service_region:
            raise Exception("AZURE_SPEECH_REGION is missing.")

        output_file = "/tmp/output.mp3"

        speech_config = speechsdk.SpeechConfig(
            subscription=speech_key,
            region=service_region
        )

        speech_config.speech_synthesis_voice_name = "en-US-AriaNeural"

        audio_config = speechsdk.audio.AudioOutputConfig(
            filename=output_file
        )

        synthesizer = speechsdk.SpeechSynthesizer(
            speech_config=speech_config,
            audio_config=audio_config
        )

        result = synthesizer.speak_text_async(text).get()

        if result.reason == speechsdk.ResultReason.SynthesizingAudioCompleted:

            print("Speech generated successfully!")

            with open(output_file, "rb") as f:
                audio_bytes = f.read()

            audio_base64 = base64.b64encode(audio_bytes).decode("utf-8")

            return "data:audio/mpeg;base64," + audio_base64

        else:

            print("Azure TTS Error:", result.reason)

            if result.reason == speechsdk.ResultReason.Canceled:

                cancellation = result.cancellation_details

                print("Cancellation reason:", cancellation.reason)
                print("Error details:", cancellation.error_details)

            return None

    except Exception as e:

        print("Azure TTS Error:", repr(e))

        raise