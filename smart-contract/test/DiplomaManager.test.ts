import { expect } from "chai";
import { ethers } from "hardhat";
import { DiplomaManager, EDUToken } from "../types/ethers-contracts";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("DiplomaManager", function () {
  let diplomaManager: DiplomaManager;
  let eduToken: EDUToken;
  let owner: HardhatEthersSigner;
  let issuer: HardhatEthersSigner;
  let recipient: HardhatEthersSigner;
  let addr1: HardhatEthersSigner;

  const INITIAL_SUPPLY = 1000000n;
  const ISSUANCE_PRICE = ethers.parseEther("100");
  const METADATA_URI = "ipfs://QmTest123456789";

  beforeEach(async function () {
    [owner, issuer, recipient, addr1] = await ethers.getSigners();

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
    await eduToken.transfer(issuer.address, ethers.parseEther("10000"));
    await eduToken.connect(issuer).approve(await diplomaManager.getAddress(), ethers.parseEther("10000"));

    // Add issuer role
    await diplomaManager.addIssuer(issuer.address);
  });

  describe("Deployment", function () {
    it("Should set the correct name and symbol", async function () {
      expect(await diplomaManager.name()).to.equal("Diploma NFT");
      expect(await diplomaManager.symbol()).to.equal("DIPLOMA");
    });

    it("Should grant admin and issuer roles to deployer", async function () {
      const ADMIN_ROLE = await diplomaManager.ADMIN_ROLE();
      const ISSUER_ROLE = await diplomaManager.ISSUER_ROLE();
      
      expect(await diplomaManager.hasRole(ADMIN_ROLE, owner.address)).to.be.true;
      expect(await diplomaManager.hasRole(ISSUER_ROLE, owner.address)).to.be.true;
    });

    it("Should set default issuance price to 100 EDU", async function () {
      expect(await diplomaManager.issuancePrice()).to.equal(ISSUANCE_PRICE);
    });
  });

  describe("Payment Token Configuration", function () {
    it("Should allow admin to set payment token", async function () {
      const newToken = await (await ethers.getContractFactory("EDUToken")).deploy(INITIAL_SUPPLY);
      await newToken.waitForDeployment();

      await diplomaManager.setPaymentToken(await newToken.getAddress());
      expect(await diplomaManager.paymentToken()).to.equal(await newToken.getAddress());
    });

    it("Should not allow non-admin to set payment token", async function () {
      await expect(
        diplomaManager.connect(addr1).setPaymentToken(await eduToken.getAddress())
      ).to.be.reverted;
    });

    it("Should reject zero address as payment token", async function () {
      await expect(
        diplomaManager.setPaymentToken(ethers.ZeroAddress)
      ).to.be.revertedWith("DiplomaManager: invalid token address");
    });
  });

  describe("Issuance Price Configuration", function () {
    it("Should allow admin to set issuance price", async function () {
      const newPrice = ethers.parseEther("200");
      await diplomaManager.setIssuancePrice(newPrice);
      expect(await diplomaManager.issuancePrice()).to.equal(newPrice);
    });

    it("Should not allow non-admin to set issuance price", async function () {
      await expect(
        diplomaManager.connect(addr1).setIssuancePrice(ethers.parseEther("200"))
      ).to.be.reverted;
    });
  });

  describe("Issuer Management", function () {
    it("Should allow admin to add issuer", async function () {
      const ISSUER_ROLE = await diplomaManager.ISSUER_ROLE();
      await diplomaManager.addIssuer(addr1.address);
      expect(await diplomaManager.hasRole(ISSUER_ROLE, addr1.address)).to.be.true;
    });

    it("Should allow admin to remove issuer", async function () {
      const ISSUER_ROLE = await diplomaManager.ISSUER_ROLE();
      await diplomaManager.removeIssuer(issuer.address);
      expect(await diplomaManager.hasRole(ISSUER_ROLE, issuer.address)).to.be.false;
    });

    it("Should not allow non-admin to add issuer", async function () {
      await expect(
        diplomaManager.connect(addr1).addIssuer(addr1.address)
      ).to.be.reverted;
    });
  });

  describe("Diploma Issuance", function () {
    it("Should issue diploma with payment", async function () {
      const initialBalance = await eduToken.balanceOf(issuer.address);
      
      const tx = await diplomaManager.connect(issuer).issueDiploma(recipient.address, METADATA_URI);
      const receipt = await tx.wait();
      
      // Check NFT was minted
      expect(await diplomaManager.balanceOf(recipient.address)).to.equal(1);
      expect(await diplomaManager.ownerOf(1)).to.equal(recipient.address);
      
      // Check token URI
      expect(await diplomaManager.tokenURI(1)).to.equal(METADATA_URI);
      
      // Check payment was transferred
      expect(await eduToken.balanceOf(issuer.address)).to.equal(initialBalance - ISSUANCE_PRICE);
      expect(await eduToken.balanceOf(await diplomaManager.getAddress())).to.equal(ISSUANCE_PRICE);
      
      // Check diploma info
      const info = await diplomaManager.getDiplomaInfo(1);
      expect(info.recipient).to.equal(recipient.address);
      expect(info.isValid).to.be.true;
    });

    it("Should emit DiplomaIssued event", async function () {
      await expect(diplomaManager.connect(issuer).issueDiploma(recipient.address, METADATA_URI))
        .to.emit(diplomaManager, "DiplomaIssued")
        .withArgs(1, recipient.address, METADATA_URI, await ethers.provider.getBlock('latest').then(b => b!.timestamp + 1));
    });

    it("Should not allow non-issuer to issue diploma", async function () {
      await expect(
        diplomaManager.connect(addr1).issueDiploma(recipient.address, METADATA_URI)
      ).to.be.reverted;
    });

    it("Should fail if issuer has insufficient balance", async function () {
      // Create new issuer with no tokens
      await diplomaManager.addIssuer(addr1.address);
      await eduToken.connect(addr1).approve(await diplomaManager.getAddress(), ISSUANCE_PRICE);

      await expect(
        diplomaManager.connect(addr1).issueDiploma(recipient.address, METADATA_URI)
      ).to.be.reverted;
    });

    it("Should fail if issuer has insufficient allowance", async function () {
      // Reset approval to 0
      await eduToken.connect(issuer).approve(await diplomaManager.getAddress(), 0);

      await expect(
        diplomaManager.connect(issuer).issueDiploma(recipient.address, METADATA_URI)
      ).to.be.reverted;
    });

    it("Should fail with invalid recipient", async function () {
      await expect(
        diplomaManager.connect(issuer).issueDiploma(ethers.ZeroAddress, METADATA_URI)
      ).to.be.revertedWith("DiplomaManager: invalid recipient");
    });

    it("Should fail with empty metadata URI", async function () {
      await expect(
        diplomaManager.connect(issuer).issueDiploma(recipient.address, "")
      ).to.be.revertedWith("DiplomaManager: empty metadata URI");
    });

    it("Should auto-increment token IDs", async function () {
      await diplomaManager.connect(issuer).issueDiploma(recipient.address, METADATA_URI);
      await diplomaManager.connect(issuer).issueDiploma(addr1.address, METADATA_URI);
      
      expect(await diplomaManager.ownerOf(1)).to.equal(recipient.address);
      expect(await diplomaManager.ownerOf(2)).to.equal(addr1.address);
    });
  });

  describe("Diploma Verification", function () {
    beforeEach(async function () {
      await diplomaManager.connect(issuer).issueDiploma(recipient.address, METADATA_URI);
    });

    it("Should verify valid diploma", async function () {
      const [isValid, owner, metadataURI, issueDate] = await diplomaManager.verifyDiploma(1);
      
      expect(isValid).to.be.true;
      expect(owner).to.equal(recipient.address);
      expect(metadataURI).to.equal(METADATA_URI);
      expect(issueDate).to.be.greaterThan(0);
    });

    it("Should fail to verify non-existent diploma", async function () {
      await expect(
        diplomaManager.verifyDiploma(999)
      ).to.be.revertedWith("DiplomaManager: diploma does not exist");
    });

    it("Should show revoked diploma as invalid", async function () {
      await diplomaManager.revokeDiploma(1);
      const [isValid] = await diplomaManager.verifyDiploma(1);
      expect(isValid).to.be.false;
    });
  });

  describe("Diploma Revocation", function () {
    beforeEach(async function () {
      await diplomaManager.connect(issuer).issueDiploma(recipient.address, METADATA_URI);
    });

    it("Should allow admin to revoke diploma", async function () {
      await diplomaManager.revokeDiploma(1);
      const info = await diplomaManager.getDiplomaInfo(1);
      expect(info.isValid).to.be.false;
    });

    it("Should not allow non-admin to revoke diploma", async function () {
      await expect(
        diplomaManager.connect(addr1).revokeDiploma(1)
      ).to.be.reverted;
    });

    it("Should fail to revoke non-existent diploma", async function () {
      await expect(
        diplomaManager.revokeDiploma(999)
      ).to.be.revertedWith("DiplomaManager: diploma does not exist");
    });
  });

  describe("Payment Withdrawal", function () {
    beforeEach(async function () {
      // Issue a diploma to accumulate payments
      await diplomaManager.connect(issuer).issueDiploma(recipient.address, METADATA_URI);
    });

    it("Should allow owner to withdraw payments", async function () {
      const contractBalance = await eduToken.balanceOf(await diplomaManager.getAddress());
      const initialOwnerBalance = await eduToken.balanceOf(owner.address);

      await diplomaManager.withdrawPayments(owner.address, contractBalance);
      
      expect(await eduToken.balanceOf(await diplomaManager.getAddress())).to.equal(0);
      expect(await eduToken.balanceOf(owner.address)).to.equal(initialOwnerBalance + contractBalance);
    });

    it("Should not allow non-owner to withdraw payments", async function () {
      const amount = ethers.parseEther("100");
      await expect(
        diplomaManager.connect(addr1).withdrawPayments(addr1.address, amount)
      ).to.be.revertedWithCustomError(diplomaManager, "OwnableUnauthorizedAccount");
    });

    it("Should fail withdrawal to zero address", async function () {
      await expect(
        diplomaManager.withdrawPayments(ethers.ZeroAddress, ISSUANCE_PRICE)
      ).to.be.revertedWith("DiplomaManager: invalid recipient");
    });
  });

  describe("ERC721 Enumerable", function () {
    it("Should track token ownership correctly", async function () {
      await diplomaManager.connect(issuer).issueDiploma(recipient.address, METADATA_URI);
      await diplomaManager.connect(issuer).issueDiploma(recipient.address, METADATA_URI);
      
      expect(await diplomaManager.balanceOf(recipient.address)).to.equal(2);
      expect(await diplomaManager.tokenOfOwnerByIndex(recipient.address, 0)).to.equal(1);
      expect(await diplomaManager.tokenOfOwnerByIndex(recipient.address, 1)).to.equal(2);
    });

    it("Should track total supply correctly", async function () {
      await diplomaManager.connect(issuer).issueDiploma(recipient.address, METADATA_URI);
      await diplomaManager.connect(issuer).issueDiploma(addr1.address, METADATA_URI);
      
      expect(await diplomaManager.totalSupply()).to.equal(2);
      expect(await diplomaManager.tokenByIndex(0)).to.equal(1);
      expect(await diplomaManager.tokenByIndex(1)).to.equal(2);
    });
  });
});

