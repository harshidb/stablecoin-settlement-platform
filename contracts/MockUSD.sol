// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @notice Test-only dollar-denominated token. This is not USDC and has no cash value.
contract MockUSD is ERC20, Ownable {
    constructor() ERC20("Demo Dollar", "dUSD") Ownable(msg.sender) {
        _mint(msg.sender, 1_000_000 * 10 ** decimals());
    }
    function mint(address to, uint256 amount) external onlyOwner {
        require(to != address(0), "zero recipient");
        _mint(to, amount);
    }
}
