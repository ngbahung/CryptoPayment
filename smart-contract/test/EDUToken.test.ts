import { expect } from "chai";
import { network } from "hardhat";
import type { EDUToken } from "../types/ethers-contracts/index.js";

const { ethers } = await network.connect();

describe("EDUToken", function () {
  let eduToken: EDUToken;
  let owner: Awaited<ReturnType<typeof ethers.getSigners>>[0];
  let addr1: Awaited<ReturnType<typeof ethers.getSigners>>[0];
  let addr2: Awaited<ReturnType<typeof ethers.getSigners>>[0];

  const INITIAL_SUPPLY = 1000000n; // 1 million tokens

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();

    const EDUTokenFactory = await ethers.getContractFactory("EDUToken");
    eduToken = await EDUTokenFactory.deploy(INITIAL_SUPPLY);
    await eduToken.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the correct name and symbol", async function () {
      expect(await eduToken.name()).to.equal("Education Token");
      expect(await eduToken.symbol()).to.equal("EDU");
    });

    it("Should mint initial supply to owner", async function () {
      const ownerBalance = await eduToken.balanceOf(owner.address);
      const totalSupply = await eduToken.totalSupply();
      expect(ownerBalance).to.equal(ethers.parseEther(INITIAL_SUPPLY.toString()));
      expect(totalSupply).to.equal(ethers.parseEther(INITIAL_SUPPLY.toString()));
    });

    it("Should set the correct owner", async function () {
      expect(await eduToken.owner()).to.equal(owner.address);
    });
  });

  describe("Transfers", function () {
    it("Should transfer tokens between accounts", async function () {
      const transferAmount = ethers.parseEther("100");
      
      await eduToken.transfer(addr1.address, transferAmount);
      expect(await eduToken.balanceOf(addr1.address)).to.equal(transferAmount);

      await eduToken.connect(addr1).transfer(addr2.address, transferAmount);
      expect(await eduToken.balanceOf(addr2.address)).to.equal(transferAmount);
      expect(await eduToken.balanceOf(addr1.address)).to.equal(0);
    });

    it("Should fail if sender doesn't have enough tokens", async function () {
      const initialOwnerBalance = await eduToken.balanceOf(owner.address);
      
      try {
        await eduToken.connect(addr1).transfer(owner.address, ethers.parseEther("1"));
        expect.fail("Transaction should have reverted");
      } catch (error: any) {
        expect(error.message || error.toString()).to.include("revert");
      }

      expect(await eduToken.balanceOf(owner.address)).to.equal(initialOwnerBalance);
    });
  });

  describe("Allowances", function () {
    it("Should approve and transfer tokens", async function () {
      const approvalAmount = ethers.parseEther("100");
      
      await eduToken.approve(addr1.address, approvalAmount);
      expect(await eduToken.allowance(owner.address, addr1.address)).to.equal(approvalAmount);

      await eduToken.connect(addr1).transferFrom(owner.address, addr2.address, approvalAmount);
      expect(await eduToken.balanceOf(addr2.address)).to.equal(approvalAmount);
    });

    it("Should fail if spender exceeds allowance", async function () {
      const approvalAmount = ethers.parseEther("50");
      const transferAmount = ethers.parseEther("100");
      
      await eduToken.approve(addr1.address, approvalAmount);

      try {
        await eduToken.connect(addr1).transferFrom(owner.address, addr2.address, transferAmount);
        expect.fail("Transaction should have reverted");
      } catch (error: any) {
        expect(error.message || error.toString()).to.include("revert");
      }
    });
  });

  describe("Minting", function () {
    it("Should allow owner to mint new tokens", async function () {
      const mintAmount = ethers.parseEther("1000");
      const initialSupply = await eduToken.totalSupply();

      await eduToken.mint(addr1.address, mintAmount);
      
      expect(await eduToken.balanceOf(addr1.address)).to.equal(mintAmount);
      expect(await eduToken.totalSupply()).to.equal(initialSupply + mintAmount);
    });

    it("Should not allow non-owner to mint tokens", async function () {
      const mintAmount = ethers.parseEther("1000");

      await expect(
        eduToken.connect(addr1).mint(addr2.address, mintAmount)
      ).to.be.revertedWithCustomError(eduToken, "OwnableUnauthorizedAccount");
    });
  });

  describe("Burning", function () {
    it("Should allow owner to burn tokens", async function () {
      const burnAmount = ethers.parseEther("100");
      
      // First transfer some tokens to addr1
      await eduToken.transfer(addr1.address, burnAmount);
      const initialBalance = await eduToken.balanceOf(addr1.address);
      const initialSupply = await eduToken.totalSupply();

      await eduToken.burn(addr1.address, burnAmount);
      
      expect(await eduToken.balanceOf(addr1.address)).to.equal(initialBalance - burnAmount);
      expect(await eduToken.totalSupply()).to.equal(initialSupply - burnAmount);
    });

    it("Should not allow non-owner to burn tokens", async function () {
      const burnAmount = ethers.parseEther("100");
      await eduToken.transfer(addr1.address, burnAmount);

      await expect(
        eduToken.connect(addr1).burn(addr1.address, burnAmount)
      ).to.be.revertedWithCustomError(eduToken, "OwnableUnauthorizedAccount");
    });
  });
});

