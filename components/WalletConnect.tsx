import React, { useState, useEffect } from 'react';
import { Wallet, ExternalLink, Copy, Check, LogOut, Coins } from 'lucide-react';
import { walletAPI } from '../services/wallet';
import TipSenderHistory from './TipSenderHistory';

interface WalletConnectProps {
  onConnect?: (address: string) => void;
  onDisconnect?: () => void;
}

interface TokenBalance {
  symbol: string;
  name: string;
  balance: string;
  logo: string;
  usdValue: string;
}

export const WalletConnect: React.FC<WalletConnectProps> = ({ onConnect, onDisconnect }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [balances, setBalances] = useState<TokenBalance[]>([]);
  const [totalUSD, setTotalUSD] = useState('0.00');
  const [showDropdown, setShowDropdown] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    // Check if wallet was previously connected
    try {
      const savedWallet = localStorage?.getItem?.('walletAddress');
      if (savedWallet) {
        setWalletAddress(savedWallet);
        setIsConnected(true);
        fetchBalances(savedWallet).catch(err => console.warn('Failed to restore balances:', err));
      }
    } catch (err) {
      console.warn('localStorage unavailable:', err);
    }
  }, []);

  const connectWallet = async () => {
    setIsConnecting(true);
    try {
      // Check if MetaMask is installed
      if (typeof window?.ethereum === 'undefined') {
        try { alert('Please install MetaMask or another Web3 wallet'); }
        catch (err) { console.warn('Could not show alert:', err); }
        try { window?.open?.('https://metamask.io', '_blank'); }
        catch (err) { console.warn('Could not open Metamask URL:', err); }
        return;
      }

      // Request account access with safety
      const accounts = await window.ethereum?.request?.({ method: 'eth_requestAccounts' }) || [];
      const address = accounts?.[0];
      
      if (!address) {
        alert('No wallet address returned. Please try again.');
        return;
      }

      const chainId = await window.ethereum.request({ method: 'eth_chainId' });
      if (chainId !== '0x14a34') {
        try {
          await window.ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: '0x14a34' }] });
        } catch (switchError: any) {
          if (switchError?.code !== 4902) throw switchError;
          await window.ethereum.request({ method: 'wallet_addEthereumChain', params: [{
            chainId: '0x14a34', chainName: 'Base Sepolia', nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
            rpcUrls: ['https://sepolia.base.org'], blockExplorerUrls: ['https://sepolia.basescan.org']
          }] });
        }
      }

      // Get nonce from backend
      const nonceResponse = await walletAPI.getNonce(address);
      
      // Sign message
      const message = nonceResponse.message;
      const signature = await window.ethereum.request({
        method: 'personal_sign',
        params: [message, address]
      });

      // The wallet control is rendered inside an authenticated session. Bind
      // the signed address to that account; never replace the user's JWT or
      // silently switch them to a wallet-created identity.
      const connectResponse = await walletAPI.connect(address, signature, nonceResponse.challengeId);
      if (!connectResponse?.walletAddress) throw new Error('Backend failed to connect the signed wallet');

      // Save token and wallet with error handling for localStorage
      try {
        localStorage?.setItem?.('walletAddress', address);
      } catch (err) {
        console.warn('Could not save wallet to localStorage:', err);
      }
      
      setWalletAddress(address);
      setIsConnected(true);
      onConnect?.(address);
      
      // Fetch balances with error handling
      try {
        await fetchBalances(address);
      } catch (err) {
        console.warn('Initial balance fetch failed, wallet still connected:', err);
      }
      
    } catch (error) {
      console.error('Wallet Connection Error:', error);
      try {
        alert(`Failed to connect wallet: ${error instanceof Error ? error.message : 'Unknown error'}`);
      } catch (err) {
        console.warn('Could not show error alert:', err);
      }
    } finally {
      setIsConnecting(false);
    }
  };

  const fetchBalances = async (address: string): Promise<void> => {
    try {
      const response = await walletAPI.getBalance();
      if (!response?.balances || typeof response.balances !== 'object') {
        throw new Error('Invalid balances response');
      }

      const safeFloat = (val: any): number => {
        const num = parseFloat(val);
        return isNaN(num) ? 0 : num;
      };

      const tokens = [
        { symbol: 'ETH', name: 'Ethereum', balance: String(response.balances.ETH || '0'), logo: 'https://cryptologos.cc/logos/ethereum-eth-logo.png', usdValue: (safeFloat(response.balances.ETH) * 3500).toFixed(2) },
        { symbol: 'USDC', name: 'USD Coin', balance: String(response.balances.USDC || '0'), logo: 'https://cryptologos.cc/logos/usd-coin-usdc-logo.png', usdValue: String(response.balances.USDC || '0') },
        { symbol: 'USDT', name: 'Tether', balance: String(response.balances.USDT || '0'), logo: 'https://cryptologos.cc/logos/tether-usdt-logo.png', usdValue: String(response.balances.USDT || '0') },
        { symbol: 'MATIC', name: 'Polygon', balance: String(response.balances.MATIC || '0'), logo: 'https://cryptologos.cc/logos/polygon-matic-logo.png', usdValue: (safeFloat(response.balances.MATIC) * 0.5).toFixed(2) },
        { symbol: 'SOL', name: 'Solana', balance: String(response.balances.SOL || '0'), logo: 'https://cryptologos.cc/logos/solana-sol-logo.png', usdValue: (safeFloat(response.balances.SOL) * 150).toFixed(2) }
      ];

      setBalances(tokens);
      setTotalUSD(response.totalUSD || '0.00');
    } catch (error) {
      console.error('Fetch Balances Error:', error);
      // On error, set empty balances so UI doesn't crash
      setBalances([]);
      setTotalUSD('0.00');
    }
  };

  const disconnectWallet = async () => {
    try {
      await walletAPI.disconnect();
    } catch (err) {
      console.warn('Could not disconnect wallet from backend:', err);
      // Continue anyway - we're removing local state regardless
    }
    
    try {
      localStorage?.removeItem?.('walletAddress');
    } catch (err) {
      console.warn('Could not clear localStorage wallet:', err);
    }
    
    setIsConnected(false);
    setWalletAddress('');
    setBalances([]);
    onDisconnect?.();
  };

  const copyAddress = () => {
    navigator.clipboard.writeText(walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  if (!isConnected) {
    return (
      <button
        onClick={connectWallet}
        disabled={isConnecting}
        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-yellow-500 
                 text-white rounded-lg hover:from-orange-400 hover:to-yellow-400 
                 transition-all duration-300 disabled:opacity-50 font-medium"
      >
        {isConnecting ? (
          <>
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <span>Connecting...</span>
          </>
        ) : (
          <>
            <Wallet className="w-5 h-5" />
            <span>Connect Wallet</span>
          </>
        )}
      </button>
    );
  }

  return (
    <div className="relative">
      {/* Connected Button */}
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-2 px-4 py-2 bg-gray-800 border border-gray-700 
                 text-white rounded-lg hover:bg-gray-700 transition-colors"
      >
        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
        <span className="font-medium">{formatAddress(walletAddress)}</span>
        <Coins className="w-4 h-4 text-yellow-500" />
      </button>

      {/* Dropdown */}
      {showDropdown && (
        <div className="absolute right-0 mt-2 w-80 bg-gray-900 border border-gray-700 
                      rounded-xl shadow-2xl overflow-hidden z-50">
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-orange-500/20 to-yellow-500/20 border-b border-gray-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="w-5 h-5 text-orange-400" />
                <span className="font-semibold text-white">My Wallet</span>
              </div>
              <button
                onClick={copyAddress}
                className="p-1 hover:bg-white/10 rounded transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-gray-400" />}
              </button>
            </div>
            <p className="mt-1 text-sm text-gray-400 font-mono">{walletAddress}</p>
          </div>

          {/* Balance Summary */}
          <div className="p-4 border-b border-gray-700">
            <p className="text-sm text-gray-400">Total Balance</p>
            <p className="text-2xl font-bold text-white">${totalUSD}</p>
          </div>

          {/* Token List */}
          <div className="max-h-48 overflow-y-auto">
            {balances.map((token) => (
              <div
                key={token.symbol}
                className="flex items-center justify-between p-3 hover:bg-gray-800 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <img src={token.logo} alt={token.symbol} className="w-8 h-8 rounded-full" />
                  <div>
                    <p className="font-medium text-white">{token.symbol}</p>
                    <p className="text-xs text-gray-400">{token.name}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-white">{parseFloat(token.balance).toFixed(4)}</p>
                  <p className="text-xs text-gray-400">${parseFloat(token.usdValue).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="px-4 pb-2">
            <p className="text-[10px] text-amber-400/90">Base Sepolia testnet — balances shown for review only.</p>
            <TipSenderHistory />
          </div>

          {/* Actions */}
          <div className="p-4 border-t border-gray-700 space-y-2">
            <button
              onClick={() => setShowDetails(true)}
              className="w-full flex items-center justify-center gap-2 py-2 bg-gray-800 
                       rounded-lg text-white hover:bg-gray-700 transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              View on Explorer
            </button>
            <button
              onClick={disconnectWallet}
              className="w-full flex items-center justify-center gap-2 py-2 bg-red-600/20 
                       border border-red-600/50 rounded-lg text-red-400 hover:bg-red-600/30 
                       transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Disconnect
            </button>
          </div>
        </div>
      )}

      {/* Transaction History Modal */}
      {showDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
          <div className="bg-gray-900 w-full max-w-lg rounded-2xl border border-gray-700 overflow-hidden">
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Transaction History</h3>
              <button
                onClick={() => setShowDetails(false)}
                className="p-1 hover:bg-white/10 rounded transition-colors"
              >
                <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
              <div className="py-8 text-center text-sm text-gray-400">Transaction history is not available in CyberDope. Use your wallet or a Base Sepolia explorer to review activity.</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// TypeScript declaration for window.ethereum
declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: any[] }) => Promise<any>;
    };
  }
}

export default WalletConnect;
