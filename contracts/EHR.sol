// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract EHR {
    struct Record {
        string recordHash;
        uint256 timestamp;
    }

    mapping(address => Record[]) private records;

    event RecordAdded(address indexed patient, string recordHash, uint256 timestamp);

    function addRecord(string memory _hash) public {
        uint256 ts = block.timestamp;
        records[msg.sender].push(Record(_hash, ts));
        emit RecordAdded(msg.sender, _hash, ts);
    }

    function getRecords(address _patient) public view returns (Record[] memory) {
        return records[_patient];
    }

    function getRecordCount(address _patient) public view returns (uint256) {
        return records[_patient].length;
    }
}
