const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { anyValue } = require("@nomicfoundation/hardhat-chai-matchers/withArgs");
const { expect } = require("chai");

describe("EHR", function () {
  async function deployEHRFixture() {
    const [owner, patient1, patient2] = await ethers.getSigners();
    const EHR = await ethers.getContractFactory("EHR");
    const ehr = await EHR.deploy();
    return { ehr, owner, patient1, patient2 };
  }

  describe("Deployment", function () {
    it("Should deploy successfully", async function () {
      const { ehr } = await loadFixture(deployEHRFixture);
      expect(await ehr.getAddress()).to.be.properAddress;
    });
  });

  describe("addRecord", function () {
    it("Should add a record for the caller", async function () {
      const { ehr, patient1 } = await loadFixture(deployEHRFixture);
      await ehr.connect(patient1).addRecord("QmTestHash123");

      const records = await ehr.getRecords(patient1.address);
      expect(records.length).to.equal(1);
      expect(records[0].recordHash).to.equal("QmTestHash123");
    });

    it("Should emit a RecordAdded event", async function () {
      const { ehr, patient1 } = await loadFixture(deployEHRFixture);
      await expect(ehr.connect(patient1).addRecord("QmTestHash456"))
        .to.emit(ehr, "RecordAdded")
        .withArgs(patient1.address, "QmTestHash456", anyValue);
    });

    it("Should add multiple records for the same patient", async function () {
      const { ehr, patient1 } = await loadFixture(deployEHRFixture);
      await ehr.connect(patient1).addRecord("hash1");
      await ehr.connect(patient1).addRecord("hash2");
      await ehr.connect(patient1).addRecord("hash3");

      const records = await ehr.getRecords(patient1.address);
      expect(records.length).to.equal(3);
      expect(records[0].recordHash).to.equal("hash1");
      expect(records[1].recordHash).to.equal("hash2");
      expect(records[2].recordHash).to.equal("hash3");
    });

    it("Should keep records separate per patient", async function () {
      const { ehr, patient1, patient2 } = await loadFixture(deployEHRFixture);
      await ehr.connect(patient1).addRecord("patient1Hash");
      await ehr.connect(patient2).addRecord("patient2Hash");

      const records1 = await ehr.getRecords(patient1.address);
      const records2 = await ehr.getRecords(patient2.address);

      expect(records1.length).to.equal(1);
      expect(records2.length).to.equal(1);
      expect(records1[0].recordHash).to.equal("patient1Hash");
      expect(records2[0].recordHash).to.equal("patient2Hash");
    });
  });

  describe("getRecords", function () {
    it("Should return empty array for address with no records", async function () {
      const { ehr, patient1 } = await loadFixture(deployEHRFixture);
      const records = await ehr.getRecords(patient1.address);
      expect(records.length).to.equal(0);
    });

    it("Should include timestamps", async function () {
      const { ehr, patient1 } = await loadFixture(deployEHRFixture);
      await ehr.connect(patient1).addRecord("hashWithTime");

      const records = await ehr.getRecords(patient1.address);
      expect(records[0].timestamp).to.be.greaterThan(0);
    });
  });

  describe("getRecordCount", function () {
    it("Should return 0 for address with no records", async function () {
      const { ehr, patient1 } = await loadFixture(deployEHRFixture);
      expect(await ehr.getRecordCount(patient1.address)).to.equal(0);
    });

    it("Should return correct count after adding records", async function () {
      const { ehr, patient1 } = await loadFixture(deployEHRFixture);
      await ehr.connect(patient1).addRecord("h1");
      await ehr.connect(patient1).addRecord("h2");
      expect(await ehr.getRecordCount(patient1.address)).to.equal(2);
    });
  });
});

async function getBlockTimestamp() {
  const block = await ethers.provider.getBlock("latest");
  return block.timestamp;
}
