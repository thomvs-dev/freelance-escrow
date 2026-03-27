import React, { useState, useEffect } from 'react';
import { StellarWalletsKit, WalletNetwork, allowAllModules } from '@creit.tech/stellar-wallets-kit';
import { SorobanRpc, TransactionBuilder, Networks, xdr, Address, nativeToScVal } from '@stellar/stellar-sdk';
import { Wallet, CheckCircle2, AlertCircle, Loader2, ArrowRightLeft } from 'lucide-react';

const CONTRACT_ID = 'CCWD65PQY7YBSVU2F5UXPVVNWJWNXIPYLEUMZ52NWP5NLZ4TDK4SOFLC';
const NATIVE_XLM = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC'; // Testnet XLM
const RPC_URL = 'https://soroban-testnet.stellar.org';

const kit = new StellarWalletsKit({
  network: WalletNetwork.TESTNET,
  selectedWalletId: 'freighter',
  modules: allowAllModules(),
});

function App() {
  const [address, setAddress] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle'|'pending'|'success'|'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [txHash, setTxHash] = useState('');

  // Form states
  const [view, setView] = useState<'client'|'freelancer'>('client');
  const [freelancerAddr, setFreelancerAddr] = useState('');
  const [depositAmount, setDepositAmount] = useState('100');

  useEffect(() => {
    // Check if Freighter is installed immediately to perhaps show an error
  }, []);

  const connectWallet = async () => {
    try {
      await kit.openModal({
        onWalletSelected: async (option) => {
          try {
            kit.setWallet(option.id);
            const pubKey = await kit.getPublicKey();
            setAddress(pubKey);
          } catch (error: any) {
            handleError(error);
          }
        }
      });
    } catch (error: any) {
      handleError(error);
    }
  };

  const disconnect = () => {
    setAddress('');
    setStatus('idle');
  };

  const handleError = (error: any) => {
    setStatus('error');
    const msg = error?.message || error?.toString() || 'Unknown error';
    if (msg.toLowerCase().includes('not installed') || msg.toLowerCase().includes('not found')) {
      setErrorMsg('WalletNotFound: Please install a Stellar wallet extension.');
    } else if (msg.toLowerCase().includes('rejected') || msg.toLowerCase().includes('user declined')) {
      setErrorMsg('TransactionRejected: You cancelled the request.');
    } else if (msg.toLowerCase().includes('balance')) {
      setErrorMsg('InsufficientBalance: Not enough XLM to complete.');
    } else {
      setErrorMsg(msg);
    }
  };

  const executeContractCall = async (method: string, args: xdr.ScVal[]) => {
    if (!address) return;
    setStatus('pending');
    setErrorMsg('');
    setTxHash('');

    try {
      const server = new SorobanRpc.Server(RPC_URL);
      const source = await server.getAccount(address);
      
      let tx = new TransactionBuilder(source, {
        fee: '100000',
        networkPassphrase: Networks.TESTNET,
      })
      .addOperation(
        // We use stellar-sdk strictly.
        xdr.Operation.invokeHostFunction({
          hostFunction: xdr.HostFunction.hostFunctionTypeInvokeContract(
            new xdr.InvokeContractArgs({
              contractAddress: Address.fromString(CONTRACT_ID).toScAddress(),
              functionName: method,
              args: args,
            })
          ),
          auth: []
        })
      )
      .setTimeout(30)
      .build();

      const preparedTx = await server.prepareTransaction(tx);
      const signedXdr = await kit.signTransaction(preparedTx.toXDR());
      const signedTx = TransactionBuilder.fromXDR(signedXdr.signedTxXdr, Networks.TESTNET);
      
      const sendResponse = await server.sendTransaction(signedTx);
      
      if (sendResponse.status === 'PENDING') {
        setTxHash(sendResponse.hash);
        // Wait for confirmation
        let getResponse = await server.getTransaction(sendResponse.hash);
        while (getResponse.status === 'NOT_FOUND' || getResponse.status === 'PENDING') {
          await new Promise(r => setTimeout(r, 2000));
          getResponse = await server.getTransaction(sendResponse.hash);
        }
        
        if (getResponse.status === 'SUCCESS') {
          setStatus('success');
        } else {
          throw new Error('Transaction failed on-chain.');
        }
      } else {
        throw new Error(sendResponse.errorResult?.toString() || 'Submit failed');
      }
    } catch (error: any) {
      handleError(error);
    }
  };

  const handleDeposit = () => {
    if (!freelancerAddr || !depositAmount) return handleError(new Error('Fill all fields'));
    // deposit(env, client, freelancer, token, amount)
    executeContractCall('deposit', [
      Address.fromString(address).toScVal(),
      Address.fromString(freelancerAddr).toScVal(),
      Address.fromString(NATIVE_XLM).toScVal(),
      nativeToScVal(Number(depositAmount) * 10000000, {type: 'i128'}), // XLM decimals
    ]);
  };

  const handleApprove = () => executeContractCall('approve_work', [Address.fromString(address).toScVal()]);
  const handleRefund = () => executeContractCall('refund', [Address.fromString(address).toScVal()]);
  const handleClaim = () => executeContractCall('claim', [Address.fromString(address).toScVal()]);

  return (
    <div className="container" style={{ margin: '0 auto', maxWidth: '800px', padding: '32px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '48px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>⛻</div>
          Stellar Escrow
        </h1>
        {address ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <span className="badge badge-success" style={{ fontSize: '10px' }}>{address.slice(0,6)}...{address.slice(-4)}</span>
            <button className="btn btn-primary" style={{ fontSize: '12px', padding: '6px 12px' }} onClick={disconnect}>Disconnect</button>
          </div>
        ) : (
          <button className="btn btn-primary" onClick={connectWallet}>
            <Wallet size={16} /> Connect Wallet
          </button>
        )}
      </header>

      <div style={{ display: 'flex', gap: '16px', marginBottom: '32px' }}>
        <button className={`btn ${view === 'client' ? 'btn-primary' : 'bg-transparent'}`} style={{ flex: 1, border: view !== 'client' ? '1px solid var(--border)' : 'none' }} onClick={() => setView('client')}>Client View</button>
        <button className={`btn ${view === 'freelancer' ? 'btn-primary' : 'bg-transparent'}`} style={{ flex: 1, border: view !== 'freelancer' ? '1px solid var(--border)' : 'none' }} onClick={() => setView('freelancer')}>Freelancer View</button>
      </div>

      <main className="glass-card">
        {!address ? (
          <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-muted)' }}>
            <Wallet size={48} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
            <p>Connect your wallet to manage escrows.</p>
          </div>
        ) : view === 'client' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, borderBottom: '1px solid var(--border)', paddingBottom: '8px', margin: 0 }}>Client Escrow Dashboard</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-muted)', marginBottom: '4px' }}>Freelancer Address</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="G..." 
                  value={freelancerAddr}
                  onChange={(e) => setFreelancerAddr(e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-muted)', marginBottom: '4px' }}>Amount (XLM)</label>
                <input 
                  type="number" 
                  className="input-field" 
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                />
              </div>
              <button 
                className="btn btn-primary" 
                style={{ width: '100%', marginTop: '8px' }}
                onClick={handleDeposit}
                disabled={status === 'pending'}
              >
                {status === 'pending' ? <Loader2 style={{ animation: 'spin 1s linear infinite' }} /> : 'Lock Funds in Escrow'}
              </button>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '24px', marginTop: '24px', display: 'flex', gap: '16px' }}>
              <button className="btn" style={{ flex: 1, background: 'var(--success)', color: 'white' }} onClick={handleApprove} disabled={status === 'pending'}>
                Approve Work
              </button>
              <button className="btn" style={{ flex: 1, background: 'var(--bg-dark)', color: 'white', border: '1px solid var(--border)' }} onClick={handleRefund} disabled={status === 'pending'}>
                Refund / Dispute
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 600, borderBottom: '1px solid var(--border)', paddingBottom: '8px', margin: 0 }}>Freelancer Dashboard</h2>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>When your client approves the work, you can claim the locked funds directly into your wallet.</p>
            <button 
              className="btn btn-primary" 
              style={{ width: '100%', padding: '16px', fontSize: '18px' }}
              onClick={handleClaim}
              disabled={status === 'pending'}
            >
               {status === 'pending' ? <Loader2 style={{ animation: 'spin 1s linear infinite' }} /> : 'Claim Escrow Funds'}
            </button>
          </div>
        )}
      </main>

      {status !== 'idle' && (
        <div className="toast" style={{ borderColor: status === 'error' ? 'var(--danger)' : status === 'success' ? 'var(--success)' : 'var(--primary)' }}>
          {status === 'pending' && <Loader2 style={{ color: 'var(--primary)', animation: 'spin 1s linear infinite' }} />}
          {status === 'success' && <CheckCircle2 style={{ color: 'var(--success)' }} />}
          {status === 'error' && <AlertCircle style={{ color: 'var(--danger)' }} />}
          
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: 600, fontSize: '14px' }}>
              {status === 'pending' ? 'Transaction Pending...' : 
               status === 'success' ? 'Transaction Successful!' : 
               'Transaction Failed'}
            </span>
            {errorMsg && <span style={{ fontSize: '12px', color: 'var(--danger)', marginTop: '4px', maxWidth: '250px' }}>{errorMsg}</span>}
            {txHash && status === 'success' && (
              <a href={`https://stellar.expert/explorer/testnet/tx/${txHash}`} target="_blank" rel="noreferrer" style={{ fontSize: '12px', color: 'var(--primary)', textDecoration: 'none', marginTop: '4px' }}>
                View on Stellar Expert
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
