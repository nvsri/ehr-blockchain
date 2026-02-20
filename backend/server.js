// ~/ehr-blockchain/backend/server.js

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { ethers } = require("ethers");

const app = express();
app.use(cors());
app.use(express.json());

// --------------------
// MongoDB Connection
// --------------------
const MONGO_URL = "mongodb://localhost:27017/ehrDB";

mongoose.connect(MONGO_URL)
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch(err => console.error("❌ MongoDB connection error:", err));

// Record Schema
const recordSchema = new mongoose.Schema({
  hash: String,
  walletAddress: String,
  timestamp: { type: Date, default: Date.now },
});

const Record = mongoose.model("Record", recordSchema);

// --------------------
// Blockchain Setup
// --------------------
const provider = new ethers.JsonRpcProvider("http://127.0.0.1:7545"); // Ganache RPC
const privateKey = "0x6bc9cc7e26560e2612ad87a12e514c559bd8441a75e9706e8d7032a00e3ed5cc"; // Ganache account
const wallet = new ethers.Wallet(privateKey, provider);

const contractAddress = "0xA64516894B40b7C66b4730FC68917eF1e06628f9"; // Your deployed EHR contract
const contractABI = [
  {
    "inputs": [{ "internalType": "string", "name": "_hash", "type": "string" }],
    "name": "addRecord",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "address", "name": "_user", "type": "address" }],
    "name": "getRecords",
    "outputs": [{ "internalType": "string[]", "name": "", "type": "string[]" }],
    "stateMutability": "view",
    "type": "function"
  }
];

const contract = new ethers.Contract(contractAddress, contractABI, wallet);

// --------------------
// Routes
// --------------------

// Add a new record
app.post("/add-record", async (req, res) => {
  try {
    const { hash } = req.body;
    if (!hash) return res.status(400).json({ error: "hash is required" });

    console.log("📥 Adding record with hash:", hash);

    // Send transaction to blockchain
    const tx = await contract.addRecord(hash);
    await tx.wait();
    console.log("✅ Blockchain transaction completed:", tx.hash);

    // Save to MongoDB
    const newRecord = new Record({
      hash,
      walletAddress: wallet.address
    });
    await newRecord.save();
    console.log("✅ Record saved to MongoDB:", newRecord._id);

    res.status(201).json({
      message: "Record added successfully",
      txHash: tx.hash,
      recordId: newRecord._id
    });
  } catch (err) {
    console.error("❌ Error in /add-record:", err);
    res.status(500).json({ error: err.message || "Server error" });
  }
});

// Get all records for a wallet
app.get("/records/:address", async (req, res) => {
  try {
    const address = req.params.address;
    const records = await contract.getRecords(address);
    console.log(`📥 Fetched blockchain records for ${address}:`, records);
    res.json(records);
  } catch (err) {
    console.error("❌ Error in /records:", err);
    res.status(500).json({ error: err.message });
  }
});

// --------------------
// Start Server
// --------------------
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
