const crypto = require("crypto");
const EC = require("elliptic").ec;
const ec = new EC("secp256k1");

class Transaction {
  constructor(fromAddress, toAddress, amount) {
    this.fromAddress = fromAddress;
    this.toAddress = toAddress;
    this.amount = amount;
    this.timestamp = Date.now();
    this.signature = "";
  }

  calculateHash() {
    return crypto
      .createHash("sha256")
      .update(this.fromAddress + this.toAddress + this.amount + this.timestamp)
      .digest("hex");
  }

  signTransaction(signingKey) {
    if (signingKey.getPublic("hex") !== this.fromAddress) {
      throw new Error("You cannot sign transactions for other wallets!");
    }
    const hashTx = this.calculateHash();
    const sig = signingKey.sign(hashTx, "base64");
    this.signature = sig.toDER("hex");
  }

  isValid() {
    if (this.fromAddress === null) return true;
    if (!this.signature || this.signature.length === 0) {
      throw new Error("No signature in this transaction");
    }
    const publicKey = ec.keyFromPublic(this.fromAddress, "hex");
    return publicKey.verify(this.calculateHash(), this.signature);
  }
}

function generateKeyPair() {
  const key = ec.genKeyPair();
  return {
    publicKey: key.getPublic("hex"),
    privateKey: key.getPrivate("hex"),
    keyPair: key
  };
}

class Block {
  constructor(timestamp, transactions, previousHash = "") {
    this.timestamp = timestamp;
    this.transactions = transactions;
    this.previousHash = previousHash;
    this.hash = this.calculateHash();
    this.nonce = 0;
  }

  calculateHash() {
    return crypto
      .createHash("sha256")
      .update(this.previousHash + this.timestamp + JSON.stringify(this.transactions) + this.nonce)
      .digest("hex");
  }

  mineBlock(difficulty, logger) {
    const target = Array(difficulty + 1).join("0");
    while (this.hash.substring(0, difficulty) !== target) {
      this.nonce++;
      this.hash = this.calculateHash();
    }
    logger(`✅ Block successfully mined!`);
    logger(`   Hash:  ${this.hash}`);
    logger(`   Nonce: ${this.nonce}`);
  }

  hasValidTransactions() {
    for (const tx of this.transactions) {
      if (!tx.isValid()) return false;
    }
    return true;
  }
}

class Blockchain {
  constructor(difficulty = 2) {
    this.chain = [this.createGenesisBlock()];
    this.difficulty = difficulty;
    this.pendingTransactions = [];
    this.miningReward = 100;
  }

  createGenesisBlock() {
    return new Block(Date.now(), [], "0");
  }

  getLatestBlock() {
    return this.chain[this.chain.length - 1];
  }

  addTransaction(transaction) {
    if (!transaction.fromAddress || !transaction.toAddress) {
      throw new Error("Transaction must include from and to address");
    }
    if (!transaction.isValid()) {
      throw new Error("Cannot add invalid transaction to chain (Signature verification failed)");
    }
    this.pendingTransactions.push(transaction);
  }

  minePendingTransactions(miningRewardAddress, logger) {
    const rewardTx = new Transaction(null, miningRewardAddress, this.miningReward);
    this.pendingTransactions.push(rewardTx);

    const block = new Block(Date.now(), this.pendingTransactions, this.getLatestBlock().hash);
    block.mineBlock(this.difficulty, logger);

    this.chain.push(block);
    this.pendingTransactions = [];
  }

  isChainValid(logger) {
    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];

      if (!currentBlock.hasValidTransactions()) {
        logger(`❌ Invalid transactions found in block ${i}`);
        return false;
      }
      if (currentBlock.hash !== currentBlock.calculateHash()) {
        logger(`❌ Block ${i} hash was tampered with!`);
        return false;
      }
      if (currentBlock.previousHash !== previousBlock.hash) {
        logger(`❌ Block ${i} broken link to previous block!`);
        return false;
      }
    }
    return true;
  }
}

// ------------------------------------------------------------------
// Exported Simulation Runners
// ------------------------------------------------------------------

