require('dotenv').config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Serve frontend
app.use(express.static(path.join(__dirname, "../frontend")));

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ Database Connected"))
  .catch(err => console.log("❌ MongoDB connection error:", err));

// User Schema
const FileSchema = new mongoose.Schema({
  originalname: String,
  filename: String,
  size: Number
});

const UserSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  name: String,
  email: String,
  files: [FileSchema]
});

const User = mongoose.model("User", UserSchema);

// Multer setup for file storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const userFolder = path.join(__dirname, process.env.UPLOAD_DIR, req.body.userId);
    fs.mkdirSync(userFolder, { recursive: true });
    cb(null, userFolder);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + "_" + file.originalname);
  }
});

const upload = multer({ storage: storage });

// Routes

// Save user data and upload files
app.post("/api/user", upload.array("files"), async (req, res) => {
  try {
    const { userId, name, email } = req.body;

    let user = await User.findOne({ userId });
    if (!user) {
      user = new User({ userId, name, email, files: [] });
    } else {
      user.name = name;
      user.email = email;
    }

    // Add uploaded files
    if (req.files) {
      req.files.forEach(f => {
        user.files.push({
          originalname: f.originalname,
          filename: f.filename,
          size: f.size
        });
      });
    }

    await user.save();
    res.json({ message: "✅ Data saved successfully!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "❌ Error saving data" });
  }
});

// Get user data
app.get("/api/user", async (req, res) => {
  try {
    const { userId } = req.query;
    const user = await User.findOne({ userId });
    if (!user) return res.json({});
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "❌ Error fetching data" });
  }
});

// Delete a file
app.delete("/api/user/file/:filename", async (req, res) => {
  try {
    const { filename } = req.params;
    const { userId } = req.query;
    const user = await User.findOne({ userId });
    if (!user) return res.status(404).json({ message: "User not found" });

    const fileIndex = user.files.findIndex(f => f.filename === filename);
    if (fileIndex === -1) return res.status(404).json({ message: "File not found" });

    // Delete file from disk
    const filePath = path.join(__dirname, process.env.UPLOAD_DIR, userId, filename);
    fs.unlinkSync(filePath);

    // Remove from database
    user.files.splice(fileIndex, 1);
    await user.save();

    res.json({ message: "✅ File deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "❌ Error deleting file" });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});