const express = require("express");
const multer = require("multer");
const path = require("path");
const { uploadRecording } = require("../controllers/uploadController");

const router = express.Router();

/* ---------- Multer Config ---------- */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "..", "uploads"));
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" + file.originalname;
    cb(null, uniqueName);
  },
});

const upload = multer({ storage });

/* ---------- Route ---------- */
router.post(
  "/upload",
  upload.single("recording"),
  uploadRecording
);

module.exports = router;
