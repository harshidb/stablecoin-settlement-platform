import dotenv from 'dotenv';
dotenv.config({path:process.env.ENV_FILE||'../.env'});
import express from 'express';
import cors from 'cors';
import initSqlJs from 'sql.js';
import { JsonRpcProvider, Interface, id } from 'ethers';
import fs from 'node:fs';

async function main(){
const app=express(); app.use(cors()); app.use(express.json());
const dbPath=process.env.DATABASE_PATH||'./payments.sqlite';
const SQL=await initSqlJs();
const db=fs.existsSync(dbPath)?new SQL.Database(fs.readFileSync(dbPath)):new SQL.Database();
db.run(`CREATE TABLE IF NOT EXISTS payments(hash TEXT PRIMARY KEY, sender TEXT, recipient TEXT, amount TEXT, status TEXT, created_at TEXT, block_number INTEGER)`);
const save=()=>fs.writeFileSync(dbPath,Buffer.from(db.export()));
const provider=new JsonRpcProvider(process.env.RPC_URL||process.env.BASE_SEPOLIA_RPC_URL||'https://sepolia.base.org');
const chainId=(process.env.RPC_URL||'').includes('127.0.0.1:8545')?31337:Number(process.env.CHAIN_ID||84532);
const abi=['event PaymentProcessed(bytes32 indexed paymentId,address indexed sender,address indexed recipient,uint256 amount,uint64 timestamp)'];
const iface=new Interface(abi);
app.get('/api/health',(_req,res)=>res.json({ok:true,chain:chainId===31337?'hardhat-local':'base-sepolia',chainId}));
app.get('/api/stats',(_req,res)=>{
 const q=db.exec('SELECT status, COUNT(*) AS n FROM payments GROUP BY status'); const counts:Record<string,number>={};
 for(const r of q[0]?.values||[]) counts[String(r[0])]=Number(r[1]);
 res.json({total:Object.values(counts).reduce((a,b)=>a+b,0),confirmed:counts.confirmed||0,pending:counts.pending||0,failed:counts.failed||0});
});
app.get('/api/payments',(_req,res)=>{
 const q=db.exec('SELECT hash,sender,recipient,amount,status,created_at,block_number FROM payments ORDER BY created_at DESC LIMIT 200');
 res.json((q[0]?.values||[]).map((row)=>({hash:row[0],sender:row[1],recipient:row[2],amount:row[3],status:row[4],createdAt:row[5],blockNumber:row[6]})));
});
app.get('/api/payments/:hash', (req,res)=>{
 const s=db.prepare('SELECT hash,sender,recipient,amount,status,created_at,block_number FROM payments WHERE hash=?');
 s.bind([req.params.hash]); const item=s.step()?s.getAsObject():null;s.free();
 item?res.json(item):res.status(404).json({error:'Payment not found'});
});
app.post('/api/payments',async(req,res)=>{
 const {hash,sender,recipient,amount}=req.body||{};
 if(typeof hash!=='string'||!/^0x[\da-fA-F]{64}$/.test(hash)||typeof sender!=='string'||typeof recipient!=='string'||typeof amount!=='string') return res.status(400).json({error:'Invalid payment metadata'});
 try {
  const receipt=await provider.getTransactionReceipt(hash);
  const status=receipt?(receipt.status===1?'confirmed':'failed'):'pending';
  db.run('INSERT OR REPLACE INTO payments VALUES(?,?,?,?,?,?,?)',[hash,sender.toLowerCase(),recipient.toLowerCase(),amount,status,new Date().toISOString(),receipt?.blockNumber??null]);save();
  res.status(201).json({hash,status,blockNumber:receipt?.blockNumber??null});
 } catch {res.status(503).json({error:'Could not check transaction on Base Sepolia'});}
});
app.post('/api/payments/:hash/refresh',async(req,res)=>{
 try {const receipt=await provider.getTransactionReceipt(req.params.hash); const status=receipt?(receipt.status===1?'confirmed':'failed'):'pending';
 db.run('UPDATE payments SET status=?,block_number=? WHERE hash=?',[status,receipt?.blockNumber??null,req.params.hash]);save();res.json({hash:req.params.hash,status,blockNumber:receipt?.blockNumber??null});}
 catch {res.status(503).json({error:'RPC unavailable'});}
});
// Optional event indexer: scans recent blocks on startup. The transaction receipt remains authoritative.
async function indexRecent(){const address=process.env.PAYMENT_CONTRACT_ADDRESS;if(!address)return;
 try {const tip=await provider.getBlockNumber();const logs=await provider.getLogs({address,fromBlock:Math.max(0,tip-5000),toBlock:tip,topics:[id('PaymentProcessed(bytes32,address,address,uint256,uint64)')]});
 for(const log of logs){const p=iface.parseLog(log);if(!p)continue;const receipt=await provider.getTransactionReceipt(log.transactionHash);db.run('INSERT OR IGNORE INTO payments VALUES(?,?,?,?,?,?,?)',[log.transactionHash,p.args.sender.toLowerCase(),p.args.recipient.toLowerCase(),p.args.amount.toString(),'confirmed',new Date(Number(p.args.timestamp)*1000).toISOString(),receipt?.blockNumber??log.blockNumber]);}save();}catch(e){console.error('Indexer unavailable:',(e as Error).message);}
}
const port=Number(process.env.PORT||4000);app.listen(port,()=>console.log(`Payments API listening on :${port}`));void indexRecent();
}
main().catch((e)=>{console.error('API startup failed',e);process.exitCode=1});
