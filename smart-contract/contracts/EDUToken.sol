// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title EDUToken
 * @dev ERC20 token used for payment in the diploma issuance system
 */
contract EDUToken is ERC20, Ownable {
    /**
     * @dev Constructor that mints initial supply to the deployer
     * @param initialSupply The initial token supply (in whole tokens, will be converted to wei)
     */
    constructor(uint256 initialSupply) ERC20("Education Token", "EDU") Ownable(msg.sender) {
        // Mint initial supply to the deployer (multiply by 10^18 to get wei amount)
        _mint(msg.sender, initialSupply * 10**decimals());
    }

    /**
     * @dev Allows owner to mint additional tokens if needed
     * @param to Address to receive the minted tokens
     * @param amount Amount of tokens to mint (in wei)
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }

    /**
     * @dev Allows owner to burn tokens from any address (for emergency purposes)
     * @param from Address to burn tokens from
     * @param amount Amount of tokens to burn (in wei)
     */
    function burn(address from, uint256 amount) external onlyOwner {
        _burn(from, amount);
    }
}