function runAttackSimulation() {
  const output = [];
  const log = (msg) => output.push(msg);

  log("==========================================");
  log("   SIMULATION: Custom Blockchain Attack   ");
  log("==========================================\n");

  const customChain = new Blockchain(2);
  const alice = generateKeyPair();
  const bob = generateKeyPair();

  log("--- 1. Normal Operation (Task 2: Signatures & Task 1: PoW) ---");
  const tx1 = new Transaction(alice.publicKey, bob.publicKey, 50);
  tx1.signTransaction(alice.keyPair);
  customChain.addTransaction(tx1);

  log("Mining Block 1...");
  customChain.minePendingTransactions(alice.publicKey, log);

  log(`\nChain is currently valid: ${customChain.isChainValid(log)}`);

  log("\n--- 2. Simulating Invalid Block Rejection (Task 4) ---");
  log("Attacker tries to modify Alice's transaction amount in Block 1 to steal funds...");
  customChain.chain[1].transactions[0].amount = 1000;
  log(`Is chain valid after tampering parameter? ${customChain.isChainValid(log)}`);

  log("\nAttacker recalculates the hash of Block 1 to hide the crime...");
  customChain.chain[1].hash = customChain.chain[1].calculateHash();
  log(`Is chain valid after recalculating hash? ${customChain.isChainValid(log)}`);
  log("*(Rejected because the Digital Signature is locked to the original amount!)*");

  log("\n--- 3. Simulating 51% Attack (Task 4) ---");
  log("Attacker spins up immense computational hashing power...");
  
  // Attacker forks from Genesis
  const maliciousChain = new Blockchain(2);
  maliciousChain.chain = [customChain.chain[0]]; 

  log("Attacker is secretly mining blocks faster than the network...");
  for(let i=0; i<3; i++) {
    maliciousChain.minePendingTransactions("ATTACKER_ADDRESS", log);
  }

  log(`\nHonest Network Chain Length: ${customChain.chain.length}`);
  log(`Attacker Network Chain Length: ${maliciousChain.chain.length}`);

  if (maliciousChain.chain.length > customChain.chain.length) {
    log("\n⚠️ 51% Attack Succeeded!");
    log("Because of Consensus rules, nodes accept the longest valid chain.");
    log("Honest nodes drop their chain and adopt the attacker's chain.");
  }

  log("\nSimulation Complete.");
  return output;
}

async function runPerformanceSimulation() {
  const output = [];
  const log = (msg) => output.push(msg);

  log("==========================================");
  log(" SIMULATION: Blockchain Performance (Task 5)");
  log("==========================================\n");

  const alice = generateKeyPair();
  const txCount = 50;

  function measure(difficulty) {
    log(`\nMetrics for Difficulty Level: ${difficulty}`);
    log("-----------------------------------------");
    
    const performanceChain = new Blockchain(difficulty);
    for(let i=0; i < txCount; i++) {
      const tx = new Transaction(alice.publicKey, "RandomAddress_" + i, 1);
      tx.signTransaction(alice.keyPair);
      performanceChain.addTransaction(tx);
    }

    log(`Prepared ${txCount} signed transactions. Starting miner...`);
    const startTime = performance.now();
    performanceChain.minePendingTransactions(alice.publicKey, log);
    const endTime = performance.now();

    const ms = endTime - startTime;
    const tps = (txCount / (ms / 1000)).toFixed(2);

    log(`⏱️  Block Creation Time: ${(ms / 1000).toFixed(4)} seconds`);
    log(`🚀 Throughput (TPS): ~${tps} transactions per second`);
    return ms;
  }

  const t2 = measure(2);
  const t3 = measure(3);
  const t4 = measure(4);

  log("\n--- Scalability & Network Delay Impact Analysis ---");
  log("As nodes increase geographically, block propagation delay speeds across the globe increase (e.g. 10ms -> 2000ms latency).");
  log(`Our PoW Blockchain creates blocks at an average speed of ${(t3 / 1000).toFixed(3)}s.`);
  log("If block creation time is faster than the network propagation delay, multiple nodes will mine blocks at the exact same time, causing accidental network forks and orphaned blocks.");
  log("Conclusion: To scale a blockchain to thousands of nodes safely, developers must artificially increase the PoW difficulty to force slower creation times and avoid network collisions.");

  return output;
}

module.exports = {
  runAttackSimulation,
  runPerformanceSimulation
};
