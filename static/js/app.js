const micButton = document.getElementById("micButton");
const status = document.getElementById("status");
const userMessage = document.getElementById("userMessage");
const aiMessage = document.getElementById("aiMessage");

let mediaRecorder;
let audioChunks = [];
let isRecording = false;
let mediaStream;


micButton.addEventListener("click", async () => {

    if (!isRecording) {

        try {

            mediaStream = await navigator.mediaDevices.getUserMedia({
                audio: true
            });

            mediaRecorder = new MediaRecorder(mediaStream);

            audioChunks = [];

            mediaRecorder.ondataavailable = (event) => {

                if (event.data.size > 0) {
                    audioChunks.push(event.data);
                }

            };

            mediaRecorder.onstop = async () => {

                status.innerHTML = "🤖 Processing audio...";

                try {

                    // Stop microphone
                    mediaStream.getTracks().forEach(track => track.stop());

                    // Create recorded blob
                    const recordedBlob = new Blob(
                        audioChunks,
                        {
                            type: mediaRecorder.mimeType
                        }
                    );

                    console.log("Recorded type:", recordedBlob.type);
                    console.log("Recorded size:", recordedBlob.size);

                    // Convert recording to WAV
                    const wavBlob = await convertToWav(recordedBlob);

                    console.log("WAV size:", wavBlob.size);

                    // Send WAV to Flask
                    const formData = new FormData();

                    formData.append(
                        "audio",
                        wavBlob,
                        "input.wav"
                    );

                    const response = await fetch("/chat", {
                        method: "POST",
                        body: formData
                    });

                    const data = await response.json();

                    console.log("Server response:", data);

                    // Check for server errors
                    if (!response.ok) {

                        throw new Error(
                            data.error || "Server returned an error."
                        );

                    }

                    // Make sure required data exists
                    if (!data.text || !data.reply) {

                        throw new Error(
                            "Server returned incomplete response."
                        );

                    }

                    // Display conversation
                    userMessage.style.display = "block";
                    aiMessage.style.display = "block";

                    userMessage.innerHTML =
                        "👤 <b>You:</b><br>" + data.text;

                    aiMessage.innerHTML =
                        "🤖 <b>AI Voice Assistant:</b><br>" + data.reply;

                    // Play AI voice
                    status.innerHTML = "🔊 Speaking...";

                    if (data.audio) {

                        const audio = new Audio(data.audio);

                        audio.onended = () => {

                            status.innerHTML =
                                "✅ Ready for another question.";

                        };

                        audio.onerror = () => {

                            status.innerHTML =
                                "❌ Could not play AI voice.";

                            console.error("Audio playback error");

                        };

                        try {

                            await audio.play();

                        } catch (playError) {

                            console.error(
                                "Audio playback blocked:",
                                playError
                            );

                            status.innerHTML =
                                "⚠️ Click the page and try again.";

                        }

                    } else {

                        status.innerHTML =
                            "⚠️ No audio returned.";

                    }

                }

                catch (err) {

                    console.error("CHAT ERROR:", err);

                    status.innerHTML =
                        "❌ " + err.message;

                }

            };


            mediaRecorder.start();

            isRecording = true;

            micButton.innerHTML = "⏹ Stop Recording";

            status.innerHTML = "🎤 Listening...";

        }

        catch (err) {

            console.error(err);

            alert(
                "Please allow microphone access."
            );

        }

    }

    else {

        mediaRecorder.stop();

        isRecording = false;

        micButton.innerHTML =
            "🎤 Start Conversation";

        status.innerHTML =
            "🤖 Processing...";

    }

});


/*
 * Convert browser audio recording to a real WAV file.
 */
async function convertToWav(blob) {

    const arrayBuffer = await blob.arrayBuffer();

    const audioContext = new (
        window.AudioContext ||
        window.webkitAudioContext
    )();

    const audioBuffer =
        await audioContext.decodeAudioData(arrayBuffer);

    const numberOfChannels =
        audioBuffer.numberOfChannels;

    const sampleRate =
        audioBuffer.sampleRate;

    const length =
        audioBuffer.length * numberOfChannels * 2 + 44;

    const buffer =
        new ArrayBuffer(length);

    const view =
        new DataView(buffer);


    // WAV header

    writeString(view, 0, "RIFF");

    view.setUint32(
        4,
        36 + audioBuffer.length *
        numberOfChannels * 2,
        true
    );

    writeString(view, 8, "WAVE");

    writeString(view, 12, "fmt ");

    view.setUint32(
        16,
        16,
        true
    );

    view.setUint16(
        20,
        1,
        true
    );

    view.setUint16(
        22,
        numberOfChannels,
        true
    );

    view.setUint32(
        24,
        sampleRate,
        true
    );

    view.setUint32(
        28,
        sampleRate *
        numberOfChannels * 2,
        true
    );

    view.setUint16(
        32,
        numberOfChannels * 2,
        true
    );

    view.setUint16(
        34,
        16,
        true
    );

    writeString(
        view,
        36,
        "data"
    );

    view.setUint32(
        40,
        audioBuffer.length *
        numberOfChannels * 2,
        true
    );


    // PCM audio data

    const channels = [];

    for (
        let channel = 0;
        channel < numberOfChannels;
        channel++
    ) {

        channels.push(
            audioBuffer.getChannelData(channel)
        );

    }


    let offset = 44;

    for (
        let i = 0;
        i < audioBuffer.length;
        i++
    ) {

        for (
            let channel = 0;
            channel < numberOfChannels;
            channel++
        ) {

            let sample =
                channels[channel][i];

            sample =
                Math.max(
                    -1,
                    Math.min(1, sample)
                );

            view.setInt16(
                offset,
                sample < 0
                    ? sample * 0x8000
                    : sample * 0x7FFF,
                true
            );

            offset += 2;

        }

    }


    await audioContext.close();

    return new Blob(
        [view],
        {
            type: "audio/wav"
        }
    );

}


function writeString(view, offset, string) {

    for (
        let i = 0;
        i < string.length;
        i++
    ) {

        view.setUint8(
            offset + i,
            string.charCodeAt(i)
        );

    }

}