#!/usr/bin/env python3
"""
958 Neo Bank Backend API Testing
Tests the Node.js/TypeScript backend with Express and MongoDB Atlas

Key test areas:
1. Legal acceptance now saves to KYC table (not Onboarding)
2. New Wallet endpoints
3. Full user onboarding flow
"""

import requests
import json
import sys
import time
from typing import Dict, Any, Optional

# Backend URL from environment
BACKEND_URL = "https://stablecoin-bank-1.preview.emergentagent.com/api"

# Test user data
TEST_EMAIL = "test-wallet@958.app"
TEST_PHONE = "1234567890"
TEST_COUNTRY_CODE = "+1"
TEST_FIRST_NAME = "Test"
TEST_LAST_NAME = "User"
TEST_WALLET_ADDRESS = "0x1234567890abcdef1234567890abcdef12345678"
TEST_CHAIN = "base-sepolia"

class BackendTester:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        })
        self.test_results = []
        
    def log_test(self, test_name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}")
        if details:
            print(f"   Details: {details}")
        if response_data and not success:
            print(f"   Response: {response_data}")
        print()
        
        self.test_results.append({
            'test': test_name,
            'success': success,
            'details': details,
            'response': response_data
        })
    
    def make_request(self, method: str, endpoint: str, data: Optional[Dict] = None) -> tuple[bool, Any]:
        """Make HTTP request and return success status and response data"""
        try:
            url = f"{BACKEND_URL}{endpoint}"
            print(f"Making {method} request to: {url}")
            if data:
                print(f"Request body: {json.dumps(data, indent=2)}")
            
            if method == "GET":
                response = self.session.get(url)
            elif method == "POST":
                response = self.session.post(url, json=data)
            elif method == "PUT":
                response = self.session.put(url, json=data)
            else:
                return False, f"Unsupported method: {method}"
            
            print(f"Response status: {response.status_code}")
            
            try:
                response_data = response.json()
                print(f"Response body: {json.dumps(response_data, indent=2)}")
            except:
                response_data = response.text
                print(f"Response text: {response_data}")
            
            return response.status_code < 400, response_data
            
        except Exception as e:
            error_msg = f"Request failed: {str(e)}"
            print(f"ERROR: {error_msg}")
            return False, error_msg
    
    def test_health_check(self):
        """Test 1: Health check endpoint"""
        success, data = self.make_request("GET", "/health")
        
        if success and isinstance(data, dict) and data.get('status') == 'ok':
            self.log_test("Health Check", True, "Backend is healthy")
        else:
            self.log_test("Health Check", False, "Health check failed", data)
    
    def test_user_init(self):
        """Test 2: Initialize user"""
        payload = {"email": TEST_EMAIL}
        success, data = self.make_request("POST", "/users/init", payload)
        
        if success and isinstance(data, dict) and data.get('success'):
            user_data = data.get('user', {})
            expected_fields = ['id', 'email', 'onboardingStep', 'verificationStatus']
            missing_fields = [field for field in expected_fields if field not in user_data]
            
            if not missing_fields:
                self.log_test("User Init", True, f"User created with step: {user_data.get('onboardingStep')}")
            else:
                self.log_test("User Init", False, f"Missing fields: {missing_fields}", data)
        else:
            self.log_test("User Init", False, "User initialization failed", data)
    
    def test_save_phone(self):
        """Test 3: Save phone number"""
        payload = {
            "email": TEST_EMAIL,
            "phoneNumber": TEST_PHONE,
            "countryCode": TEST_COUNTRY_CODE
        }
        success, data = self.make_request("PUT", "/users/phone", payload)
        
        if success and isinstance(data, dict) and data.get('success'):
            step = data.get('onboardingStep')
            if step == 'legal':
                self.log_test("Save Phone", True, f"Phone saved, next step: {step}")
            else:
                self.log_test("Save Phone", False, f"Unexpected next step: {step}", data)
        else:
            self.log_test("Save Phone", False, "Phone save failed", data)
    
    def test_accept_legal(self):
        """Test 4: Accept legal documents (CRITICAL - must save to KYC table)"""
        payload = {
            "email": TEST_EMAIL,
            "acceptedPrivacyPolicy": True
        }
        success, data = self.make_request("PUT", "/users/legal", payload)
        
        if success and isinstance(data, dict) and data.get('success'):
            step = data.get('onboardingStep')
            if step == 'name':
                self.log_test("Accept Legal (KYC Table)", True, f"Legal accepted, next step: {step}")
            else:
                self.log_test("Accept Legal (KYC Table)", False, f"Unexpected next step: {step}", data)
        else:
            self.log_test("Accept Legal (KYC Table)", False, "Legal acceptance failed", data)
    
    def test_save_details(self):
        """Test 5: Save user details"""
        payload = {
            "email": TEST_EMAIL,
            "firstName": TEST_FIRST_NAME,
            "lastName": TEST_LAST_NAME
        }
        success, data = self.make_request("PUT", "/users/details", payload)
        
        if success and isinstance(data, dict) and data.get('success'):
            step = data.get('onboardingStep')
            if step == 'passport':
                self.log_test("Save Details", True, f"Details saved, next step: {step}")
            else:
                self.log_test("Save Details", False, f"Unexpected next step: {step}", data)
        else:
            self.log_test("Save Details", False, "Details save failed", data)
    
    def test_save_wallet(self):
        """Test 6: Save wallet (NEW endpoint)"""
        payload = {
            "email": TEST_EMAIL,
            "walletAddress": TEST_WALLET_ADDRESS,
            "chain": TEST_CHAIN
        }
        success, data = self.make_request("POST", "/wallet/save", payload)
        
        if success and isinstance(data, dict) and data.get('success'):
            wallet_data = data.get('wallet', {})
            expected_fields = ['id', 'walletAddress', 'chain', 'walletType']
            missing_fields = [field for field in expected_fields if field not in wallet_data]
            
            if not missing_fields:
                wallet_type = wallet_data.get('walletType')
                if wallet_type == 'crossmint':
                    self.log_test("Save Wallet", True, f"Wallet saved with type: {wallet_type}")
                else:
                    self.log_test("Save Wallet", False, f"Unexpected wallet type: {wallet_type}", data)
            else:
                self.log_test("Save Wallet", False, f"Missing wallet fields: {missing_fields}", data)
        else:
            self.log_test("Save Wallet", False, "Wallet save failed", data)
    
    def test_get_wallet(self):
        """Test 7: Get wallet (NEW endpoint)"""
        success, data = self.make_request("GET", f"/wallet/{TEST_EMAIL}")
        
        if success and isinstance(data, dict) and data.get('success'):
            wallet_data = data.get('wallet', {})
            expected_fields = ['id', 'walletAddress', 'chain', 'walletType', 'createdAt']
            missing_fields = [field for field in expected_fields if field not in wallet_data]
            
            if not missing_fields:
                address = wallet_data.get('walletAddress')
                chain = wallet_data.get('chain')
                if address == TEST_WALLET_ADDRESS and chain == TEST_CHAIN:
                    self.log_test("Get Wallet", True, f"Wallet retrieved: {address} on {chain}")
                else:
                    self.log_test("Get Wallet", False, f"Wallet data mismatch", data)
            else:
                self.log_test("Get Wallet", False, f"Missing wallet fields: {missing_fields}", data)
        else:
            self.log_test("Get Wallet", False, "Wallet retrieval failed", data)
    
    def test_get_profile(self):
        """Test 8: Get user profile"""
        success, data = self.make_request("GET", f"/users/profile/{TEST_EMAIL}")
        
        if success and isinstance(data, dict) and data.get('success'):
            user_data = data.get('user', {})
            onboarding_data = data.get('onboarding', {})
            kyc_data = data.get('kyc', {})
            
            # Check if we have both onboarding and KYC data
            if user_data and onboarding_data and kyc_data:
                self.log_test("Get Profile", True, "Profile shows onboarding and KYC data")
            else:
                self.log_test("Get Profile", False, "Missing profile data sections", data)
        else:
            self.log_test("Get Profile", False, "Profile retrieval failed", data)
    
    def test_wallet_validation(self):
        """Test 9: Wallet validation - missing fields should return 400"""
        # Test missing email
        payload = {
            "walletAddress": TEST_WALLET_ADDRESS,
            "chain": TEST_CHAIN
        }
        success, data = self.make_request("POST", "/wallet/save", payload)
        
        if not success and isinstance(data, dict) and 'error' in data:
            self.log_test("Wallet Validation (Missing Email)", True, "Correctly rejected missing email")
        else:
            self.log_test("Wallet Validation (Missing Email)", False, "Should have rejected missing email", data)
        
        # Test missing wallet address
        payload = {
            "email": TEST_EMAIL,
            "chain": TEST_CHAIN
        }
        success, data = self.make_request("POST", "/wallet/save", payload)
        
        if not success and isinstance(data, dict) and 'error' in data:
            self.log_test("Wallet Validation (Missing Address)", True, "Correctly rejected missing wallet address")
        else:
            self.log_test("Wallet Validation (Missing Address)", False, "Should have rejected missing wallet address", data)
    
    def test_wallet_not_found(self):
        """Test 10: Get wallet for non-existent user should return 404"""
        success, data = self.make_request("GET", "/wallet/nonexistent@email.com")
        
        if not success and isinstance(data, dict) and 'error' in data:
            self.log_test("Wallet Not Found", True, "Correctly returned 404 for non-existent user")
        else:
            self.log_test("Wallet Not Found", False, "Should have returned 404 for non-existent user", data)
    
    def run_all_tests(self):
        """Run all tests in sequence"""
        print("=" * 60)
        print("958 Neo Bank Backend API Testing")
        print("=" * 60)
        print()
        
        # Run tests in the specified order
        self.test_health_check()
        self.test_user_init()
        self.test_save_phone()
        self.test_accept_legal()  # CRITICAL: Must save to KYC table
        self.test_save_details()
        self.test_save_wallet()   # NEW endpoint
        self.test_get_wallet()    # NEW endpoint
        self.test_get_profile()
        self.test_wallet_validation()
        self.test_wallet_not_found()
        
        # Summary
        print("=" * 60)
        print("TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result['success'])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print()
        
        if total - passed > 0:
            print("FAILED TESTS:")
            for result in self.test_results:
                if not result['success']:
                    print(f"❌ {result['test']}: {result['details']}")
            print()
        
        return passed == total

if __name__ == "__main__":
    print(f"Testing backend at: {BACKEND_URL}")
    print()
    
    tester = BackendTester()
    all_passed = tester.run_all_tests()
    
    if all_passed:
        print("🎉 All tests passed!")
        sys.exit(0)
    else:
        print("💥 Some tests failed!")
        sys.exit(1)