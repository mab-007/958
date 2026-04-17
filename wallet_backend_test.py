#!/usr/bin/env python3
"""
958 Neo Bank Wallet API Testing
Tests all wallet-related endpoints as specified in the review request
"""

import requests
import json
import time
from datetime import datetime

# Configuration
BASE_URL = "https://stablecoin-bank-1.preview.emergentagent.com/api"
TEST_EMAIL = "xxxx51263@gmail.com"
TEST_WALLET_ADDRESS = "0x8e8a9A694088C112E0fb1df4Ba637F7A9dCf5Ba8"
HEADERS = {"Content-Type": "application/json"}

def log_test(test_name, status, details=""):
    """Log test results with timestamp"""
    timestamp = datetime.now().strftime("%H:%M:%S")
    status_symbol = "✅" if status == "PASS" else "❌" if status == "FAIL" else "⚠️"
    print(f"[{timestamp}] {status_symbol} {test_name}")
    if details:
        print(f"    {details}")
    print()

def test_recipients_endpoint():
    """Test GET /api/wallet/tx/recipients/{email}"""
    print("=" * 60)
    print("TESTING: Recipients Endpoint")
    print("=" * 60)
    
    url = f"{BASE_URL}/wallet/tx/recipients/{TEST_EMAIL}"
    
    try:
        response = requests.get(url, headers=HEADERS, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success"):
                recipients = data.get("recipients", [])
                log_test("Recipients endpoint", "PASS", 
                        f"Status: {response.status_code}, Recipients count: {len(recipients)}")
                
                # Check structure of recipients
                if recipients:
                    first_recipient = recipients[0]
                    expected_fields = ["address", "lastSent", "lastAmount"]
                    has_all_fields = all(field in first_recipient for field in expected_fields)
                    log_test("Recipients data structure", "PASS" if has_all_fields else "FAIL",
                            f"Fields present: {list(first_recipient.keys())}")
                else:
                    log_test("Recipients data", "PASS", "No recipients found (expected for new user)")
                
                return True
            else:
                log_test("Recipients endpoint", "FAIL", f"Success=false in response: {data}")
                return False
        else:
            log_test("Recipients endpoint", "FAIL", 
                    f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("Recipients endpoint", "FAIL", f"Exception: {str(e)}")
        return False

def test_balance_endpoint():
    """Test GET /api/wallet/balance/{address}"""
    print("=" * 60)
    print("TESTING: Balance Endpoint (Cached)")
    print("=" * 60)
    
    url = f"{BASE_URL}/wallet/balance/{TEST_WALLET_ADDRESS}"
    
    try:
        response = requests.get(url, headers=HEADERS, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success"):
                balance = data.get("balance", "0")
                log_test("Balance endpoint", "PASS", 
                        f"Status: {response.status_code}, Balance: {balance}")
                return True
            else:
                log_test("Balance endpoint", "FAIL", f"Success=false in response: {data}")
                return False
        else:
            log_test("Balance endpoint", "FAIL", 
                    f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("Balance endpoint", "FAIL", f"Exception: {str(e)}")
        return False

def test_balance_sync_endpoint():
    """Test POST /api/wallet/balance/sync/{address}"""
    print("=" * 60)
    print("TESTING: Balance Sync Endpoint")
    print("=" * 60)
    
    url = f"{BASE_URL}/wallet/balance/sync/{TEST_WALLET_ADDRESS}"
    
    try:
        response = requests.post(url, headers=HEADERS, timeout=15)
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success"):
                balance = data.get("balance", "0")
                log_test("Balance sync endpoint", "PASS", 
                        f"Status: {response.status_code}, Synced Balance: {balance}")
                return True
            else:
                log_test("Balance sync endpoint", "FAIL", f"Success=false in response: {data}")
                return False
        else:
            log_test("Balance sync endpoint", "FAIL", 
                    f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("Balance sync endpoint", "FAIL", f"Exception: {str(e)}")
        return False

def test_transaction_recording():
    """Test POST /api/wallet/tx"""
    print("=" * 60)
    print("TESTING: Transaction Recording")
    print("=" * 60)
    
    url = f"{BASE_URL}/wallet/tx"
    
    # Test data as specified in review request
    transaction_data = {
        "email": TEST_EMAIL,
        "type": "add_money",
        "amount": 10,
        "description": "Test fund"
    }
    
    try:
        response = requests.post(url, headers=HEADERS, json=transaction_data, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success"):
                transaction = data.get("transaction", {})
                log_test("Transaction recording", "PASS", 
                        f"Status: {response.status_code}, TX ID: {transaction.get('_id', 'N/A')}")
                
                # Verify transaction fields
                expected_fields = ["email", "type", "amount", "description"]
                has_required_fields = all(field in transaction for field in expected_fields)
                log_test("Transaction data structure", "PASS" if has_required_fields else "FAIL",
                        f"Fields present: {list(transaction.keys())}")
                
                return True
            else:
                log_test("Transaction recording", "FAIL", f"Success=false in response: {data}")
                return False
        elif response.status_code == 404:
            log_test("Transaction recording", "FAIL", 
                    f"User not found - need to create user first: {response.text}")
            return False
        else:
            log_test("Transaction recording", "FAIL", 
                    f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("Transaction recording", "FAIL", f"Exception: {str(e)}")
        return False

def test_transactions_list():
    """Test GET /api/wallet/tx/{email}"""
    print("=" * 60)
    print("TESTING: Transactions List")
    print("=" * 60)
    
    url = f"{BASE_URL}/wallet/tx/{TEST_EMAIL}"
    
    try:
        response = requests.get(url, headers=HEADERS, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success"):
                transactions = data.get("transactions", [])
                log_test("Transactions list", "PASS", 
                        f"Status: {response.status_code}, Transactions count: {len(transactions)}")
                
                # Check structure of transactions
                if transactions:
                    first_tx = transactions[0]
                    expected_fields = ["email", "type", "amount", "createdAt"]
                    has_all_fields = all(field in first_tx for field in expected_fields)
                    log_test("Transaction data structure", "PASS" if has_all_fields else "FAIL",
                            f"Fields present: {list(first_tx.keys())}")
                else:
                    log_test("Transactions data", "PASS", "No transactions found")
                
                return True
            else:
                log_test("Transactions list", "FAIL", f"Success=false in response: {data}")
                return False
        else:
            log_test("Transactions list", "FAIL", 
                    f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("Transactions list", "FAIL", f"Exception: {str(e)}")
        return False

def test_recipients_after_transfer():
    """Test recipients endpoint after a transfer to verify it shows recent addresses"""
    print("=" * 60)
    print("TESTING: Recipients After Transfer")
    print("=" * 60)
    
    # First, create a transfer transaction
    transfer_data = {
        "email": TEST_EMAIL,
        "type": "transfer_out",
        "amount": 5,
        "description": "Test transfer",
        "recipientAddress": "0x1234567890123456789012345678901234567890"
    }
    
    try:
        # Record transfer transaction
        tx_url = f"{BASE_URL}/wallet/tx"
        tx_response = requests.post(tx_url, headers=HEADERS, json=transfer_data, timeout=10)
        
        if tx_response.status_code == 200:
            log_test("Transfer transaction", "PASS", "Transfer recorded successfully")
            
            # Wait a moment for the transaction to be processed
            time.sleep(1)
            
            # Now check recipients
            recipients_url = f"{BASE_URL}/wallet/tx/recipients/{TEST_EMAIL}"
            recipients_response = requests.get(recipients_url, headers=HEADERS, timeout=10)
            
            if recipients_response.status_code == 200:
                data = recipients_response.json()
                if data.get("success"):
                    recipients = data.get("recipients", [])
                    
                    # Check if our test recipient address appears
                    test_address_found = any(
                        r.get("address") == transfer_data["recipientAddress"] 
                        for r in recipients
                    )
                    
                    log_test("Recipients after transfer", "PASS" if test_address_found else "FAIL",
                            f"Recipients count: {len(recipients)}, Test address found: {test_address_found}")
                    
                    return test_address_found
                else:
                    log_test("Recipients after transfer", "FAIL", f"Success=false: {data}")
                    return False
            else:
                log_test("Recipients after transfer", "FAIL", 
                        f"Recipients check failed: {recipients_response.status_code}")
                return False
        else:
            log_test("Transfer transaction", "FAIL", 
                    f"Transfer failed: {tx_response.status_code}, {tx_response.text}")
            return False
            
    except Exception as e:
        log_test("Recipients after transfer", "FAIL", f"Exception: {str(e)}")
        return False

def create_test_user():
    """Create a test user if it doesn't exist"""
    print("=" * 60)
    print("SETUP: Creating Test User")
    print("=" * 60)
    
    url = f"{BASE_URL}/users/init"
    user_data = {"email": TEST_EMAIL}
    
    try:
        response = requests.post(url, headers=HEADERS, json=user_data, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            log_test("User creation", "PASS", f"User created/exists: {TEST_EMAIL}")
            return True
        else:
            log_test("User creation", "FAIL", 
                    f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("User creation", "FAIL", f"Exception: {str(e)}")
        return False

def create_test_wallet():
    """Create a test wallet for the user"""
    print("=" * 60)
    print("SETUP: Creating Test Wallet")
    print("=" * 60)
    
    url = f"{BASE_URL}/wallet/save"
    wallet_data = {
        "email": TEST_EMAIL,
        "walletAddress": TEST_WALLET_ADDRESS,
        "chain": "base-sepolia"
    }
    
    try:
        response = requests.post(url, headers=HEADERS, json=wallet_data, timeout=10)
        
        if response.status_code == 200:
            data = response.json()
            if data.get("success"):
                log_test("Wallet creation", "PASS", f"Wallet created/updated: {TEST_WALLET_ADDRESS}")
                return True
            else:
                log_test("Wallet creation", "FAIL", f"Success=false: {data}")
                return False
        else:
            log_test("Wallet creation", "FAIL", 
                    f"Status: {response.status_code}, Response: {response.text}")
            return False
            
    except Exception as e:
        log_test("Wallet creation", "FAIL", f"Exception: {str(e)}")
        return False

def main():
    """Run all wallet API tests"""
    print("🏦 958 Neo Bank Wallet API Testing")
    print("=" * 60)
    print(f"Backend URL: {BASE_URL}")
    print(f"Test Email: {TEST_EMAIL}")
    print(f"Test Wallet: {TEST_WALLET_ADDRESS}")
    print("=" * 60)
    
    # Setup phase
    user_created = create_test_user()
    wallet_created = create_test_wallet() if user_created else False
    
    if not user_created or not wallet_created:
        print("❌ Setup failed - cannot proceed with wallet tests")
        return
    
    # Test all wallet endpoints
    test_results = []
    
    test_results.append(("Recipients endpoint", test_recipients_endpoint()))
    test_results.append(("Balance endpoint", test_balance_endpoint()))
    test_results.append(("Balance sync endpoint", test_balance_sync_endpoint()))
    test_results.append(("Transaction recording", test_transaction_recording()))
    test_results.append(("Transactions list", test_transactions_list()))
    test_results.append(("Recipients after transfer", test_recipients_after_transfer()))
    
    # Summary
    print("=" * 60)
    print("TEST SUMMARY")
    print("=" * 60)
    
    passed = sum(1 for _, result in test_results if result)
    total = len(test_results)
    
    for test_name, result in test_results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status} {test_name}")
    
    print(f"\nOverall: {passed}/{total} tests passed")
    
    if passed == total:
        print("🎉 All wallet API tests passed!")
    else:
        print("⚠️  Some tests failed - check details above")

if __name__ == "__main__":
    main()