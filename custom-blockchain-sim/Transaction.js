const crypto = require("crypto");

class Transaction {
  constructor(fromAddress, toAddress, amount) {
    this.fromAddress = fromAddress;
    this.toAddress = toAddress;
    this.amount = amount;
    this.timestamp = Date.now();
    this.signature = "";
  }

  // Calculate the hash of the transaction to sign it
  calculateHash() {
    return crypto
      .createHash("sha256")
      .update(this.fromAddress + this.toAddress + this.amount + this.timestamp)
      .digest("hex");
  }

  /**
   * Task 2: Digital Signatures
   * Sender signs the transaction hash using their Private Key
   */
  signTransaction(signingKey) {
    // Check if the public key matches the fromAddress
    if (signingKey.getPublic("hex") !== this.fromAddress) {
      throw new Error("You cannot sign transactions for other wallets!");
    }

    const hashTx = this.calculateHash();
    const sig = signingKey.sign(hashTx, "base64");

    this.signature = sig.toDER("hex");
  }

  /**
   * Task 2: Digital Signatures
   * Nodes verify the signature before accepting the transaction
   */
  isValid() {
    // If the transaction is a mining reward (no fromAddress), it's valid
    if (this.fromAddress === null) return true;

    if (!this.signature || this.signature.length === 0) {
      throw new Error("No signature in this transaction");
    }

    // Verify the signature using the sender's public key
    const EC = require("elliptic").ec;
    const ec = new EC("secp256k1"); // Bitcoin/Ethereum standard curve

    const publicKey = ec.keyFromPublic(this.fromAddress, "hex");
    return publicKey.verify(this.calculateHash(), this.signature);
  }
}

// Generate key pair helper
function generateKeyPair() {
  const EC = require("elliptic").ec;
  const ec = new EC("secp256k1");
  const key = ec.genKeyPair();
  return {
    publicKey: key.getPublic("hex"),
    privateKey: key.getPrivate("hex"),
    keyPair: key
  };
}

module.exports = { Transaction, generateKeyPair };
