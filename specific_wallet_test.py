#!/usr/bin/env python3
"""
Specific API endpoint verification as requested in the review
"""

import requests
import json

BASE_URL = "https://stablecoin-bank-1.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

def test_specific_endpoints():
    """Test the exact endpoints mentioned in the review request"""
    
    print("🔍 Testing Specific Endpoints from Review Request")
    print("=" * 60)
    
    # 1. Test recipients endpoint
    print("1. Testing GET /api/wallet/tx/recipients/xxxx51263@gmail.com")
    try:
        response = requests.get(f"{BASE_URL}/wallet/tx/recipients/xxxx51263@gmail.com", headers=HEADERS)
        print(f"   Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            recipients = data.get("recipients", [])
            print(f"   Recipients found: {len(recipients)}")
            if recipients:
                print(f"   Sample recipient: {recipients[0]}")
        print()
    except Exception as e:
        print(f"   Error: {e}")
        print()
    
    # 2. Test balance endpoint
    print("2. Testing GET /api/wallet/balance/0x8e8a9A694088C112E0fb1df4Ba637F7A9dCf5Ba8")
    try:
        response = requests.get(f"{BASE_URL}/wallet/balance/0x8e8a9A694088C112E0fb1df4Ba637F7A9dCf5Ba8", headers=HEADERS)
        print(f"   Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"   Response: {data}")
        print()
    except Exception as e:
        print(f"   Error: {e}")
        print()
    
    # 3. Test balance sync
    print("3. Testing POST /api/wallet/balance/sync/0x8e8a9A694088C112E0fb1df4Ba637F7A9dCf5Ba8")
    try:
        response = requests.post(f"{BASE_URL}/wallet/balance/sync/0x8e8a9A694088C112E0fb1df4Ba637F7A9dCf5Ba8", headers=HEADERS)
        print(f"   Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"   Response: {data}")
        print()
    except Exception as e:
        print(f"   Error: {e}")
        print()
    
    # 4. Test transaction recording with exact body
    print("4. Testing POST /api/wallet/tx with exact body from review")
    body = {
        "email": "xxxx51263@gmail.com",
        "type": "add_money",
        "amount": 10,
        "description": "Test fund"
    }
    try:
        response = requests.post(f"{BASE_URL}/wallet/tx", headers=HEADERS, json=body)
        print(f"   Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"   Transaction created: {data.get('success')}")
            if data.get('transaction'):
                tx = data['transaction']
                print(f"   TX ID: {tx.get('_id')}")
                print(f"   Amount: {tx.get('amount')}")
        print()
    except Exception as e:
        print(f"   Error: {e}")
        print()
    
    # 5. Test transactions list
    print("5. Testing GET /api/wallet/tx/xxxx51263@gmail.com")
    try:
        response = requests.get(f"{BASE_URL}/wallet/tx/xxxx51263@gmail.com", headers=HEADERS)
        print(f"   Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            transactions = data.get("transactions", [])
            print(f"   Transactions found: {len(transactions)}")
            if transactions:
                latest = transactions[0]
                print(f"   Latest transaction: {latest.get('type')} - {latest.get('amount')} - {latest.get('description')}")
        print()
    except Exception as e:
        print(f"   Error: {e}")
        print()
    
    # 6. Verify recipients shows after transfer
    print("6. Re-testing GET /api/wallet/tx/recipients/xxxx51263@gmail.com (after transfers)")
    try:
        response = requests.get(f"{BASE_URL}/wallet/tx/recipients/xxxx51263@gmail.com", headers=HEADERS)
        print(f"   Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            recipients = data.get("recipients", [])
            print(f"   Recipients found: {len(recipients)}")
            for i, recipient in enumerate(recipients):
                print(f"   Recipient {i+1}: {recipient.get('address')} (Last: ${recipient.get('lastAmount')})")
        print()
    except Exception as e:
        print(f"   Error: {e}")
        print()

if __name__ == "__main__":
    test_specific_endpoints()