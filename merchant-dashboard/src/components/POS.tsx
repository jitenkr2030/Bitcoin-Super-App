import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  QrCodeIcon, 
  CurrencyDollarIcon, 
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  PlusIcon,
  MinusIcon,
} from '@heroicons/react/24/outline';
import QRCode from 'react-qr-code';
import { useMerchantStore } from '../store';
import { merchantApi } from '../services/api';
import { PaymentRequest } from '../types';
import toast from 'react-hot-toast';

interface POSProps {
  storeId: string;
}

export default function POS({ storeId }: POSProps) {
  const { 
    paymentRequests, 
    addPaymentRequest, 
    selectedPaymentRequest, 
    setSelectedPaymentRequest,
    isLoading,
    setLoading 
  } = useMerchantStore();

  const [amount, setAmount] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [currency, setCurrency] = useState<'BTC' | 'USD'>('BTC');
  const [showQR, setShowQR] = useState(false);
  const [selectedItems, setSelectedItems] = useState<Array<{name: string, price: number, quantity: number}>>([]);
  const [currentPayment, setCurrentPayment] = useState<PaymentRequest | null>(null);

  // Quick amount buttons for common payment amounts
  const quickAmounts = currency === 'USD' 
    ? [5, 10, 20, 50, 100, 200]
    : [0.001, 0.005, 0.01, 0.05, 0.1, 0.5];

  const handleCreatePayment = async () => {
    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setLoading(true);
    try {
      const paymentRequest = await merchantApi.createPaymentRequest({
        amount: amountNum,
        currency,
        description: description || 'Payment',
        storeId,
        metadata: {
          items: selectedItems,
        },
      });

      addPaymentRequest(paymentRequest);
      setCurrentPayment(paymentRequest);
      setShowQR(true);
      setAmount('');
      setDescription('');
      setSelectedItems([]);
      toast.success('Payment request created!');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create payment request');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAmount = (quickAmount: number) => {
    setAmount(quickAmount.toString());
  };

  const addItem = (name: string, price: number) => {
    const existingItem = selectedItems.find(item => item.name === name);
    if (existingItem) {
      setSelectedItems(selectedItems.map(item =>
        item.name === name 
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setSelectedItems([...selectedItems, { name, price, quantity: 1 }]);
    }
    
    // Update total amount
    const newTotal = selectedItems.reduce((sum, item) => {
      return sum + (item.name === name ? (item.price * (item.quantity + 1)) : (item.price * item.quantity));
    }, 0);
    setAmount(newTotal.toFixed(2));
  };

  const updateItemQuantity = (name: string, delta: number) => {
    setSelectedItems(selectedItems.map(item => {
      if (item.name === name) {
        const newQuantity = item.quantity + delta;
        if (newQuantity <= 0) {
          return null; // Remove item
        }
        return { ...item, quantity: newQuantity };
      }
      return item;
    }).filter(Boolean) as Array<{name: string, price: number, quantity: number}>);

    // Update total amount
    const newTotal = selectedItems.reduce((sum, item) => {
      if (item.name === name) {
        const newQuantity = item.quantity + delta;
        if (newQuantity <= 0) return sum;
        return sum + (item.price * newQuantity);
      }
      return sum + (item.price * item.quantity);
    }, 0);
    setAmount(newTotal.toFixed(2));
  };

  const getTotalAmount = () => {
    return selectedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  };

  const formatAmount = (amount: number) => {
    return currency === 'USD' 
      ? `$${amount.toFixed(2)}`
      : `${amount.toFixed(8)} BTC`;
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'text-green-600 bg-green-50';
      case 'pending': return 'text-yellow-600 bg-yellow-50';
      case 'expired': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getPaymentStatusIcon = (status: string) => {
    switch (status) {
      case 'paid': return CheckCircleIcon;
      case 'pending': return ClockIcon;
      case 'expired': return XCircleIcon;
      default: return ClockIcon;
    }
  };

  // Auto-refresh payment status
  useEffect(() => {
    if (showQR && currentPayment) {
      const interval = setInterval(async () => {
        try {
          const updatedPayment = await merchantApi.getPaymentRequest(currentPayment.id);
          if (updatedPayment.status === 'paid') {
            setCurrentPayment(updatedPayment);
            setShowQR(false);
            toast.success('Payment received!');
            clearInterval(interval);
          }
        } catch (error) {
          console.error('Failed to check payment status:', error);
        }
      }, 3000);

      return () => clearInterval(interval);
    }
  }, [showQR, currentPayment]);

  return (
    <div className="max-w-7xl mx-auto">
      <div className="bg-white rounded-lg shadow-sm">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">POS Terminal</h2>
          <p className="text-sm text-gray-600">Create payment requests and accept Bitcoin payments</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6">
          {/* Left Column - Payment Creation */}
          <div className="space-y-6">
            {/* Amount Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Amount
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="block w-full pl-3 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bitcoin-500 focus:border-bitcoin-500 text-lg"
                  placeholder="0.00"
                />
                <div className="absolute inset-y-0 right-0 flex items-center">
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as 'BTC' | 'USD')}
                    className="border-0 bg-transparent text-sm text-gray-500 pr-3"
                  >
                    <option value="USD">USD</option>
                    <option value="BTC">BTC</option>
                  </select>
                </div>
              </div>

              {/* Quick Amount Buttons */}
              <div className="mt-3 grid grid-cols-3 gap-2">
                {quickAmounts.map((quickAmount) => (
                  <button
                    key={quickAmount}
                    onClick={() => handleQuickAmount(quickAmount)}
                    className="px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50 hover:border-bitcoin-300 transition-colors"
                  >
                    {formatAmount(quickAmount)}
                  </button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description (optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bitcoin-500 focus:border-bitcoin-500"
                placeholder="Payment description..."
              />
            </div>

            {/* Items Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Items
              </label>
              <div className="grid grid-cols-2 gap-2 mb-3">
                {['Coffee', 'Sandwich', 'Dessert', 'Drink'].map((item) => (
                  <button
                    key={item}
                    onClick={() => addItem(item, item === 'Coffee' ? 3.50 : item === 'Sandwich' ? 8.99 : item === 'Dessert' ? 5.50 : 2.99)}
                    className="px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50 hover:border-bitcoin-300 transition-colors text-left"
                  >
                    <div className="font-medium">{item}</div>
                    <div className="text-xs text-gray-500">
                      ${item === 'Coffee' ? '3.50' : item === 'Sandwich' ? '8.99' : item === 'Dessert' ? '5.50' : '2.99'}
                    </div>
                  </button>
                ))}
              </div>

              {/* Selected Items */}
              {selectedItems.length > 0 && (
                <div className="space-y-2">
                  {selectedItems.map((item) => (
                    <div key={item.name} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-md">
                      <div className="flex items-center space-x-3">
                        <button
                          onClick={() => updateItemQuantity(item.name, -1)}
                          className="p-1 text-gray-400 hover:text-gray-600"
                        >
                          <MinusIcon className="h-4 w-4" />
                        </button>
                        <span className="text-sm font-medium">{item.name}</span>
                        <span className="text-sm text-gray-500">x{item.quantity}</span>
                        <button
                          onClick={() => updateItemQuantity(item.name, 1)}
                          className="p-1 text-gray-400 hover:text-gray-600"
                        >
                          <PlusIcon className="h-4 w-4" />
                        </button>
                      </div>
                      <span className="text-sm font-medium">
                        ${(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                    <span className="font-medium">Total:</span>
                    <span className="font-bold text-lg">${getTotalAmount().toFixed(2)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Create Payment Button */}
            <button
              onClick={handleCreatePayment}
              disabled={isLoading || !amount}
              className="w-full bg-bitcoin-500 text-white py-3 px-4 rounded-lg font-medium hover:bg-bitcoin-600 focus:ring-2 focus:ring-bitcoin-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? 'Creating...' : 'Create Payment Request'}
            </button>
          </div>

          {/* Right Column - QR Display and Recent Payments */}
          <div className="space-y-6">
            {/* QR Code Display */}
            <AnimatePresence>
              {showQR && currentPayment && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="bg-white border-2 border-bitcoin-200 rounded-lg p-6 text-center"
                >
                  <div className="mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Payment Request</h3>
                    <p className="text-sm text-gray-600">{currentPayment.description}</p>
                  </div>

                  <div className="bg-white p-4 rounded-lg inline-block mb-4">
                    <QRCode
                      value={currentPayment.paymentRequest}
                      size={200}
                      bgColor="#FFFFFF"
                      fgColor="#F7931A"
                    />
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Amount:</span>
                      <span className="font-semibold">{formatAmount(currentPayment.amount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Status:</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPaymentStatusColor(currentPayment.status)}`}>
                        {currentPayment.status}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => setShowQR(false)}
                    className="mt-4 text-sm text-gray-500 hover:text-gray-700"
                  >
                    Cancel
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Recent Payment Requests */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Payments</h3>
              <div className="space-y-3">
                {paymentRequests.slice(0, 5).map((payment) => {
                  const StatusIcon = getPaymentStatusIcon(payment.status);
                  return (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        <StatusIcon className={`h-5 w-5 ${
                          payment.status === 'paid' ? 'text-green-500' :
                          payment.status === 'pending' ? 'text-yellow-500' : 'text-red-500'
                        }`} />
                        <div>
                          <p className="font-medium text-gray-900">{payment.description}</p>
                          <p className="text-sm text-gray-600">
                            {new Date(payment.createdAt).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{formatAmount(payment.amount)}</p>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPaymentStatusColor(payment.status)}`}>
                          {payment.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}