const fs = require("fs");
const path = require("path");
const { transcribeAudio } = require("../services/transcriptionService");

const uploadRecording = async (req, res) => {
  console.log("➡️ Upload endpoint hit");

  if (!req.file) {
    console.log("❌ No file received");
    return res.status(400).json({ error: "No file uploaded" });
  }

  const absolutePath = path.resolve(req.file.path);
  console.log("📁 File saved at:", absolutePath);

  try {
    console.log("🎧 Starting transcription...");
    const transcript = await transcribeAudio(absolutePath);
    console.log("✅ Transcription finished");

    fs.unlinkSync(absolutePath);

    res.json({
      message: "Transcription completed",
      transcript,
    });
  } catch (error) {
    console.error("❌ Transcription failed:", error);

    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
    }

    res.status(500).json({ error: error.message });
  }
};

module.exports = { uploadRecording };
