import { ethers } from 'hardhat';

async function main() {
  const recipient = process.env.LOCAL_FUND_RECIPIENT || process.argv[2];
  if (!recipient || !ethers.isAddress(recipient)) throw new Error('Usage: npx hardhat run scripts/fund-local.ts --network localhost -- <wallet-address>');
  const network = await ethers.provider.getNetwork();
  if (network.chainId !== 31337n) throw new Error(`Refusing to fund chain ${network.chainId}; expected local Hardhat chain 31337`);
  const tokenAddress = process.env.TOKEN_CONTRACT_ADDRESS;
  if (!tokenAddress || !ethers.isAddress(tokenAddress)) throw new Error('Set TOKEN_CONTRACT_ADDRESS in the root .env file');
  const [funder] = await ethers.getSigners();
  const tx = await funder.sendTransaction({ to: recipient, value: ethers.parseEther('1') });
  await tx.wait();
  const token = await ethers.getContractAt('MockUSD', tokenAddress, funder);
  const mint = await token.mint(recipient, ethers.parseUnits('1000', 18));
  await mint.wait();
  console.log(`Funded ${recipient}`);
  console.log(`ETH tx: ${tx.hash}`);
  console.log(`dUSD tx: ${mint.hash}`);
  console.log('Amount: 1 local ETH and 1,000 dUSD');
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
