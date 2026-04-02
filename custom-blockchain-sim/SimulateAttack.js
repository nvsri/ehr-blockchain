const { Blockchain } = require("./Blockchain");
const { Transaction, generateKeyPair } = require("./Transaction");

console.log("==========================================");
console.log("   SIMULATION: Custom Blockchain Attack   ");
console.log("==========================================\n");

// 1. Setup Phase
const customChain = new Blockchain(2);

const aliceKeys = generateKeyPair();
const bobKeys = generateKeyPair();

console.log("--- 1. Normal Operation (Task 2 & 1) ---");
const tx1 = new Transaction(aliceKeys.publicKey, bobKeys.publicKey, 50);
tx1.signTransaction(aliceKeys.keyPair);
customChain.addTransaction(tx1);

console.log("Mining Block 1...");
customChain.minePendingTransactions(aliceKeys.publicKey);

const tx2 = new Transaction(bobKeys.publicKey, aliceKeys.publicKey, 10);
tx2.signTransaction(bobKeys.keyPair);
customChain.addTransaction(tx2);

console.log("Mining Block 2...");
customChain.minePendingTransactions(bobKeys.publicKey);

console.log(`\nChain is currently valid: ${customChain.isChainValid()}`);

// 2. Tampering Simulation
console.log("\n--- 2. Simulating Invalid Block Rejection (Task 4) ---");
console.log("Attacker tries to modify Alice's transaction in Block 1...");

// Try to change the amount
customChain.chain[1].transactions[0].amount = 1000;

console.log("Is chain valid after tampering parameter? " + customChain.isChainValid());

// Attacker realizes the hash is broken, so they recalculate the hash
console.log("\nAttacker recalculates the hash of Block 1 to hide the crime...");
customChain.chain[1].hash = customChain.chain[1].calculateHash();

console.log("Is chain valid after recalculating hash? " + customChain.isChainValid());
// Expected: Still false! Because the signature of the transaction no longer matches the modified amount!


// 3. 51% Attack Simulation
console.log("\n--- 3. Simulating 51% Attack (Task 4) ---");
console.log("Attacker spins up immense computational hashing power...");

class AttackerNode {
    constructor(baseChain) {
        // Deep copy the chain array up to the block before the tampered one
        // (Attacker forks from genesis)
        const forkedChain = [baseChain.chain[0]]; 
        this.maliciousChain = new Blockchain(2);
        this.maliciousChain.chain = forkedChain;
    }

    createLongerChain() {
        console.log("Attacker is secretly mining blocks faster than the network...");
        // Mine 3 malicious empty blocks rapidly
        for(let i=0; i<3; i++) {
            this.maliciousChain.minePendingTransactions("ATTACKER_REWARD_ADDRESS");
        }
    }
}

const attacker = new AttackerNode(customChain);
attacker.createLongerChain();

console.log(`\nHonest Network Chain Length: ${customChain.chain.length}`);
console.log(`Attacker Network Chain Length: ${attacker.maliciousChain.chain.length}`);

if (attacker.maliciousChain.chain.length > customChain.chain.length) {
    console.log("\n⚠️ 51% Attack Succeeded!");
    console.log("The consensus mechanism forces nodes to accept the longest valid chain.");
    console.log("The honest nodes will drop their chain and adopt the attacker's chain.");
} else {
    console.log("\n🛡️ 51% Attack Failed. Attacker didn't have enough hash power.");
}

console.log("\nSimulation Complete.");
