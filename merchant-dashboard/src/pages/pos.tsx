import React from 'react';
import DashboardLayout from '../components/DashboardLayout';
import POS from '../components/POS';

// This would typically come from your authentication/user context
const DEFAULT_STORE_ID = 'store_123';

export default function POSPage() {
  return (
    <DashboardLayout activeTab="pos-terminal">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">POS Terminal</h1>
          <p className="text-gray-600">
            Create payment requests and accept Bitcoin payments from customers.
          </p>
        </div>
        
        <POS storeId={DEFAULT_STORE_ID} />
      </div>
    </DashboardLayout>
  );
}