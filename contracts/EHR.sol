// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract EHR {

    struct Record {
        string recordHash;
        uint timestamp;
    }

    mapping(address => Record[]) private records;

    function addRecord(string memory _hash) public {
        records[msg.sender].push(Record(_hash, block.timestamp));
    }

    function getRecords(address _patient) public view returns (Record[] memory) {
        return records[_patient];
    }
}

