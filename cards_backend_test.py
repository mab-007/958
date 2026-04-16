#!/usr/bin/env python3
"""
958 Neo Bank Cards Backend API Testing
Tests the new Cards, Preferences, and Chat proxy endpoints

Test flow as specified in review request:
1. Health check: GET /api/health
2. Init user: POST /api/users/init
3. Add card: POST /api/cards
4. Get cards: GET /api/cards/:email
5. Create preference: POST /api/cards/preferences
6. Get preferences: GET /api/cards/preferences/:email
7. Update preference: PUT /api/cards/preferences/:id
8. Chat proxy: POST /api/cards/chat
9. Validation tests
"""

import requests
import json
import sys
import time
from typing import Dict, Any, Optional

# Backend URL - using localhost:8001 as specified in review request
BACKEND_URL = "http://localhost:8001/api"

# Test user data
TEST_EMAIL = "agent-test@958.app"
TEST_CARD_DATA = {
    "email": TEST_EMAIL,
    "last4": "4242",
    "brand": "Visa",
    "nickname": "My Visa ending 4242"
}
TEST_PREFERENCE_DATA = {
    "email": TEST_EMAIL,
    "merchantName": "Netflix",
    "maxAmount": 999,
    "period": "monthly",
    "isEnabled": True
}

class CardsBackendTester:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        })
        self.test_results = []
        self.created_card_id = None
        self.created_preference_id = None
        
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
    
    def make_request(self, method: str, endpoint: str, data: Optional[Dict] = None, timeout: int = 10) -> tuple[bool, Any]:
        """Make HTTP request and return success status and response data"""
        try:
            url = f"{BACKEND_URL}{endpoint}"
            print(f"Making {method} request to: {url}")
            if data:
                print(f"Request body: {json.dumps(data, indent=2)}")
            
            if method == "GET":
                response = self.session.get(url, timeout=timeout)
            elif method == "POST":
                response = self.session.post(url, json=data, timeout=timeout)
            elif method == "PUT":
                response = self.session.put(url, json=data, timeout=timeout)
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
        """Test 2: Initialize user first"""
        payload = {"email": TEST_EMAIL}
        success, data = self.make_request("POST", "/users/init", payload)
        
        if success and isinstance(data, dict):
            # Check if user was created or already exists
            if data.get('success') or 'user' in data:
                self.log_test("User Init", True, f"User initialized for {TEST_EMAIL}")
            else:
                self.log_test("User Init", False, "User initialization failed", data)
        else:
            self.log_test("User Init", False, "User initialization failed", data)
    
    def test_add_card(self):
        """Test 3: Add a card"""
        success, data = self.make_request("POST", "/cards", TEST_CARD_DATA)
        
        if success and isinstance(data, dict) and data.get('success'):
            card_data = data.get('card', {})
            expected_fields = ['_id', 'email', 'last4', 'brand', 'nickname']
            missing_fields = [field for field in expected_fields if field not in card_data]
            
            if not missing_fields:
                self.created_card_id = card_data.get('_id')
                self.log_test("Add Card", True, f"Card added: {card_data.get('nickname')}")
            else:
                self.log_test("Add Card", False, f"Missing card fields: {missing_fields}", data)
        else:
            self.log_test("Add Card", False, "Card addition failed", data)
    
    def test_get_cards(self):
        """Test 4: Get cards for user"""
        success, data = self.make_request("GET", f"/cards/{TEST_EMAIL}")
        
        if success and isinstance(data, dict) and data.get('success'):
            cards = data.get('cards', [])
            if len(cards) > 0:
                card = cards[0]
                if (card.get('last4') == TEST_CARD_DATA['last4'] and 
                    card.get('brand') == TEST_CARD_DATA['brand']):
                    self.log_test("Get Cards", True, f"Retrieved {len(cards)} card(s)")
                else:
                    self.log_test("Get Cards", False, "Card data doesn't match", data)
            else:
                self.log_test("Get Cards", False, "No cards found", data)
        else:
            self.log_test("Get Cards", False, "Card retrieval failed", data)
    
    def test_create_preference(self):
        """Test 5: Create a preference"""
        success, data = self.make_request("POST", "/cards/preferences", TEST_PREFERENCE_DATA)
        
        if success and isinstance(data, dict) and data.get('success'):
            preference_data = data.get('preference', {})
            expected_fields = ['_id', 'email', 'merchantName', 'maxAmount', 'period', 'isEnabled']
            missing_fields = [field for field in expected_fields if field not in preference_data]
            
            if not missing_fields:
                self.created_preference_id = preference_data.get('_id')
                merchant = preference_data.get('merchantName')
                amount = preference_data.get('maxAmount')
                period = preference_data.get('period')
                self.log_test("Create Preference", True, f"Preference created: {merchant} ${amount}/{period}")
            else:
                self.log_test("Create Preference", False, f"Missing preference fields: {missing_fields}", data)
        else:
            self.log_test("Create Preference", False, "Preference creation failed", data)
    
    def test_get_preferences(self):
        """Test 6: Get preferences for user"""
        success, data = self.make_request("GET", f"/cards/preferences/{TEST_EMAIL}")
        
        if success and isinstance(data, dict) and data.get('success'):
            preferences = data.get('preferences', [])
            if len(preferences) > 0:
                pref = preferences[0]
                if (pref.get('merchantName') == TEST_PREFERENCE_DATA['merchantName'] and 
                    pref.get('maxAmount') == TEST_PREFERENCE_DATA['maxAmount']):
                    self.log_test("Get Preferences", True, f"Retrieved {len(preferences)} preference(s)")
                else:
                    self.log_test("Get Preferences", False, "Preference data doesn't match", data)
            else:
                self.log_test("Get Preferences", False, "No preferences found", data)
        else:
            self.log_test("Get Preferences", False, "Preference retrieval failed", data)
    
    def test_update_preference(self):
        """Test 7: Update preference (toggle isEnabled to false)"""
        if not self.created_preference_id:
            self.log_test("Update Preference", False, "No preference ID available for update")
            return
        
        update_data = {"isEnabled": False}
        success, data = self.make_request("PUT", f"/cards/preferences/{self.created_preference_id}", update_data)
        
        if success and isinstance(data, dict) and data.get('success'):
            preference_data = data.get('preference', {})
            if preference_data.get('isEnabled') == False:
                self.log_test("Update Preference", True, "Preference disabled successfully")
            else:
                self.log_test("Update Preference", False, "Preference not properly updated", data)
        else:
            self.log_test("Update Preference", False, "Preference update failed", data)
    
    def test_chat_proxy(self):
        """Test 8: Chat proxy test (may take 5-10 seconds)"""
        chat_data = {
            "session_id": "test123",
            "message": "Hello, what can you do?",
            "user_email": TEST_EMAIL
        }
        
        print("Note: Chat endpoint may take 5-10 seconds for AI response...")
        success, data = self.make_request("POST", "/cards/chat", chat_data, timeout=60)
        
        if success and isinstance(data, dict):
            if 'response' in data and 'session_id' in data:
                response_text = data.get('response', '')
                session_id = data.get('session_id', '')
                self.log_test("Chat Proxy", True, f"AI responded with {len(response_text)} characters")
            else:
                self.log_test("Chat Proxy", False, "Missing response or session_id fields", data)
        else:
            self.log_test("Chat Proxy", False, "Chat proxy failed", data)
    
    def test_validation_missing_fields(self):
        """Test 9: Validation - missing fields should return 400"""
        # Test missing email in card creation
        invalid_card = {"last4": "1234", "brand": "Visa"}
        success, data = self.make_request("POST", "/cards", invalid_card)
        
        if not success and isinstance(data, dict) and 'error' in data:
            self.log_test("Validation (Missing Card Email)", True, "Correctly rejected missing email")
        else:
            self.log_test("Validation (Missing Card Email)", False, "Should have rejected missing email", data)
        
        # Test missing last4 in card creation
        invalid_card2 = {"email": TEST_EMAIL, "brand": "Visa"}
        success, data = self.make_request("POST", "/cards", invalid_card2)
        
        if not success and isinstance(data, dict) and 'error' in data:
            self.log_test("Validation (Missing Card Last4)", True, "Correctly rejected missing last4")
        else:
            self.log_test("Validation (Missing Card Last4)", False, "Should have rejected missing last4", data)
        
        # Test missing fields in preference creation
        invalid_pref = {"email": TEST_EMAIL, "merchantName": "Test"}
        success, data = self.make_request("POST", "/cards/preferences", invalid_pref)
        
        if not success and isinstance(data, dict) and 'error' in data:
            self.log_test("Validation (Missing Preference Amount)", True, "Correctly rejected missing maxAmount")
        else:
            self.log_test("Validation (Missing Preference Amount)", False, "Should have rejected missing maxAmount", data)
    
    def run_all_tests(self):
        """Run all tests in the specified sequence"""
        print("=" * 70)
        print("958 Neo Bank Cards Backend API Testing")
        print("=" * 70)
        print()
        
        # Run tests in the order specified in review request
        self.test_health_check()
        self.test_user_init()
        self.test_add_card()
        self.test_get_cards()
        self.test_create_preference()
        self.test_get_preferences()
        self.test_update_preference()
        self.test_chat_proxy()
        self.test_validation_missing_fields()
        
        # Summary
        print("=" * 70)
        print("TEST SUMMARY")
        print("=" * 70)
        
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
    print(f"Testing Cards backend at: {BACKEND_URL}")
    print()
    
    tester = CardsBackendTester()
    all_passed = tester.run_all_tests()
    
    if all_passed:
        print("🎉 All Cards API tests passed!")
        sys.exit(0)
    else:
        print("💥 Some Cards API tests failed!")
        sys.exit(1)