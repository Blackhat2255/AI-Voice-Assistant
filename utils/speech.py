import os
from dotenv import load_dotenv
import azure.cognitiveservices.speech as speechsdk

load_dotenv()

speech_key = os.getenv("AZURE_SPEECH_KEY")
service_region = os.getenv("AZURE_SPEECH_REGION")


def speech_to_text(audio_file):

    try:

        if not speech_key:
            raise Exception("AZURE_SPEECH_KEY is missing.")

        if not service_region:
            raise Exception("AZURE_SPEECH_REGION is missing.")

        speech_config = speechsdk.SpeechConfig(
            subscription=speech_key,
            region=service_region
        )

        speech_config.speech_recognition_language = "en-US"

        audio_config = speechsdk.audio.AudioConfig(
            filename=audio_file
        )

        recognizer = speechsdk.SpeechRecognizer(
            speech_config=speech_config,
            audio_config=audio_config
        )

        result = recognizer.recognize_once()

        print("Azure STT reason:", result.reason)

        if result.reason == speechsdk.ResultReason.RecognizedSpeech:

            print("Recognized:", result.text)

            return result.text

        elif result.reason == speechsdk.ResultReason.NoMatch:

            print("Azure could not recognize speech.")

            return ""

        elif result.reason == speechsdk.ResultReason.Canceled:

            cancellation = result.cancellation_details

            print("Azure Speech cancelled:")
            print(cancellation.reason)
            print(cancellation.error_details)

            return ""

        return ""

    except Exception as e:

        print("Speech-to-text error:", repr(e))

        raise