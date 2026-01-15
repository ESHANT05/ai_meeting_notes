const mongoose = require("mongoose");

const ActionItemSchema = new mongoose.Schema({
  task: {
    type: String,
    required: true,
  },
  owner: {
    type: String,
    default: null,
  },
  deadline: {
    type: String,
    default: null,
  },
  completed: {
    type: Boolean,
    default: false,
  },
  tags: {
    type: [String],
    default: [],
  },
});

const MeetingSchema = new mongoose.Schema(
  {
    transcript: {
      type: String,
      required: true,
    },
    summary: {
      type: String,
      required: true,
    },
    action_items: {
      type: [ActionItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Meeting", MeetingSchema);
