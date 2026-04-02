const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const EHR = await hre.ethers.getContractFactory("EHR");
  const ehr = await EHR.deploy();

  await ehr.waitForDeployment();

  const address = await ehr.getAddress();
  console.log("EHR deployed to:", address);

  // Write contract address and ABI to a config file for the backend/frontend
  const artifactPath = path.join(
    __dirname,
    "..",
    "artifacts",
    "contracts",
    "EHR.sol",
    "EHR.json"
  );
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));

  const config = {
    address: address,
    abi: artifact.abi,
  };

  // Write to backend config
  const backendConfigDir = path.join(__dirname, "..", "backend");
  fs.writeFileSync(
    path.join(backendConfigDir, "contractConfig.json"),
    JSON.stringify(config, null, 2)
  );
  console.log("✅ Contract config written to backend/contractConfig.json");

  // Write to frontend config
  const frontendConfigDir = path.join(__dirname, "..", "frontend", "src");
  if (fs.existsSync(frontendConfigDir)) {
    fs.writeFileSync(
      path.join(frontendConfigDir, "contractConfig.json"),
      JSON.stringify(config, null, 2)
    );
    console.log("✅ Contract config written to frontend/src/contractConfig.json");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
