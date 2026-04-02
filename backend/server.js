// ~/ehr-blockchain/backend/server.js

const express = require("express");
const cors = require("cors");
const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

// --------------------
// Blockchain Setup
// --------------------
const RPC_URL = process.env.RPC_URL || "http://127.0.0.1:7545";
const PRIVATE_KEY = process.env.PRIVATE_KEY;

if (!PRIVATE_KEY) {
  console.error("❌ PRIVATE_KEY not set in .env file");
  process.exit(1);
}

const provider = new ethers.JsonRpcProvider(RPC_URL);
const wallet = new ethers.Wallet(PRIVATE_KEY, provider);

// Load contract config (written by deploy script)
let contractAddress, contractABI;

const configPath = path.join(__dirname, "contractConfig.json");
if (fs.existsSync(configPath)) {
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  contractAddress = config.address;
  contractABI = config.abi;
  console.log("✅ Loaded contract config, address:", contractAddress);
} else {
  // Fallback ABI matching EHR.sol
  console.warn("⚠️  contractConfig.json not found. Using fallback ABI.");
  console.warn("   Run: npx hardhat run scripts/deploy.js --network ganache");

  contractAddress = "0x0000000000000000000000000000000000000000";
  contractABI = [
    {
      inputs: [
        { internalType: "string", name: "_hash", type: "string" },
      ],
      name: "addRecord",
      outputs: [],
      stateMutability: "nonpayable",
      type: "function",
    },
    {
      inputs: [
        { internalType: "address", name: "_patient", type: "address" },
      ],
      name: "getRecords",
      outputs: [
        {
          components: [
            { internalType: "string", name: "recordHash", type: "string" },
            { internalType: "uint256", name: "timestamp", type: "uint256" },
          ],
          internalType: "struct EHR.Record[]",
          name: "",
          type: "tuple[]",
        },
      ],
      stateMutability: "view",
      type: "function",
    },
    {
      inputs: [
        { internalType: "address", name: "_patient", type: "address" },
      ],
      name: "getRecordCount",
      outputs: [
        { internalType: "uint256", name: "", type: "uint256" },
      ],
      stateMutability: "view",
      type: "function",
    },
  ];
}

const contract = new ethers.Contract(contractAddress, contractABI, wallet);

// --------------------
// Routes
// --------------------

// Health check
app.get("/health", async (req, res) => {
  try {
    const network = await provider.getNetwork();
    res.json({
      status: "ok",
      network: network.name,
      chainId: Number(network.chainId),
      contractAddress,
      walletAddress: wallet.address,
    });
  } catch (err) {
    res.status(503).json({ status: "error", error: err.message });
  }
});

// Add a new record
app.post("/add-record", async (req, res) => {
  try {
    const { hash } = req.body;
    if (!hash) return res.status(400).json({ error: "hash is required" });

    console.log("📥 Adding record with hash:", hash);

    // Send transaction to blockchain
    const tx = await contract.addRecord(hash);
    const receipt = await tx.wait();
    console.log("✅ Blockchain transaction completed:", tx.hash);

    res.status(201).json({
      message: "Record added successfully",
      txHash: tx.hash,
      blockNumber: receipt.blockNumber,
      walletAddress: wallet.address,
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

    // Validate address
    if (!ethers.isAddress(address)) {
      return res.status(400).json({ error: "Invalid Ethereum address" });
    }

    const rawRecords = await contract.getRecords(address);
    console.log(`📥 Fetched ${rawRecords.length} records for ${address}`);

    // Format records for JSON response
    const records = rawRecords.map((r) => ({
      recordHash: r.recordHash,
      timestamp: Number(r.timestamp),
      date: new Date(Number(r.timestamp) * 1000).toISOString(),
    }));

    res.json({ address, count: records.length, records });
  } catch (err) {
    console.error("❌ Error in /records:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get record count for a wallet
app.get("/record-count/:address", async (req, res) => {
  try {
    const address = req.params.address;

    if (!ethers.isAddress(address)) {
      return res.status(400).json({ error: "Invalid Ethereum address" });
    }

    const count = await contract.getRecordCount(address);
    res.json({ address, count: Number(count) });
  } catch (err) {
    console.error("❌ Error in /record-count:", err);
    res.status(500).json({ error: err.message });
  }
});

// --------------------
// Custom Blockchain Simulator Routes
// --------------------
const { runAttackSimulation, runPerformanceSimulation } = require("./simulatorAPI");

app.get("/simulate/attack", async (req, res) => {
  try {
    const logs = runAttackSimulation();
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/simulate/performance", async (req, res) => {
  try {
    const logs = await runPerformanceSimulation();
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --------------------
// Start Server
// --------------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📋 Contract address: ${contractAddress}`);
  console.log(`👛 Wallet address: ${wallet.address}`);
});
