#!/usr/bin/env python3
"""
MAISON ZEPHIRA Backend API Testing Suite
Tests all backend endpoints comprehensively based on test_result.md requirements
"""

import requests
import json
import sys
from datetime import datetime

# Configuration
BASE_URL = "https://zephira-home.preview.emergentagent.com/api"
JWT_SECRET = "maison-zephira-secret-key-2025"

class APITester:
    def __init__(self):
        self.base_url = BASE_URL
        self.session = requests.Session()
        self.admin_token = None
        self.regular_user_token = None
        self.professional_user_token = None
        self.test_results = []
        
    def log_test(self, test_name, success, message, details=None):
        """Log test results"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {message}")
        if details:
            print(f"   Details: {details}")
        
        self.test_results.append({
            "test": test_name,
            "success": success,
            "message": message,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })
    
    def test_root_endpoint(self):
        """Test the root API endpoint"""
        try:
            response = self.session.get(f"{self.base_url}/")
            if response.status_code == 200:
                data = response.json()
                if "MAISON ZEPHIRA" in data.get("message", ""):
                    self.log_test("Root Endpoint", True, "API root accessible with correct branding message")
                    return True
                else:
                    self.log_test("Root Endpoint", False, "Incorrect welcome message", data)
                    return False
            else:
                self.log_test("Root Endpoint", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Root Endpoint", False, f"Connection error: {str(e)}")
            return False
    
    def test_sample_data_initialization(self):
        """Test sample data initialization endpoint"""
        try:
            response = self.session.post(f"{self.base_url}/init-data")
            if response.status_code == 200:
                data = response.json()
                self.log_test("Sample Data Init", True, "Sample data initialized successfully", data.get("message"))
                return True
            else:
                self.log_test("Sample Data Init", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Sample Data Init", False, f"Error: {str(e)}")
            return False
    
    def test_user_registration(self):
        """Test user registration for both regular and professional users"""
        # Generate unique emails for this test run
        import time
        timestamp = str(int(time.time()))
        
        # Test regular user registration
        regular_user_data = {
            "email": f"marie.dubois.{timestamp}@email.com",
            "password": "SecurePass123!",
            "first_name": "Marie",
            "last_name": "Dubois",
            "phone": "+33123456789",
            "is_professional": False
        }
        
        try:
            response = self.session.post(f"{self.base_url}/register", json=regular_user_data)
            if response.status_code == 200:
                data = response.json()
                if data.get("access_token") and data.get("user"):
                    self.regular_user_token = data["access_token"]
                    self.regular_user_email = regular_user_data["email"]
                    self.regular_user_password = regular_user_data["password"]
                    user = data["user"]
                    if user["is_verified"] == True and user["is_professional"] == False:
                        self.log_test("Regular User Registration", True, "Regular user registered and auto-verified")
                    else:
                        self.log_test("Regular User Registration", False, "Regular user not properly verified", user)
                        return False
                else:
                    self.log_test("Regular User Registration", False, "Missing token or user data", data)
                    return False
            else:
                self.log_test("Regular User Registration", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Regular User Registration", False, f"Error: {str(e)}")
            return False
        
        # Test professional user registration
        professional_user_data = {
            "email": f"jean.architect.{timestamp}@designstudio.fr",
            "password": "ProPass456!",
            "first_name": "Jean",
            "last_name": "Architect",
            "phone": "+33987654321",
            "is_professional": True,
            "company_name": "Design Studio Premium",
            "siret": "12345678901234"
        }
        
        try:
            response = self.session.post(f"{self.base_url}/register", json=professional_user_data)
            if response.status_code == 200:
                data = response.json()
                if data.get("access_token") and data.get("user"):
                    self.professional_user_token = data["access_token"]
                    self.professional_user_email = professional_user_data["email"]
                    self.professional_user_password = professional_user_data["password"]
                    user = data["user"]
                    if user["is_verified"] == False and user["is_professional"] == True:
                        self.log_test("Professional User Registration", True, "Professional user registered, awaiting verification")
                        return True
                    else:
                        self.log_test("Professional User Registration", False, "Professional user verification status incorrect", user)
                        return False
                else:
                    self.log_test("Professional User Registration", False, "Missing token or user data", data)
                    return False
            else:
                self.log_test("Professional User Registration", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Professional User Registration", False, f"Error: {str(e)}")
            return False
    
    def test_user_login(self):
        """Test user login functionality"""
        # Test admin login (should be created by init-data)
        admin_login_data = {
            "email": "admin@maisonzephira.com",
            "password": "admin123"
        }
        
        try:
            response = self.session.post(f"{self.base_url}/login", json=admin_login_data)
            if response.status_code == 200:
                data = response.json()
                if data.get("access_token") and data.get("user"):
                    self.admin_token = data["access_token"]
                    user = data["user"]
                    if user["is_admin"] == True:
                        self.log_test("Admin Login", True, "Admin login successful")
                    else:
                        self.log_test("Admin Login", False, "Admin user not properly configured", user)
                        return False
                else:
                    self.log_test("Admin Login", False, "Missing token or user data", data)
                    return False
            else:
                self.log_test("Admin Login", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Admin Login", False, f"Error: {str(e)}")
            return False
        
        # Test regular user login (use the email from registration)
        if not hasattr(self, 'regular_user_email'):
            self.log_test("Regular User Login", False, "No regular user email available from registration")
            return False
            
        regular_login_data = {
            "email": self.regular_user_email,
            "password": self.regular_user_password
        }
        
        try:
            response = self.session.post(f"{self.base_url}/login", json=regular_login_data)
            if response.status_code == 200:
                data = response.json()
                if data.get("access_token"):
                    self.log_test("Regular User Login", True, "Regular user login successful")
                    return True
                else:
                    self.log_test("Regular User Login", False, "Missing access token", data)
                    return False
            else:
                self.log_test("Regular User Login", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Regular User Login", False, f"Error: {str(e)}")
            return False
    
    def test_jwt_token_validation(self):
        """Test JWT token validation with protected endpoints"""
        if not self.regular_user_token:
            self.log_test("JWT Token Validation", False, "No user token available for testing")
            return False
        
        headers = {"Authorization": f"Bearer {self.regular_user_token}"}
        
        try:
            response = self.session.get(f"{self.base_url}/me", headers=headers)
            if response.status_code == 200:
                data = response.json()
                if data.get("email") == self.regular_user_email:
                    self.log_test("JWT Token Validation", True, "JWT token validation working correctly")
                    return True
                else:
                    self.log_test("JWT Token Validation", False, "Wrong user data returned", data)
                    return False
            else:
                self.log_test("JWT Token Validation", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("JWT Token Validation", False, f"Error: {str(e)}")
            return False
    
    def test_product_management(self):
        """Test product CRUD operations and filtering"""
        # Test getting public products
        try:
            response = self.session.get(f"{self.base_url}/products")
            if response.status_code == 200:
                products = response.json()
                if isinstance(products, list) and len(products) > 0:
                    # Check if we have products from both collections
                    carthage_products = [p for p in products if p.get("collection") == "Carthage"]
                    sidi_products = [p for p in products if p.get("collection") == "Sidi Bou Said"]
                    
                    if carthage_products and sidi_products:
                        self.log_test("Product Retrieval", True, f"Retrieved {len(products)} products from both collections")
                    else:
                        self.log_test("Product Retrieval", False, "Missing products from expected collections", 
                                    f"Carthage: {len(carthage_products)}, Sidi Bou Said: {len(sidi_products)}")
                        return False
                else:
                    self.log_test("Product Retrieval", False, "No products found or invalid response", products)
                    return False
            else:
                self.log_test("Product Retrieval", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Product Retrieval", False, f"Error: {str(e)}")
            return False
        
        # Test collection filtering
        try:
            response = self.session.get(f"{self.base_url}/products?collection=Carthage")
            if response.status_code == 200:
                products = response.json()
                if all(p.get("collection") == "Carthage" for p in products):
                    self.log_test("Collection Filtering", True, f"Carthage collection filter working ({len(products)} products)")
                else:
                    self.log_test("Collection Filtering", False, "Collection filter not working properly", products)
                    return False
            else:
                self.log_test("Collection Filtering", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Collection Filtering", False, f"Error: {str(e)}")
            return False
        
        # Test category filtering
        try:
            response = self.session.get(f"{self.base_url}/products?category=Éclairage")
            if response.status_code == 200:
                products = response.json()
                if all(p.get("category") == "Éclairage" for p in products):
                    self.log_test("Category Filtering", True, f"Category filter working ({len(products)} products)")
                    return True
                else:
                    self.log_test("Category Filtering", False, "Category filter not working properly", products)
                    return False
            else:
                self.log_test("Category Filtering", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Category Filtering", False, f"Error: {str(e)}")
            return False
    
    def test_professional_access_control(self):
        """Test professional B2B system and access control"""
        if not self.professional_user_token:
            self.log_test("Professional Access Control", False, "No professional user token available")
            return False
        
        # Test unverified professional trying to access professional products
        headers = {"Authorization": f"Bearer {self.professional_user_token}"}
        
        try:
            response = self.session.get(f"{self.base_url}/products?professional_only=true", headers=headers)
            if response.status_code == 403:
                self.log_test("Unverified Professional Access", True, "Unverified professional correctly denied access")
            else:
                self.log_test("Unverified Professional Access", False, f"Expected 403, got {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Unverified Professional Access", False, f"Error: {str(e)}")
            return False
        
        # Admin verifies the professional user
        if not self.admin_token:
            self.log_test("Professional Verification", False, "No admin token available")
            return False
        
        admin_headers = {"Authorization": f"Bearer {self.admin_token}"}
        
        # First get the professional user ID
        try:
            response = self.session.get(f"{self.base_url}/admin/pending-users", headers=admin_headers)
            if response.status_code == 200:
                pending_users = response.json()
                if pending_users:
                    professional_user_id = pending_users[0]["id"]
                    
                    # Verify the professional user
                    verify_response = self.session.post(f"{self.base_url}/admin/verify-user/{professional_user_id}", headers=admin_headers)
                    if verify_response.status_code == 200:
                        self.log_test("Professional Verification", True, "Professional user verified by admin")
                    else:
                        self.log_test("Professional Verification", False, f"HTTP {verify_response.status_code}", verify_response.text)
                        return False
                else:
                    self.log_test("Professional Verification", False, "No pending professional users found")
                    return False
            else:
                self.log_test("Professional Verification", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Professional Verification", False, f"Error: {str(e)}")
            return False
        
        # Test verified professional accessing professional products
        try:
            response = self.session.get(f"{self.base_url}/products?professional_only=true", headers=headers)
            if response.status_code == 200:
                products = response.json()
                if isinstance(products, list):
                    professional_products = [p for p in products if p.get("is_professional") == True]
                    if professional_products:
                        self.log_test("Verified Professional Access", True, f"Verified professional can access {len(professional_products)} exclusive products")
                        return True
                    else:
                        self.log_test("Verified Professional Access", False, "No professional products found", products)
                        return False
                else:
                    self.log_test("Verified Professional Access", False, "Invalid response format", products)
                    return False
            else:
                self.log_test("Verified Professional Access", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Verified Professional Access", False, f"Error: {str(e)}")
            return False
    
    def test_quote_management(self):
        """Test quote creation and retrieval"""
        # Use dynamic email if available, otherwise use a default
        email = getattr(self, 'professional_user_email', 'jean.architect@designstudio.fr')
        
        quote_data = {
            "company_name": "Design Studio Premium",
            "first_name": "Jean",
            "last_name": "Architect",
            "email": email,
            "phone": "+33987654321",
            "message": "Nous souhaitons équiper notre nouveau showroom avec votre collection Carthage. Pouvez-vous nous faire un devis pour 5 lampes premium et 2 canapés luxe?",
            "products": ["product-id-1", "product-id-2"]
        }
        
        # Test quote creation
        try:
            response = self.session.post(f"{self.base_url}/quotes", json=quote_data)
            if response.status_code == 200:
                quote = response.json()
                if quote.get("id") and quote.get("status") == "pending":
                    self.log_test("Quote Creation", True, "Quote created successfully with pending status")
                else:
                    self.log_test("Quote Creation", False, "Quote missing required fields", quote)
                    return False
            else:
                self.log_test("Quote Creation", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Quote Creation", False, f"Error: {str(e)}")
            return False
        
        # Test admin quote retrieval
        if not self.admin_token:
            self.log_test("Quote Retrieval", False, "No admin token available")
            return False
        
        admin_headers = {"Authorization": f"Bearer {self.admin_token}"}
        
        try:
            response = self.session.get(f"{self.base_url}/quotes", headers=admin_headers)
            if response.status_code == 200:
                quotes = response.json()
                if isinstance(quotes, list) and len(quotes) > 0:
                    self.log_test("Quote Retrieval", True, f"Admin can retrieve {len(quotes)} quotes")
                    return True
                else:
                    self.log_test("Quote Retrieval", False, "No quotes found or invalid response", quotes)
                    return False
            else:
                self.log_test("Quote Retrieval", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Quote Retrieval", False, f"Error: {str(e)}")
            return False
    
    def test_admin_endpoints(self):
        """Test admin-specific endpoints"""
        if not self.admin_token:
            self.log_test("Admin Endpoints", False, "No admin token available")
            return False
        
        admin_headers = {"Authorization": f"Bearer {self.admin_token}"}
        
        # Test getting pending users
        try:
            response = self.session.get(f"{self.base_url}/admin/pending-users", headers=admin_headers)
            if response.status_code == 200:
                users = response.json()
                self.log_test("Admin Pending Users", True, f"Admin can access pending users ({len(users)} found)")
                return True
            else:
                self.log_test("Admin Pending Users", False, f"HTTP {response.status_code}", response.text)
                return False
        except Exception as e:
            self.log_test("Admin Pending Users", False, f"Error: {str(e)}")
            return False
    
    def run_all_tests(self):
        """Run all backend tests in sequence"""
        print("🏛️ MAISON ZEPHIRA Backend API Testing Suite")
        print("=" * 60)
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Test sequence based on dependencies
        tests = [
            ("Root Endpoint", self.test_root_endpoint),
            ("Sample Data Initialization", self.test_sample_data_initialization),
            ("User Registration", self.test_user_registration),
            ("User Login", self.test_user_login),
            ("JWT Token Validation", self.test_jwt_token_validation),
            ("Product Management", self.test_product_management),
            ("Professional Access Control", self.test_professional_access_control),
            ("Quote Management", self.test_quote_management),
            ("Admin Endpoints", self.test_admin_endpoints)
        ]
        
        passed = 0
        failed = 0
        
        for test_name, test_func in tests:
            print(f"\n🧪 Running: {test_name}")
            try:
                if test_func():
                    passed += 1
                else:
                    failed += 1
            except Exception as e:
                print(f"❌ FAIL {test_name}: Unexpected error - {str(e)}")
                failed += 1
        
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        print(f"📈 Success Rate: {(passed/(passed+failed)*100):.1f}%")
        
        if failed > 0:
            print("\n🚨 FAILED TESTS:")
            for result in self.test_results:
                if not result["success"]:
                    print(f"   • {result['test']}: {result['message']}")
        
        return failed == 0

if __name__ == "__main__":
    tester = APITester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)