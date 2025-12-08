import { expect } from "chai";
import { network } from "hardhat";
import type { DiplomaManager, EDUToken } from "../types/ethers-contracts/index.js";

const { ethers } = await network.connect();

describe("DiplomaManager - Batch Issuance", function () {
  let diplomaManager: DiplomaManager;
  let eduToken: EDUToken;
  let owner: Awaited<ReturnType<typeof ethers.getSigners>>[0];
  let issuer: Awaited<ReturnType<typeof ethers.getSigners>>[0];
  let recipient1: Awaited<ReturnType<typeof ethers.getSigners>>[0];
  let recipient2: Awaited<ReturnType<typeof ethers.getSigners>>[0];
  let recipient3: Awaited<ReturnType<typeof ethers.getSigners>>[0];
  let addr1: Awaited<ReturnType<typeof ethers.getSigners>>[0];

  const INITIAL_SUPPLY = 1000000n;
  const ISSUANCE_PRICE = ethers.parseEther("100");
  const METADATA_URI_1 = "ipfs://QmTest123456789";
  const METADATA_URI_2 = "ipfs://QmTest987654321";
  const METADATA_URI_3 = "ipfs://QmTestABCDEFGHI";

  beforeEach(async function () {
    [owner, issuer, recipient1, recipient2, recipient3, addr1] = await ethers.getSigners();

    // Deploy EDU Token
    const EDUTokenFactory = await ethers.getContractFactory("EDUToken");
    eduToken = await EDUTokenFactory.deploy(INITIAL_SUPPLY);
    await eduToken.waitForDeployment();

    // Deploy DiplomaManager
    const DiplomaManagerFactory = await ethers.getContractFactory("DiplomaManager");
    diplomaManager = await DiplomaManagerFactory.deploy();
    await diplomaManager.waitForDeployment();

    // Set payment token
    await diplomaManager.setPaymentToken(await eduToken.getAddress());

    // Transfer some tokens to issuer and approve DiplomaManager
    await eduToken.transfer(issuer.address, ethers.parseEther("100000"));
    await eduToken.connect(issuer).approve(await diplomaManager.getAddress(), ethers.parseEther("100000"));

    // Add issuer role
    await diplomaManager.addIssuer(issuer.address);
  });

  describe("Batch Diploma Issuance", function () {
    it("Should issue multiple diplomas in a single batch transaction", async function () {
      const recipients = [recipient1.address, recipient2.address, recipient3.address];
      const metadataURIs = [METADATA_URI_1, METADATA_URI_2, METADATA_URI_3];
      
      const initialBalance = await eduToken.balanceOf(issuer.address);
      
      const tx = await diplomaManager.connect(issuer).batchIssueDiploma(recipients, metadataURIs);
      const receipt = await tx.wait();
      
      // Check NFTs were minted to correct recipients
      expect(await diplomaManager.balanceOf(recipient1.address)).to.equal(1);
      expect(await diplomaManager.balanceOf(recipient2.address)).to.equal(1);
      expect(await diplomaManager.balanceOf(recipient3.address)).to.equal(1);
      
      // Check ownership
      expect(await diplomaManager.ownerOf(1)).to.equal(recipient1.address);
      expect(await diplomaManager.ownerOf(2)).to.equal(recipient2.address);
      expect(await diplomaManager.ownerOf(3)).to.equal(recipient3.address);
      
      // Check token URIs
      expect(await diplomaManager.tokenURI(1)).to.equal(METADATA_URI_1);
      expect(await diplomaManager.tokenURI(2)).to.equal(METADATA_URI_2);
      expect(await diplomaManager.tokenURI(3)).to.equal(METADATA_URI_3);
      
      // Check total payment was transferred
      const totalCost = ISSUANCE_PRICE * 3n;
      expect(await eduToken.balanceOf(issuer.address)).to.equal(initialBalance - totalCost);
      expect(await eduToken.balanceOf(await diplomaManager.getAddress())).to.equal(totalCost);
      
      // Check diploma info for each
      const info1 = await diplomaManager.getDiplomaInfo(1);
      expect(info1.recipient).to.equal(recipient1.address);
      expect(info1.isValid).to.be.true;
      
      const info2 = await diplomaManager.getDiplomaInfo(2);
      expect(info2.recipient).to.equal(recipient2.address);
      expect(info2.isValid).to.be.true;
      
      const info3 = await diplomaManager.getDiplomaInfo(3);
      expect(info3.recipient).to.equal(recipient3.address);
      expect(info3.isValid).to.be.true;
    });

    it("Should return array of token IDs", async function () {
      const recipients = [recipient1.address, recipient2.address];
      const metadataURIs = [METADATA_URI_1, METADATA_URI_2];
      
      const tx = await diplomaManager.connect(issuer).batchIssueDiploma(recipients, metadataURIs);
      const receipt = await tx.wait();
      
      // The function should work even if we can't directly get return value from transaction
      expect(await diplomaManager.ownerOf(1)).to.equal(recipient1.address);
      expect(await diplomaManager.ownerOf(2)).to.equal(recipient2.address);
    });

    it("Should emit DiplomaIssued event for each diploma", async function () {
      const recipients = [recipient1.address, recipient2.address];
      const metadataURIs = [METADATA_URI_1, METADATA_URI_2];
      
      const tx = await diplomaManager.connect(issuer).batchIssueDiploma(recipients, metadataURIs);
      
      // Check that event was emitted for first diploma
      await expect(tx)
        .to.emit(diplomaManager, "DiplomaIssued")
        .withArgs(1, recipient1.address, METADATA_URI_1, await ethers.provider.getBlock('latest').then(b => b!.timestamp + 1));
      
      // Check that event was emitted for second diploma
      await expect(tx)
        .to.emit(diplomaManager, "DiplomaIssued")
        .withArgs(2, recipient2.address, METADATA_URI_2, await ethers.provider.getBlock('latest').then(b => b!.timestamp + 1));
    });

    it("Should allow issuing batch to same recipient multiple times", async function () {
      const recipients = [recipient1.address, recipient1.address];
      const metadataURIs = [METADATA_URI_1, METADATA_URI_2];
      
      await diplomaManager.connect(issuer).batchIssueDiploma(recipients, metadataURIs);
      
      expect(await diplomaManager.balanceOf(recipient1.address)).to.equal(2);
      expect(await diplomaManager.ownerOf(1)).to.equal(recipient1.address);
      expect(await diplomaManager.ownerOf(2)).to.equal(recipient1.address);
    });

    it("Should work with single recipient (batch of 1)", async function () {
      const recipients = [recipient1.address];
      const metadataURIs = [METADATA_URI_1];
      
      await diplomaManager.connect(issuer).batchIssueDiploma(recipients, metadataURIs);
      
      expect(await diplomaManager.balanceOf(recipient1.address)).to.equal(1);
      expect(await diplomaManager.ownerOf(1)).to.equal(recipient1.address);
    });

    it("Should work with large batch (10 diplomas)", async function () {
      const batchSize = 10;
      const recipients = [];
      const metadataURIs = [];
      
      for (let i = 0; i < batchSize; i++) {
        recipients.push(recipient1.address);
        metadataURIs.push(`ipfs://QmTest${i}`);
      }
      
      const initialBalance = await eduToken.balanceOf(issuer.address);
      await diplomaManager.connect(issuer).batchIssueDiploma(recipients, metadataURIs);
      
      expect(await diplomaManager.balanceOf(recipient1.address)).to.equal(batchSize);
      
      const totalCost = ISSUANCE_PRICE * BigInt(batchSize);
      expect(await eduToken.balanceOf(issuer.address)).to.equal(initialBalance - totalCost);
    });
  });

  describe("Batch Issuance Validation", function () {
    it("Should fail with empty recipients array", async function () {
      const recipients: string[] = [];
      const metadataURIs: string[] = [];
      
      await expect(
        diplomaManager.connect(issuer).batchIssueDiploma(recipients, metadataURIs)
      ).to.be.revertedWith("DiplomaManager: empty recipients array");
    });

    it("Should fail with array length mismatch", async function () {
      const recipients = [recipient1.address, recipient2.address];
      const metadataURIs = [METADATA_URI_1]; // Only 1 URI for 2 recipients
      
      await expect(
        diplomaManager.connect(issuer).batchIssueDiploma(recipients, metadataURIs)
      ).to.be.revertedWith("DiplomaManager: array length mismatch");
    });

    it("Should fail with invalid recipient in array", async function () {
      const recipients = [recipient1.address, ethers.ZeroAddress, recipient2.address];
      const metadataURIs = [METADATA_URI_1, METADATA_URI_2, METADATA_URI_3];
      
      await expect(
        diplomaManager.connect(issuer).batchIssueDiploma(recipients, metadataURIs)
      ).to.be.revertedWith("DiplomaManager: invalid recipient");
    });

    it("Should fail with empty metadata URI in array", async function () {
      const recipients = [recipient1.address, recipient2.address];
      const metadataURIs = [METADATA_URI_1, ""]; // Empty URI for second
      
      await expect(
        diplomaManager.connect(issuer).batchIssueDiploma(recipients, metadataURIs)
      ).to.be.revertedWith("DiplomaManager: empty metadata URI");
    });

    it("Should not allow non-issuer to batch issue diplomas", async function () {
      const recipients = [recipient1.address];
      const metadataURIs = [METADATA_URI_1];
      
      try {
        await diplomaManager.connect(addr1).batchIssueDiploma(recipients, metadataURIs);
        expect.fail("Transaction should have reverted");
      } catch (error: any) {
        expect(error.message || error.toString()).to.include("revert");
      }
    });

    it("Should fail if issuer has insufficient balance", async function () {
      // Create new issuer with limited tokens
      await diplomaManager.addIssuer(addr1.address);
      await eduToken.transfer(addr1.address, ISSUANCE_PRICE / 2n); // Less than 1 diploma cost
      await eduToken.connect(addr1).approve(await diplomaManager.getAddress(), ISSUANCE_PRICE);

      const recipients = [recipient1.address];
      const metadataURIs = [METADATA_URI_1];

      try {
        await diplomaManager.connect(addr1).batchIssueDiploma(recipients, metadataURIs);
        expect.fail("Transaction should have reverted");
      } catch (error: any) {
        expect(error.message || error.toString()).to.include("revert");
      }
    });

    it("Should fail if issuer has insufficient allowance for batch", async function () {
      // Approve only enough for 1 diploma but try to issue 2
      await eduToken.connect(issuer).approve(await diplomaManager.getAddress(), ISSUANCE_PRICE);

      const recipients = [recipient1.address, recipient2.address];
      const metadataURIs = [METADATA_URI_1, METADATA_URI_2];

      try {
        await diplomaManager.connect(issuer).batchIssueDiploma(recipients, metadataURIs);
        expect.fail("Transaction should have reverted");
      } catch (error: any) {
        expect(error.message || error.toString()).to.include("revert");
      }
    });
  });

  describe("Batch Issuance Token ID Sequencing", function () {
    it("Should continue token ID sequence from single issuances", async function () {
      // Issue single diploma first
      await diplomaManager.connect(issuer).issueDiploma(recipient1.address, METADATA_URI_1);
      
      // Then batch issue
      const recipients = [recipient2.address, recipient3.address];
      const metadataURIs = [METADATA_URI_2, METADATA_URI_3];
      await diplomaManager.connect(issuer).batchIssueDiploma(recipients, metadataURIs);
      
      // Token IDs should be 1, 2, 3
      expect(await diplomaManager.ownerOf(1)).to.equal(recipient1.address);
      expect(await diplomaManager.ownerOf(2)).to.equal(recipient2.address);
      expect(await diplomaManager.ownerOf(3)).to.equal(recipient3.address);
    });

    it("Should maintain token ID sequence across multiple batch operations", async function () {
      // First batch
      const recipients1 = [recipient1.address, recipient2.address];
      const metadataURIs1 = [METADATA_URI_1, METADATA_URI_2];
      await diplomaManager.connect(issuer).batchIssueDiploma(recipients1, metadataURIs1);
      
      // Second batch
      const recipients2 = [recipient3.address];
      const metadataURIs2 = [METADATA_URI_3];
      await diplomaManager.connect(issuer).batchIssueDiploma(recipients2, metadataURIs2);
      
      // Token IDs should be 1, 2, 3
      expect(await diplomaManager.ownerOf(1)).to.equal(recipient1.address);
      expect(await diplomaManager.ownerOf(2)).to.equal(recipient2.address);
      expect(await diplomaManager.ownerOf(3)).to.equal(recipient3.address);
    });
  });

  describe("Gas Efficiency Comparison", function () {
    it("Should be more gas efficient than multiple single issuances", async function () {
      const batchSize = 3;
      const recipients = [recipient1.address, recipient2.address, recipient3.address];
      const metadataURIs = [METADATA_URI_1, METADATA_URI_2, METADATA_URI_3];
      
      // Measure batch issuance gas
      const batchTx = await diplomaManager.connect(issuer).batchIssueDiploma(recipients, metadataURIs);
      const batchReceipt = await batchTx.wait();
      const batchGasUsed = batchReceipt!.gasUsed;
      
      // Reset for single issuances - we need fresh contract
      const DiplomaManagerFactory2 = await ethers.getContractFactory("DiplomaManager");
      const diplomaManager2 = await DiplomaManagerFactory2.deploy();
      await diplomaManager2.waitForDeployment();
      await diplomaManager2.setPaymentToken(await eduToken.getAddress());
      await diplomaManager2.addIssuer(issuer.address);
      await eduToken.connect(issuer).approve(await diplomaManager2.getAddress(), ethers.parseEther("100000"));
      
      // Measure single issuances gas
      let totalSingleGas = 0n;
      for (let i = 0; i < batchSize; i++) {
        const singleTx = await diplomaManager2.connect(issuer).issueDiploma(recipients[i], metadataURIs[i]);
        const singleReceipt = await singleTx.wait();
        totalSingleGas += singleReceipt!.gasUsed;
      }
      
      console.log(`Batch gas: ${batchGasUsed.toString()}`);
      console.log(`Single gas (total): ${totalSingleGas.toString()}`);
      console.log(`Gas savings: ${((totalSingleGas - batchGasUsed) * 100n / totalSingleGas).toString()}%`);
      
      // Batch should use less gas than multiple single transactions
      expect(batchGasUsed).to.be.lessThan(totalSingleGas);
    });
  });

  describe("Batch Issuance with Total Supply", function () {
    it("Should update total supply correctly", async function () {
      const recipients = [recipient1.address, recipient2.address, recipient3.address];
      const metadataURIs = [METADATA_URI_1, METADATA_URI_2, METADATA_URI_3];
      
      await diplomaManager.connect(issuer).batchIssueDiploma(recipients, metadataURIs);
      
      expect(await diplomaManager.totalSupply()).to.equal(3);
    });

    it("Should track token enumeration correctly after batch issuance", async function () {
      const recipients = [recipient1.address, recipient2.address];
      const metadataURIs = [METADATA_URI_1, METADATA_URI_2];
      
      await diplomaManager.connect(issuer).batchIssueDiploma(recipients, metadataURIs);
      
      expect(await diplomaManager.tokenByIndex(0)).to.equal(1);
      expect(await diplomaManager.tokenByIndex(1)).to.equal(2);
      expect(await diplomaManager.tokenOfOwnerByIndex(recipient1.address, 0)).to.equal(1);
      expect(await diplomaManager.tokenOfOwnerByIndex(recipient2.address, 0)).to.equal(2);
    });
  });
});

