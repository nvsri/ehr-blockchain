const { Blockchain } = require("./Blockchain");
const { Transaction, generateKeyPair } = require("./Transaction");

console.log("==========================================");
console.log(" SIMULATION: Blockchain Performance (Task 5)");
console.log("==========================================\n");

const aliceKeys = generateKeyPair();
const defaultTransactionsLimit = 100;

async function measureThroughputAndCreationTime(difficultyLevel) {
    console.log(`\nMetrics for Difficulty Level: ${difficultyLevel}`);
    console.log("-----------------------------------------");
    
    const performanceChain = new Blockchain(difficultyLevel);
    
    // Simulate generating 100 valid transactions (Simulating load / throughput)
    for(let i=0; i < defaultTransactionsLimit; i++) {
        const tx = new Transaction(aliceKeys.publicKey, "Random_To_Address_" + i, 1);
        tx.signTransaction(aliceKeys.keyPair);
        performanceChain.addTransaction(tx);
    }

    console.log(`Prepared ${defaultTransactionsLimit} transactions. Starting miner...`);

    // Measure Block Creation Time
    const startTime = performance.now();
    performanceChain.minePendingTransactions(aliceKeys.publicKey);
    const endTime = performance.now();

    const creationTimeMs = endTime - startTime;
    const throughput = (defaultTransactionsLimit / (creationTimeMs / 1000)).toFixed(2);

    console.log(`⏱️  Block Creation Time: ${(creationTimeMs / 1000).toFixed(4)} seconds`);
    console.log(`🚀 Throughput (TPS): ~${throughput} transactions per second`);
    return creationTimeMs;
}

// 1. Simulate scalability vs Network Nodes / Block creation speed
async function testScalability() {
    console.log("--- Scalability & Performance Analysis ---");
    
    const timeDiff2 = await measureThroughputAndCreationTime(2); // Low difficulty
    const timeDiff3 = await measureThroughputAndCreationTime(3); // Medium difficulty
    const timeDiff4 = await measureThroughputAndCreationTime(4); // High difficulty (takes longer)

    console.log("\n--- Network Delay Impact ---");
    console.log("As nodes increase geographically, block propagation delay increases (e.g. 200ms -> 2000ms latency).");
    console.log("If Creation Time (PoW Difficulty) is extremely fast, network delay causes accidental forks/orphans.");
    console.log(`Our Blockchain creates blocks at a speed of ${(timeDiff3 / 1000).toFixed(2)}s.`);
    console.log("To scale to thousands of nodes safely, we need to artificially increase difficulty to slow down creation time to avoid network collisions.");
}

testScalability();
