// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

contract PaymentProcessor is Ownable, Pausable {
    using SafeERC20 for IERC20;
    IERC20 public immutable token;
    uint256 public paymentCount;
    struct Payment { address sender; address recipient; uint256 amount; uint64 timestamp; }
    mapping(bytes32 => Payment) public payments;
    event PaymentProcessed(bytes32 indexed paymentId, address indexed sender, address indexed recipient, uint256 amount, uint64 timestamp);
    constructor(address tokenAddress) Ownable(msg.sender) {
        require(tokenAddress != address(0), "zero token"); token = IERC20(tokenAddress);
    }
    function pay(address recipient, uint256 amount, bytes32 paymentId) external whenNotPaused {
        require(recipient != address(0) && recipient != msg.sender, "invalid recipient");
        require(amount > 0, "amount must be positive");
        require(paymentId != bytes32(0) && payments[paymentId].sender == address(0), "invalid payment id");
        token.safeTransferFrom(msg.sender, recipient, amount);
        uint64 time = uint64(block.timestamp);
        payments[paymentId] = Payment(msg.sender, recipient, amount, time);
        paymentCount++;
        emit PaymentProcessed(paymentId, msg.sender, recipient, amount, time);
    }
    function pause() external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }
}
