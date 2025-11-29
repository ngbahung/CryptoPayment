// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title DiplomaManager
 * @dev ERC721 NFT contract for managing diplomas with payment requirement
 */
contract DiplomaManager is ERC721, ERC721URIStorage, ERC721Enumerable, AccessControl, Ownable {
    // Role definitions
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");

    // Payment token (EDU Token)
    IERC20 public paymentToken;
    
    // Price to issue a diploma (in wei, e.g., 100 EDU = 100 * 10^18)
    uint256 public issuancePrice;

    // Mapping from token ID to diploma info
    struct DiplomaInfo {
        address recipient;
        uint256 issueDate;
        bool isValid;
        uint16 graduationYear;
        uint8 majorCode;
        uint16 studentId;
    }
    
    mapping(uint256 => DiplomaInfo) public diplomaInfo;
    
    // Mapping to track used token IDs to prevent duplicates
    mapping(uint256 => bool) private _usedTokenIds;

    // Events
    event DiplomaIssued(uint256 indexed tokenId, address indexed recipient, string metadataURI, uint256 timestamp);
    event DiplomaVerified(uint256 indexed tokenId, address indexed verifier, bool isValid);
    event IssuancePriceUpdated(uint256 oldPrice, uint256 newPrice);
    event PaymentTokenUpdated(address oldToken, address newToken);

    /**
     * @dev Constructor
     */
    constructor() ERC721("Diploma NFT", "DIPLOMA") Ownable(msg.sender) {
        // Grant admin role to deployer
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(ISSUER_ROLE, msg.sender);
        
        // Default issuance price (100 EDU tokens)
        issuancePrice = 100 * 10**18;
    }
    
    /**
     * @dev Generate structured token ID from components
     * @param graduationYear Year of graduation (e.g., 2025)
     * @param majorCode Major/Department code (e.g., 14 for IT)
     * @param studentId Student sequence number (e.g., 59)
     * @return tokenId The generated token ID in format YYYYMMSSSS
     */
    function generateTokenId(uint16 graduationYear, uint8 majorCode, uint16 studentId) 
        public 
        pure 
        returns (uint256) 
    {
        require(graduationYear >= 2000 && graduationYear <= 9999, "DiplomaManager: invalid graduation year");
        require(majorCode <= 99, "DiplomaManager: major code must be 0-99");
        require(studentId <= 9999, "DiplomaManager: student ID must be 0-9999");
        
        // Format: YYYYMMSSSS
        // Example: 2025140059 = Year 2025, Major 14, Student 0059
        return (uint256(graduationYear) * 1000000) + (uint256(majorCode) * 10000) + uint256(studentId);
    }
    
    /**
     * @dev Check if a token ID is already used
     * @param tokenId The token ID to check
     * @return bool True if the token ID exists
     */
    function tokenIdExists(uint256 tokenId) public view returns (bool) {
        return _usedTokenIds[tokenId];
    }

    /**
     * @dev Issue a new diploma NFT with structured token ID
     * @param recipient Address to receive the diploma NFT (must have approved tokens)
     * @param metadataURI IPFS URI containing diploma metadata
     * @param graduationYear Year of graduation (e.g., 2025)
     * @param majorCode Major/Department code (e.g., 14 for IT)
     * @param studentId Student sequence number (e.g., 59)
     * @return tokenId The ID of the newly minted diploma
     * @notice Payment is deducted from the recipient's wallet, not the issuer's
     */
    function issueDiploma(
        address recipient, 
        string memory metadataURI,
        uint16 graduationYear,
        uint8 majorCode,
        uint16 studentId
    ) 
        external 
        onlyRole(ISSUER_ROLE) 
        returns (uint256) 
    {
        require(recipient != address(0), "DiplomaManager: invalid recipient");
        require(bytes(metadataURI).length > 0, "DiplomaManager: empty metadata URI");
        require(address(paymentToken) != address(0), "DiplomaManager: payment token not set");

        // Generate structured token ID
        uint256 tokenId = generateTokenId(graduationYear, majorCode, studentId);
        
        // Check if token ID already exists
        require(!_usedTokenIds[tokenId], "DiplomaManager: token ID already exists");
        require(_ownerOf(tokenId) == address(0), "DiplomaManager: token already minted");

        // Transfer payment from recipient (student) to contract
        // The recipient must have approved this contract to spend tokens
        require(
            paymentToken.transferFrom(recipient, address(this), issuancePrice),
            "DiplomaManager: payment transfer failed - check recipient balance and approval"
        );

        // Mint the NFT with specific token ID
        _safeMint(recipient, tokenId);
        _setTokenURI(tokenId, metadataURI);
        
        // Mark token ID as used
        _usedTokenIds[tokenId] = true;

        // Store diploma info
        diplomaInfo[tokenId] = DiplomaInfo({
            recipient: recipient,
            issueDate: block.timestamp,
            isValid: true,
            graduationYear: graduationYear,
            majorCode: majorCode,
            studentId: studentId
        });

        emit DiplomaIssued(tokenId, recipient, metadataURI, block.timestamp);

        return tokenId;
    }

    /**
     * @dev Issue multiple diplomas in a single batch transaction with structured token IDs
     * @param recipients Array of addresses to receive the diploma NFTs (each must have approved tokens)
     * @param metadataURIs Array of IPFS URIs containing diploma metadata
     * @param graduationYears Array of graduation years
     * @param majorCodes Array of major/department codes
     * @param studentIds Array of student sequence numbers
     * @return tokenIds Array of newly minted diploma token IDs
     * @notice Payment is deducted from each recipient's wallet, not the issuer's
     */
    function batchIssueDiploma(
        address[] memory recipients, 
        string[] memory metadataURIs,
        uint16[] memory graduationYears,
        uint8[] memory majorCodes,
        uint16[] memory studentIds
    ) 
        external 
        onlyRole(ISSUER_ROLE) 
        returns (uint256[] memory) 
    {
        require(recipients.length > 0, "DiplomaManager: empty recipients array");
        require(
            recipients.length == metadataURIs.length &&
            recipients.length == graduationYears.length &&
            recipients.length == majorCodes.length &&
            recipients.length == studentIds.length,
            "DiplomaManager: array length mismatch"
        );
        require(address(paymentToken) != address(0), "DiplomaManager: payment token not set");

        uint256[] memory tokenIds = new uint256[](recipients.length);
        
        for (uint256 i = 0; i < recipients.length; i++) {
            require(recipients[i] != address(0), "DiplomaManager: invalid recipient");
            require(bytes(metadataURIs[i]).length > 0, "DiplomaManager: empty metadata URI");
            
            // Generate structured token ID
            uint256 tokenId = generateTokenId(graduationYears[i], majorCodes[i], studentIds[i]);
            
            // Check if token ID already exists
            require(!_usedTokenIds[tokenId], "DiplomaManager: duplicate token ID in batch");
            require(_ownerOf(tokenId) == address(0), "DiplomaManager: token already minted");
            
            // Transfer payment from each recipient (student) to contract
            // Each recipient must have approved this contract to spend tokens
            require(
                paymentToken.transferFrom(recipients[i], address(this), issuancePrice),
                "DiplomaManager: batch payment transfer failed - check recipient balance and approval"
            );
            
            // Mint the NFT with specific token ID
            _safeMint(recipients[i], tokenId);
            _setTokenURI(tokenId, metadataURIs[i]);
            
            // Mark token ID as used
            _usedTokenIds[tokenId] = true;
            
            diplomaInfo[tokenId] = DiplomaInfo({
                recipient: recipients[i],
                issueDate: block.timestamp,
                isValid: true,
                graduationYear: graduationYears[i],
                majorCode: majorCodes[i],
                studentId: studentIds[i]
            });
            
            emit DiplomaIssued(tokenId, recipients[i], metadataURIs[i], block.timestamp);
            tokenIds[i] = tokenId;
        }
        
        return tokenIds;
    }

    /**
     * @dev Verify a diploma by token ID
     * @param tokenId The token ID to verify
     * @return isValid Whether the diploma is valid
     * @return owner The current owner of the diploma
     * @return metadataURI The IPFS URI of the diploma metadata
     * @return issueDate The timestamp when the diploma was issued
     */
    function verifyDiploma(uint256 tokenId) 
        external 
        view 
        returns (
            bool isValid,
            address owner,
            string memory metadataURI,
            uint256 issueDate
        ) 
    {
        require(_ownerOf(tokenId) != address(0), "DiplomaManager: diploma does not exist");

        DiplomaInfo memory info = diplomaInfo[tokenId];
        
        return (
            info.isValid,
            ownerOf(tokenId),
            tokenURI(tokenId),
            info.issueDate
        );
    }

    /**
     * @dev Get diploma information
     * @param tokenId The token ID to query
     * @return info The diploma information struct
     */
    function getDiplomaInfo(uint256 tokenId) external view returns (DiplomaInfo memory) {
        require(_ownerOf(tokenId) != address(0), "DiplomaManager: diploma does not exist");
        return diplomaInfo[tokenId];
    }

    /**
     * @dev Set the payment token address (admin only)
     * @param token Address of the ERC20 token to use for payment
     */
    function setPaymentToken(address token) external onlyRole(ADMIN_ROLE) {
        require(token != address(0), "DiplomaManager: invalid token address");
        address oldToken = address(paymentToken);
        paymentToken = IERC20(token);
        emit PaymentTokenUpdated(oldToken, token);
    }

    /**
     * @dev Set the issuance price (admin only)
     * @param price New price in wei (e.g., 100 * 10^18 for 100 tokens)
     */
    function setIssuancePrice(uint256 price) external onlyRole(ADMIN_ROLE) {
        uint256 oldPrice = issuancePrice;
        issuancePrice = price;
        emit IssuancePriceUpdated(oldPrice, price);
    }

    /**
     * @dev Add an issuer (admin only)
     * @param issuer Address to grant ISSUER_ROLE
     */
    function addIssuer(address issuer) external onlyRole(ADMIN_ROLE) {
        grantRole(ISSUER_ROLE, issuer);
    }

    /**
     * @dev Remove an issuer (admin only)
     * @param issuer Address to revoke ISSUER_ROLE from
     */
    function removeIssuer(address issuer) external onlyRole(ADMIN_ROLE) {
        revokeRole(ISSUER_ROLE, issuer);
    }

    /**
     * @dev Revoke a diploma (admin only)
     * @param tokenId The token ID to revoke
     */
    function revokeDiploma(uint256 tokenId) external onlyRole(ADMIN_ROLE) {
        require(_ownerOf(tokenId) != address(0), "DiplomaManager: diploma does not exist");
        diplomaInfo[tokenId].isValid = false;
    }

    /**
     * @dev Withdraw accumulated payment tokens (owner only)
     * @param to Address to send tokens to
     * @param amount Amount of tokens to withdraw
     */
    function withdrawPayments(address to, uint256 amount) external onlyOwner {
        require(to != address(0), "DiplomaManager: invalid recipient");
        require(address(paymentToken) != address(0), "DiplomaManager: payment token not set");
        require(
            paymentToken.transfer(to, amount),
            "DiplomaManager: withdrawal failed"
        );
    }

    // Required overrides for multiple inheritance

    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721URIStorage, ERC721Enumerable, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }

    function _update(address to, uint256 tokenId, address auth)
        internal
        override(ERC721, ERC721Enumerable)
        returns (address)
    {
        return super._update(to, tokenId, auth);
    }

    function _increaseBalance(address account, uint128 value)
        internal
        override(ERC721, ERC721Enumerable)
    {
        super._increaseBalance(account, value);
    }
}

