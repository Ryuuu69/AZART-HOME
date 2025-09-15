from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, File, UploadFile, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone
from passlib.context import CryptContext
import jwt
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import smtplib
import base64


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# JWT settings
SECRET_KEY = "maison-sidera-secret-key-2025"
ALGORITHM = "HS256"

# Define Models
class StatusCheck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

# Product Models
class Product(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    price: float
    category: str
    collection: str  # Carthage, Sidi Bou Said
    images: List[str]
    is_professional: bool = False  # True for B2B only products
    stock: int
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProductCreate(BaseModel):
    name: str
    description: str
    price: float
    category: str
    collection: str
    images: List[str]
    is_professional: bool = False
    stock: int

# User Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    first_name: str
    last_name: str
    phone: Optional[str] = None
    is_professional: bool = False
    company_name: Optional[str] = None
    siret: Optional[str] = None
    is_verified: bool = False
    is_admin: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    is_professional: bool = False
    company_name: Optional[str] = None
    siret: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

# Quote Models
class Quote(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    company_name: str
    first_name: str
    last_name: str
    email: EmailStr
    phone: str
    message: str
    products: List[str]  # Product IDs
    status: str = "pending"  # pending, approved, rejected
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class QuoteCreate(BaseModel):
    company_name: str
    first_name: str
    last_name: str
    email: EmailStr
    phone: str
    message: str
    products: List[str]

# Helper functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(user_id: str):
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc).timestamp() + 24 * 60 * 60  # 24 hours
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_data = await db.users.find_one({"id": user_id})
        if user_data is None:
            raise HTTPException(status_code=401, detail="User not found")
        
        return User(**user_data)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user_optional(credentials: Optional[HTTPAuthorizationCredentials] = Depends(HTTPBearer(auto_error=False))):
    """Get current user if token is provided, otherwise return None"""
    if not credentials:
        return None
    
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            return None
        
        user_data = await db.users.find_one({"id": user_id})
        if user_data is None:
            return None
        
        return User(**user_data)
    except (jwt.ExpiredSignatureError, jwt.JWTError):
        return None

def prepare_for_mongo(data):
    if isinstance(data, dict):
        for key, value in data.items():
            if isinstance(value, datetime):
                data[key] = value.isoformat()
    return data

def parse_from_mongo(item):
    if isinstance(item, dict):
        for key, value in item.items():
            if isinstance(value, str) and 'T' in value:
                try:
                    item[key] = datetime.fromisoformat(value.replace('Z', '+00:00'))
                except:
                    pass
    return item

# Routes
@api_router.get("/")
async def root():
    return {"message": "Bienvenue chez MAISON SIDERA - Décoration Intérieure Premium"}

# Authentication Routes
@api_router.post("/register", response_model=Token)
async def register(user: UserRegister):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email déjà utilisé")
    
    # Hash password
    hashed_password = get_password_hash(user.password)
    
    # Create user data
    user_data = user.dict()
    user_data.pop("password")
    user_data["password_hash"] = hashed_password
    user_data["id"] = str(uuid.uuid4())
    user_data["created_at"] = datetime.now(timezone.utc)
    
    # For professional accounts, require admin verification
    if user.is_professional:
        user_data["is_verified"] = False
    else:
        user_data["is_verified"] = True
    
    # Add default admin status
    user_data["is_admin"] = False
    
    # Store to database
    user_dict = prepare_for_mongo(user_data.copy())
    await db.users.insert_one(user_dict)
    
    # Create user object for response (without password_hash)
    response_user_data = user_data.copy()
    response_user_data.pop("password_hash")
    user_obj = User(**response_user_data)
    
    # Create token
    access_token = create_access_token(user_obj.id)
    
    return Token(access_token=access_token, token_type="bearer", user=user_obj)

@api_router.post("/login", response_model=Token)
async def login(user_login: UserLogin):
    user_data = await db.users.find_one({"email": user_login.email})
    if not user_data:
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")
    
    if not verify_password(user_login.password, user_data["password_hash"]):
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")
    
    user_obj = User(**user_data)
    access_token = create_access_token(user_obj.id)
    
    return Token(access_token=access_token, token_type="bearer", user=user_obj)

@api_router.get("/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# Product Routes
@api_router.get("/products", response_model=List[Product])
async def get_products(
    collection: Optional[str] = None,
    category: Optional[str] = None,
    professional_only: bool = False,
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    query = {}
    
    if collection:
        query["collection"] = collection
    if category:
        query["category"] = category
    
    # Handle professional products access
    if professional_only:
        if not current_user or not current_user.is_professional or not current_user.is_verified:
            raise HTTPException(status_code=403, detail="Accès réservé aux professionnels vérifiés")
        query["is_professional"] = True
    else:
        query["is_professional"] = False
    
    products = await db.products.find(query).to_list(1000)
    return [Product(**parse_from_mongo(product)) for product in products]

@api_router.get("/products/{product_id}", response_model=Product)
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Produit non trouvé")
    
    return Product(**parse_from_mongo(product))

@api_router.post("/products", response_model=Product)
async def create_product(
    product: ProductCreate,
    current_user: User = Depends(get_current_user)
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Accès admin requis")
    
    product_obj = Product(**product.dict())
    product_dict = prepare_for_mongo(product_obj.dict())
    await db.products.insert_one(product_dict)
    
    return product_obj

# Quote Routes
@api_router.post("/quotes", response_model=Quote)
async def create_quote(quote: QuoteCreate):
    quote_obj = Quote(**quote.dict(), user_id="anonymous")
    quote_dict = prepare_for_mongo(quote_obj.dict())
    await db.quotes.insert_one(quote_dict)
    
    return quote_obj

@api_router.get("/quotes", response_model=List[Quote])
async def get_quotes(current_user: User = Depends(get_current_user)):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Accès admin requis")
    
    quotes = await db.quotes.find().to_list(1000)
    return [Quote(**parse_from_mongo(quote)) for quote in quotes]

# Admin Routes
@api_router.post("/admin/verify-user/{user_id}")
async def verify_user(user_id: str, current_user: User = Depends(get_current_user)):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Accès admin requis")
    
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": {"is_verified": True}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    
    return {"message": "Utilisateur vérifié avec succès"}

@api_router.get("/admin/pending-users", response_model=List[User])
async def get_pending_users(current_user: User = Depends(get_current_user)):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Accès admin requis")
    
    users = await db.users.find({"is_professional": True, "is_verified": False}).to_list(1000)
    return [User(**parse_from_mongo(user)) for user in users]

# Initialize some sample data
@api_router.post("/init-data")
async def init_sample_data():
    # Check if data already exists
    existing_products = await db.products.count_documents({})
    if existing_products > 0:
        return {"message": "Les données existent déjà"}
    
    # Sample products for MAISON SIDERA
    sample_products = [
        {
            "name": "Lampe Carthage Premium",
            "description": "Lampe d'ambiance inspirée de l'architecture carthaginoise, finition cuivre pâle",
            "price": 450.0,
            "category": "Éclairage",
            "collection": "Carthage",
            "images": ["https://images.unsplash.com/photo-1581784878214-8d5596b98a01"],
            "is_professional": False,
            "stock": 15
        },
        {
            "name": "Vase Sidi Bou Said",
            "description": "Vase artisanal aux couleurs harmonieuses de Sidi Bou Said, tons nacre et calcaire",
            "price": 280.0,
            "category": "Décoration",
            "collection": "Sidi Bou Said",
            "images": ["https://images.unsplash.com/photo-1576698483491-8c43f0862543"],
            "is_professional": False,
            "stock": 8
        },
        {
            "name": "Canapé Carthage Luxe Pro",
            "description": "Canapé professionnel, revêtement sable premium, livraison et installation incluses",
            "price": 2800.0,
            "category": "Mobilier",
            "collection": "Carthage",
            "images": ["https://images.unsplash.com/photo-1564078516393-cf04bd966897"],
            "is_professional": True,
            "stock": 5
        }
    ]
    
    for product_data in sample_products:
        product_obj = Product(**product_data)
        product_dict = prepare_for_mongo(product_obj.dict())
        await db.products.insert_one(product_dict)
    
    # Create admin user
    admin_user = User(
        email="admin@maisonsidera.com",
        first_name="Admin",
        last_name="Sidera",
        is_admin=True,
        is_verified=True
    )
    admin_dict = prepare_for_mongo(admin_user.dict())
    admin_dict["password_hash"] = get_password_hash("admin123")
    await db.users.insert_one(admin_dict)
    
    return {"message": "Données d'exemple MAISON SIDERA créées avec succès"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()