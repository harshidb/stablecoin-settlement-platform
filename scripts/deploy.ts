import { ethers } from 'hardhat';
async function main(){
 const [deployer]=await ethers.getSigners();console.log('Deploying with',deployer.address);
 const Token=await ethers.getContractFactory('MockUSD');const token=await Token.deploy();await token.waitForDeployment();
 const Processor=await ethers.getContractFactory('PaymentProcessor');const processor=await Processor.deploy(await token.getAddress());await processor.waitForDeployment();
 console.log('TOKEN_CONTRACT_ADDRESS='+await token.getAddress());console.log('PAYMENT_CONTRACT_ADDRESS='+await processor.getAddress());
 console.log('Deployer dUSD balance:',(await token.balanceOf(deployer.address)).toString());
}
main().catch(e=>{console.error(e);process.exitCode=1});
