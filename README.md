# EHR Blockchain

A decentralized Electronic Health Record (EHR) system built on Ethereum. Patient record hashes are stored immutably on-chain via a Solidity smart contract, with an Express.js backend API and a modern React frontend.

## Architecture

```
┌──────────────┐     ┌──────────────┐     ┌──────────────────┐
│   React UI   │────▶│  Express API │────▶│  EHR Smart       │
│  (Vite)      │     │  (Node.js)   │     │  Contract (Sol)  │
│  Port 5173   │     │  Port 5001   │     │  Ganache / HH    │
└──────────────┘     └──────────────┘     └──────────────────┘
```

## Prerequisites

- **Node.js** v18+
- **Ganache** (for local blockchain) or Hardhat Network

## Quick Start

### 1. Install dependencies

```bash
# Root (Hardhat)
npm install

# Backend
cd backend && npm install

# Frontend
cd frontend && npm install
```

### 2. Start local blockchain

**Option A — Ganache:**
```bash
# Open Ganache GUI or run:
ganache-cli -p 7545
```

**Option B — Hardhat Node:**
```bash
npx hardhat node
```

### 3. Deploy the smart contract

```bash
# To Ganache:
npx hardhat run scripts/deploy.js --network ganache

# To Hardhat Node:
npx hardhat run scripts/deploy.js --network localhost
```

The deploy script automatically writes the contract address and ABI to:
- `backend/contractConfig.json`
- `frontend/src/contractConfig.json`

### 4. Start the backend

```bash
cd backend
npm start
```

Server runs on `http://localhost:5001`

### 5. Start the frontend

```bash
cd frontend
npm run dev
```

App runs on `http://localhost:5173`

## Smart Contract

**`contracts/EHR.sol`** — Stores patient record hashes on-chain.

| Function | Description |
|----------|-------------|
| `addRecord(string hash)` | Stores a record hash for `msg.sender` |
| `getRecords(address patient)` | Returns all records for a patient |
| `getRecordCount(address patient)` | Returns the number of records |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Backend & blockchain status |
| `POST` | `/add-record` | Add a record hash `{ "hash": "..." }` |
| `GET` | `/records/:address` | Get all records for a wallet |
| `GET` | `/record-count/:address` | Get record count for a wallet |

## Running Tests

```bash
npx hardhat test
```

## Custom Blockchain Simulator (Academic Requirements)

This project also includes a custom blockchain simulator written entirely from scratch in Node.js to fulfill academic assignment requirements regarding Proof of Work, Digital Signatures, and Network Attacks.

All simulations can be run natively through the React UI by clicking the interactive terminal buttons, or directly via CLI:

| Simulator Script | Description | CLI Command |
|------------------|-------------|-------------|
| `Blockchain.js` | Generic SHA-256 Hashing, Block instantiation, and Proof-of-work mining (Nonce looping). | N/A |
| `Transaction.js` | Uses `elliptic` curve (`secp256k1`) to generate public/private keys and cryptographic digital signatures. | N/A |
| `SimulateAttack.js` | Simulates a 51% Attack (creates a malicious longer chain forcing consensus reorganization) and demonstrates Invalid Block Rejection (tampering with block data breaks the digital signature). | `node custom-blockchain-sim/SimulateAttack.js` |
| `PerformanceAnalysis.js` | Benchmarks Block Creation Time, Throughput (TPS), and details the effects of Network Propagation delay at scale. | `node custom-blockchain-sim/PerformanceAnalysis.js` |

## Tech Stack

- **Smart Contract:** Solidity 0.8.24, Hardhat
- **Backend:** Express.js, ethers.js v6
- **Frontend:** React 19, Vite, Axios
- **Blockchain:** Ganache / Hardhat Network
- **Simulation:** Node Built-in Crypto, elliptic
