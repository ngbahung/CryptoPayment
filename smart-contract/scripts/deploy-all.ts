import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying contracts with the account:", deployer.address);
  console.log("Account balance:", (await ethers.provider.getBalance(deployer.address)).toString());

  // Deploy EDU Token
  console.log("\n1. Deploying EDU Token...");
  const INITIAL_SUPPLY = 1000000; // 1 million EDU tokens
  const EDUTokenFactory = await ethers.getContractFactory("EDUToken");
  const eduToken = await EDUTokenFactory.deploy(INITIAL_SUPPLY);
  await eduToken.waitForDeployment();
  const eduTokenAddress = await eduToken.getAddress();
  console.log("✅ EDU Token deployed to:", eduTokenAddress);

  // Deploy DiplomaManager
  console.log("\n2. Deploying DiplomaManager...");
  const DiplomaManagerFactory = await ethers.getContractFactory("DiplomaManager");
  const diplomaManager = await DiplomaManagerFactory.deploy();
  await diplomaManager.waitForDeployment();
  const diplomaManagerAddress = await diplomaManager.getAddress();
  console.log("✅ DiplomaManager deployed to:", diplomaManagerAddress);

  // Configure DiplomaManager
  console.log("\n3. Configuring DiplomaManager...");
  
  // Set payment token
  const setTokenTx = await diplomaManager.setPaymentToken(eduTokenAddress);
  await setTokenTx.wait();
  console.log("✅ Payment token set to EDU Token");

  // Set issuance price (100 EDU)
  const issuancePrice = ethers.parseEther("100");
  const setPriceTx = await diplomaManager.setIssuancePrice(issuancePrice);
  await setPriceTx.wait();
  console.log("✅ Issuance price set to 100 EDU");

  // Grant issuer role to deployer (already has it by default)
  console.log("✅ Deployer has ISSUER_ROLE by default");

  // Get deployment info
  const blockNumber = await ethers.provider.getBlockNumber();
  const network = await ethers.provider.getNetwork();

  // Save deployment addresses
  const deploymentInfo = {
    network: {
      name: network.name,
      chainId: network.chainId.toString(),
    },
    blockNumber: blockNumber,
    timestamp: new Date().toISOString(),
    contracts: {
      EDUToken: {
        address: eduTokenAddress,
        initialSupply: INITIAL_SUPPLY.toString(),
      },
      DiplomaManager: {
        address: diplomaManagerAddress,
        issuancePrice: "100",
      },
    },
    deployer: deployer.address,
  };

  const deploymentPath = path.join(__dirname, "..", "deployed-addresses.json");
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
  console.log("\n✅ Deployment info saved to:", deploymentPath);

  // Copy ABIs to frontend
  console.log("\n4. Copying ABIs to frontend...");
  const frontendContractsDir = path.join(__dirname, "..", "..", "front-end", "my-dapp", "src", "contracts");
  
  // Create directory if it doesn't exist
  if (!fs.existsSync(frontendContractsDir)) {
    fs.mkdirSync(frontendContractsDir, { recursive: true });
  }

  // Copy EDUToken ABI
  const eduTokenArtifact = await ethers.getContractFactory("EDUToken");
  const eduTokenABI = eduTokenArtifact.interface.formatJson();
  fs.writeFileSync(
    path.join(frontendContractsDir, "EDUToken.json"),
    JSON.stringify({ address: eduTokenAddress, abi: JSON.parse(eduTokenABI) }, null, 2)
  );
  console.log("✅ EDUToken ABI copied to frontend");

  // Copy DiplomaManager ABI
  const diplomaManagerArtifact = await ethers.getContractFactory("DiplomaManager");
  const diplomaManagerABI = diplomaManagerArtifact.interface.formatJson();
  fs.writeFileSync(
    path.join(frontendContractsDir, "DiplomaManager.json"),
    JSON.stringify({ address: diplomaManagerAddress, abi: JSON.parse(diplomaManagerABI) }, null, 2)
  );
  console.log("✅ DiplomaManager ABI copied to frontend");

  // Print summary
  console.log("\n===========================================");
  console.log("📋 DEPLOYMENT SUMMARY");
  console.log("===========================================");
  console.log("Network:", network.name);
  console.log("Chain ID:", network.chainId.toString());
  console.log("Deployer:", deployer.address);
  console.log("\n📄 Contracts:");
  console.log("  EDU Token:", eduTokenAddress);
  console.log("  DiplomaManager:", diplomaManagerAddress);
  console.log("\n💰 Token Info:");
  console.log("  Initial Supply: 1,000,000 EDU");
  console.log("  Issuance Price: 100 EDU");
  console.log("\n🔗 Verification Commands:");
  console.log(`  npx hardhat verify --network ${network.name} ${eduTokenAddress} ${INITIAL_SUPPLY}`);
  console.log(`  npx hardhat verify --network ${network.name} ${diplomaManagerAddress}`);
  console.log("===========================================\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

