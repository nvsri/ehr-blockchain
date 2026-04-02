const crypto = require("crypto");
const { Transaction } = require("./Transaction");

class Block {
  constructor(timestamp, transactions, previousHash = "") {
    this.timestamp = timestamp;
    this.transactions = transactions;
    this.previousHash = previousHash;
    this.hash = this.calculateHash();
    this.nonce = 0; // Added for PoW (Task 1)
  }

  // Generate block hash using SHA-256 (Task 1)
  calculateHash() {
    return crypto
      .createHash("sha256")
      .update(
        this.previousHash +
          this.timestamp +
          JSON.stringify(this.transactions) +
          this.nonce
      )
      .digest("hex");
  }

  /**
   * Task 1: Implement Proof-of-Work
   * Nodes compete to mine by finding a hash starting with N zeros.
   */
  mineBlock(difficulty) {
    const target = Array(difficulty + 1).join("0"); // e.g., difficulty 3 -> "000"

    // Loop until the hash starts with the required number of zeros
    while (this.hash.substring(0, difficulty) !== target) {
      this.nonce++;
      this.hash = this.calculateHash();
    }

    console.log(`Block successfully mined! Hash: ${this.hash} (Nonce: ${this.nonce})`);
  }

  // Validate all transactions inside the block
  hasValidTransactions() {
    for (const tx of this.transactions) {
      if (!tx.isValid()) {
        return false;
      }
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

  // Add a transaction to pending array after validating its signature (Task 2)
  addTransaction(transaction) {
    if (!transaction.fromAddress || !transaction.toAddress) {
      throw new Error("Transaction must include from and to address");
    }

    // Verify digital signature before accepting (Task 2)
    if (!transaction.isValid()) {
      throw new Error("Cannot add invalid transaction to chain (Signature verification failed)");
    }

    this.pendingTransactions.push(transaction);
  }

  // Gather pending transactions, mine block, and add to chain
  minePendingTransactions(miningRewardAddress) {
    // Reward transaction (no sender)
    const rewardTx = new Transaction(null, miningRewardAddress, this.miningReward);
    this.pendingTransactions.push(rewardTx);

    const block = new Block(Date.now(), this.pendingTransactions, this.getLatestBlock().hash);
    
    // Perform Proof of Work (Task 1)
    block.mineBlock(this.difficulty);

    // Add valid block to chain
    this.chain.push(block);

    // Reset pending transactions
    this.pendingTransactions = [];
  }

  // Validate the whole chain
  isChainValid() {
    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];

      // 1. Verify signatures and transactions inside the block
      if (!currentBlock.hasValidTransactions()) {
        console.log(`❌ Invalid transactions found in block ${i}`);
        return false;
      }

      // 2. Verify hashes match
      if (currentBlock.hash !== currentBlock.calculateHash()) {
        console.log(`❌ Block ${i} hash was tampered with!`);
        return false;
      }

      // 3. Verify linkage to previous block
      if (currentBlock.previousHash !== previousBlock.hash) {
        console.log(`❌ Block ${i} broken link to previous block!`);
        return false;
      }
    }
    return true;
  }
}

module.exports = { Block, Blockchain };
