// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/token/common/ERC2981.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

/**
 * @title NFT
 * @dev ERC-721 NFT contract with EIP-2981 royalty support.
 *      Each minted token stores its metadata URI on-chain and
 *      automatically approves the marketplace contract for transfers.
 */
contract NFT is ERC721URIStorage, ERC2981 {
    using Counters for Counters.Counter;
    Counters.Counter private _tokenIds;

    /// @notice Address of the marketplace contract (auto-approved on mint)
    address public marketplaceAddress;

    /// @notice Emitted when a new token is minted
    event TokenMinted(uint256 indexed tokenId, string tokenURI, address indexed creator);

    /**
     * @param _marketplaceAddress The marketplace contract address that
     *        will be approved to transfer tokens on behalf of minters.
     */
    constructor(address _marketplaceAddress) ERC721("MetaCanvas NFT", "MCNFT") {
        marketplaceAddress = _marketplaceAddress;
    }

    /**
     * @notice Mint a new NFT with metadata URI and royalty configuration.
     * @param _tokenURI  IPFS URI pointing to the token's metadata JSON.
     * @param royaltyFee Royalty percentage in basis points (e.g., 250 = 2.5%).
     * @return The newly minted token ID.
     */
    function mintToken(
        string memory _tokenURI,
        uint96 royaltyFee
    ) public returns (uint256) {
        require(royaltyFee <= 1000, "Royalty fee cannot exceed 10%");

        _tokenIds.increment();
        uint256 newTokenId = _tokenIds.current();

        _mint(msg.sender, newTokenId);
        _setTokenURI(newTokenId, _tokenURI);

        // Set EIP-2981 royalty: creator receives royaltyFee basis points on each sale
        _setTokenRoyalty(newTokenId, msg.sender, royaltyFee);

        // Approve the marketplace to transfer this owner's tokens (skip if already approved)
        if (!isApprovedForAll(msg.sender, marketplaceAddress)) {
            setApprovalForAll(marketplaceAddress, true);
        }

        emit TokenMinted(newTokenId, _tokenURI, msg.sender);
        return newTokenId;
    }

    /**
     * @notice Returns the current token count (last minted ID).
     */
    function getCurrentTokenId() public view returns (uint256) {
        return _tokenIds.current();
    }

    /**
     * @dev Required override for ERC721URIStorage + ERC2981 supportsInterface.
     */
    function supportsInterface(
        bytes4 interfaceId
    ) public view override(ERC721URIStorage, ERC2981) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
