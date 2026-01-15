const fs = require("fs");
const path = require("path");
const { createClient } = require("@deepgram/sdk");

const deepgram = createClient(process.env.DEEPGRAM_API_KEY);

async function transcribeAudio(filePath) {
  const absolutePath = path.resolve(filePath);

  if (!fs.existsSync(absolutePath)) {
    throw new Error("Audio file not found for transcription");
  }

  const audioStream = fs.createReadStream(absolutePath);

  const response = await deepgram.listen.prerecorded.transcribeFile(
    audioStream,
    {
      model: "nova-2",
      language: "en",
      smart_format: true,
    }
  );

  return response.result.results.channels[0].alternatives[0].transcript;
}

module.exports = { transcribeAudio };
