require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const Meeting = require("./models/meeting");

// 🔹 NEW: upload routes (Phase A + B)
const uploadRoutes = require("./routes/uploadRoutes");

const app = express();

/* ---------- Helper function to safely extract JSON from AI output ---------- */
function extractJSON(text) {
  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("No JSON object found in AI response");
  }

  const jsonString = text.substring(firstBrace, lastBrace + 1);
  return JSON.parse(jsonString);
}

/* -------------------- Middlewares -------------------- */
app.use(cors());
app.use(express.json());

/* -------------------- MongoDB Connection -------------------- */
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected successfully");
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });

/* -------------------- Routes -------------------- */

// Health check
app.get("/", (req, res) => {
  res.send("Server is running");
});

// Test API
app.get("/api/test", (req, res) => {
  res.json({
    message: "API is working correctly",
  });
});

// 🔹 NEW: Upload routes (Phase A + B)
app.use("/api", uploadRoutes);

// Get all meetings
app.get("/api/meetings", async (req, res) => {
  try {
    const meetings = await Meeting.find().sort({ createdAt: -1 });
    res.json(meetings);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch meetings" });
  }
});

// Mark action item as done
app.patch("/api/meetings/:meetingId/action/:index", async (req, res) => {
  const { meetingId, index } = req.params;
  const { completed } = req.body;

  try {
    const meeting = await Meeting.findById(meetingId);

    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }

    if (!meeting.action_items[index]) {
      return res.status(400).json({ error: "Invalid action item index" });
    }

    meeting.action_items[index].completed = completed;
    await meeting.save();

    res.json(meeting);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update action item" });
  }
});

// Update action item tags
app.patch("/api/meetings/:meetingId/action/:index/tags", async (req, res) => {
  const { meetingId, index } = req.params;
  const { tags } = req.body;

  try {
    const meeting = await Meeting.findById(meetingId);

    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found" });
    }

    if (!meeting.action_items[index]) {
      return res.status(400).json({ error: "Invalid action item index" });
    }

    meeting.action_items[index].tags = tags;
    await meeting.save();

    res.json(meeting);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update tags" });
  }
});

// Meeting processing API (text → AI → DB)
app.post("/api/meeting", async (req, res) => {
  const { transcript } = req.body;

  if (!transcript) {
    return res.status(400).json({
      error: "Transcript is required",
    });
  }

  try {
    const mistralRes = await fetch(
      "https://api.mistral.ai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.MISTRAL_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "mistral-small-latest",
          messages: [
            {
              role: "system",
              content: `
You are an assistant that extracts action items from meeting transcripts.
Return ONLY valid JSON in the following format:

{
  "summary": "short meeting summary",
  "action_items": [
    {
      "task": "string",
      "owner": "string or null",
      "deadline": "string or null"
    }
  ]
}
Do not include any extra text.
              `,
            },
            {
              role: "user",
              content: transcript,
            },
          ],
        }),
      }
    );

    const data = await mistralRes.json();

    let aiOutput;
    try {
      aiOutput = extractJSON(data.choices[0].message.content);
    } catch (parseError) {
      console.error("AI JSON parse failed:", parseError.message);
      return res.status(500).json({
        error: "AI response could not be parsed",
      });
    }

    const meeting = new Meeting({
      transcript: transcript,
      summary: aiOutput.summary,
      action_items: aiOutput.action_items,
    });

    const savedMeeting = await meeting.save();
    res.json(savedMeeting);
  } catch (error) {
    console.error("AI request failed:", error);
    res.status(500).json({
      error: "AI processing failed",
    });
  }
});

/* -------------------- Server -------------------- */
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
