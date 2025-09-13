import React, { useState, useEffect, createContext, useContext } from "react";
import "./App.css";
import { BrowserRouter, Routes, Route, Link, useNavigate } from "react-router-dom";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Context
const AuthContext = createContext();

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      const response = await axios.get(`${API}/me`);
      setUser(response.data);
    } catch (error) {
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const response = await axios.post(`${API}/login`, { email, password });
      const { access_token, user: userData } = response.data;
      localStorage.setItem('token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      setUser(userData);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.detail || 'Erreur de connexion' };
    }
  };

  const register = async (userData) => {
    try {
      const response = await axios.post(`${API}/register`, userData);
      const { access_token, user: newUser } = response.data;
      localStorage.setItem('token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      setUser(newUser);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.detail || 'Erreur d\'inscription' };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

// Header Component
const Header = () => {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="bg-white shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center space-x-2">
            <div className="text-2xl font-bold text-amber-600">MAISON ZEPHIRA</div>
          </Link>
          
          <nav className="hidden md:flex space-x-8">
            <Link to="/" className="text-gray-700 hover:text-amber-600 transition-colors">Accueil</Link>
            <Link to="/marque" className="text-gray-700 hover:text-amber-600 transition-colors">Marque</Link>
            <Link to="/collections" className="text-gray-700 hover:text-amber-600 transition-colors">Collections</Link>
            <Link to="/boutique" className="text-gray-700 hover:text-amber-600 transition-colors">Boutique</Link>
            {user?.is_professional && user?.is_verified && (
              <Link to="/pro" className="text-blue-600 hover:text-blue-800 transition-colors font-medium">Espace Pro</Link>
            )}
            <Link to="/contact" className="text-gray-700 hover:text-amber-600 transition-colors">Contact</Link>
          </nav>

          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-600">Bonjour, {user.first_name}</span>
                {user.is_professional && !user.is_verified && (
                  <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">En attente de vérification</span>
                )}
                <button
                  onClick={logout}
                  className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-colors"
                >
                  Déconnexion
                </button>
              </div>
            ) : (
              <div className="flex space-x-2">
                <Link
                  to="/login"
                  className="text-gray-600 hover:text-gray-800 px-3 py-2 rounded-md transition-colors"
                >
                  Connexion
                </Link>
                <Link
                  to="/register"
                  className="bg-amber-600 text-white px-4 py-2 rounded-md hover:bg-amber-700 transition-colors"
                >
                  Inscription
                </Link>
              </div>
            )}
          </div>

          <button 
            className="md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <div className="w-6 h-6 flex flex-col justify-center items-center">
              <span className={`bg-gray-600 block h-0.5 w-6 rounded-sm transition-all duration-300 ${mobileMenuOpen ? 'rotate-45 translate-y-1' : ''}`}></span>
              <span className={`bg-gray-600 block h-0.5 w-6 rounded-sm my-0.5 transition-all duration-300 ${mobileMenuOpen ? 'opacity-0' : ''}`}></span>
              <span className={`bg-gray-600 block h-0.5 w-6 rounded-sm transition-all duration-300 ${mobileMenuOpen ? '-rotate-45 -translate-y-1' : ''}`}></span>
            </div>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t">
          <div className="px-2 pt-2 pb-3 space-y-1">
            <Link to="/" className="block px-3 py-2 text-gray-700 hover:text-amber-600">Accueil</Link>
            <Link to="/marque" className="block px-3 py-2 text-gray-700 hover:text-amber-600">Marque</Link>
            <Link to="/collections" className="block px-3 py-2 text-gray-700 hover:text-amber-600">Collections</Link>
            <Link to="/boutique" className="block px-3 py-2 text-gray-700 hover:text-amber-600">Boutique</Link>
            {user?.is_professional && user?.is_verified && (
              <Link to="/pro" className="block px-3 py-2 text-blue-600 hover:text-blue-800 font-medium">Espace Pro</Link>
            )}
            <Link to="/contact" className="block px-3 py-2 text-gray-700 hover:text-amber-600">Contact</Link>
            {user ? (
              <button
                onClick={logout}
                className="block w-full text-left px-3 py-2 text-gray-700 hover:text-gray-900"
              >
                Déconnexion
              </button>
            ) : (
              <>
                <Link to="/login" className="block px-3 py-2 text-gray-700 hover:text-gray-900">Connexion</Link>
                <Link to="/register" className="block px-3 py-2 text-amber-600 hover:text-amber-700">Inscription</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

// Footer Component
const Footer = () => {
  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <h3 className="text-2xl font-bold text-amber-400 mb-4">MAISON ZEPHIRA</h3>
            <p className="text-gray-300 mb-4">
              Créateur de décoration intérieure premium, nous sublisons vos espaces avec 
              des pièces uniques inspirées de l'art méditerranéen.
            </p>
          </div>
          
          <div>
            <h4 className="text-lg font-semibold mb-4">Navigation</h4>
            <ul className="space-y-2">
              <li><Link to="/marque" className="text-gray-300 hover:text-white transition-colors">Notre Marque</Link></li>
              <li><Link to="/collections" className="text-gray-300 hover:text-white transition-colors">Collections</Link></li>
              <li><Link to="/boutique" className="text-gray-300 hover:text-white transition-colors">Boutique</Link></li>
              <li><Link to="/contact" className="text-gray-300 hover:text-white transition-colors">Contact</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="text-lg font-semibold mb-4">Professionnels</h4>
            <ul className="space-y-2">
              <li><Link to="/register?type=pro" className="text-gray-300 hover:text-white transition-colors">Compte Pro</Link></li>
              <li><Link to="/pro" className="text-gray-300 hover:text-white transition-colors">Catalogue Pro</Link></li>
              <li><Link to="/contact" className="text-gray-300 hover:text-white transition-colors">Demande de Devis</Link></li>
            </ul>
          </div>
        </div>
        
        <div className="mt-8 pt-8 border-t border-gray-800 text-center">
          <p className="text-gray-300">&copy; 2025 Maison Zephira. Tous droits réservés.</p>
        </div>
      </div>
    </footer>
  );
};

// Home Page
const Home = () => {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    fetchFeaturedProducts();
  }, []);

  const fetchFeaturedProducts = async () => {
    try {
      const response = await axios.get(`${API}/products`);
      setProducts(response.data.slice(0, 3));
    } catch (error) {
      console.error('Erreur lors du chargement des produits:', error);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1581784878214-8d5596b98a01?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjBpbnRlcmlvciUyMGRlc2lnbnxlbnwwfHx8fDE3NTc3ODI0Mzd8MA&ixlib=rb-4.1.0&q=85)'
          }}
        />
        <div className="absolute inset-0 bg-black bg-opacity-40" />
        
        <div className="relative z-10 text-center text-white max-w-4xl mx-auto px-4">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 tracking-tight">
            MAISON ZEPHIRA
          </h1>
          <p className="text-xl md:text-2xl mb-8 font-light">
            L'art de vivre méditerranéen dans votre intérieur
          </p>
          <div className="space-x-4">
            <Link
              to="/collections"
              className="inline-block bg-amber-600 text-white px-8 py-4 rounded-md text-lg font-medium hover:bg-amber-700 transition-colors"
            >
              Découvrir nos Collections
            </Link>
            <Link
              to="/boutique"
              className="inline-block border-2 border-white text-white px-8 py-4 rounded-md text-lg font-medium hover:bg-white hover:text-gray-900 transition-colors"
            >
              Boutique
            </Link>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold text-gray-900 mb-6">
                Notre Manifeste
              </h2>
              <p className="text-lg text-gray-600 mb-6">
                Maison Zephira puise son inspiration dans la richesse culturelle de la Méditerranée, 
                en particulier dans l'héritage artistique de Carthage et la beauté pittoresque de Sidi Bou Said.
              </p>
              <p className="text-lg text-gray-600 mb-8">
                Chaque pièce de notre collection raconte une histoire, mêlant traditions séculaires 
                et design contemporain pour créer des espaces uniques et intemporels.
              </p>
              <Link
                to="/marque"
                className="inline-block bg-amber-600 text-white px-6 py-3 rounded-md hover:bg-amber-700 transition-colors"
              >
                En savoir plus
              </Link>
            </div>
            <div className="relative">
              <img
                src="https://images.unsplash.com/photo-1576698483491-8c43f0862543?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwyfHxsdXh1cnklMjBpbnRlcmlvciUyMGRlc2lnbnxlbnwwfHx8fDE3NTc3ODI0Mzd8MA&ixlib=rb-4.1.0&q=85"
                alt="Intérieur Maison Zephira"
                className="rounded-lg shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Nos Pièces Phares
            </h2>
            <p className="text-xl text-gray-600">
              Découvrez une sélection de nos créations les plus emblématiques
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {products.map(product => (
              <div key={product.id} className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
                <img
                  src={product.images[0]}
                  alt={product.name}
                  className="w-full h-64 object-cover"
                />
                <div className="p-6">
                  <div className="text-sm text-amber-600 font-medium mb-2">{product.collection}</div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{product.name}</h3>
                  <p className="text-gray-600 mb-4">{product.description}</p>
                  <div className="flex justify-between items-center">
                    <span className="text-2xl font-bold text-gray-900">{product.price}€</span>
                    <Link
                      to={`/produit/${product.id}`}
                      className="bg-amber-600 text-white px-4 py-2 rounded-md hover:bg-amber-700 transition-colors"
                    >
                      Voir détails
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          <div className="text-center mt-12">
            <Link
              to="/boutique"
              className="inline-block bg-gray-900 text-white px-8 py-4 rounded-md text-lg font-medium hover:bg-gray-800 transition-colors"
            >
              Voir toute la collection
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-amber-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            Vous êtes un professionnel ?
          </h2>
          <p className="text-xl text-amber-100 mb-8">
            Accédez à notre catalogue exclusif et bénéficiez de tarifs préférentiels
          </p>
          <Link
            to="/register?type=pro"
            className="inline-block bg-white text-amber-600 px-8 py-4 rounded-md text-lg font-medium hover:bg-gray-100 transition-colors"
          >
            Créer un compte professionnel
          </Link>
        </div>
      </section>
    </div>
  );
};

// Collections Page
const Collections = () => {
  return (
    <div className="min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Nos Collections</h1>
          <p className="text-xl text-gray-600">
            Découvrez l'univers Maison Zephira à travers nos collections exclusives
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Collection Carthage */}
          <div className="group cursor-pointer">
            <div className="relative overflow-hidden rounded-lg mb-6">
              <img
                src="https://images.unsplash.com/photo-1564078516393-cf04bd966897?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwzfHxsdXh1cnklMjBpbnRlcmlvciUyMGRlc2lnbnxlbnwwfHx8fDE3NTc3ODI0Mzd8MA&ixlib=rb-4.1.0&q=85"
                alt="Collection Carthage"
                className="w-full h-80 object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="absolute bottom-6 left-6 text-white">
                <h3 className="text-3xl font-bold mb-2">Collection Carthage</h3>
                <p className="text-lg opacity-90">Noblesse et raffinement</p>
              </div>
            </div>
            <div className="space-y-4">
              <p className="text-gray-600">
                Inspirée de la grandeur carthaginoise, cette collection marie élégance intemporelle 
                et sophistication contemporaine. Chaque pièce évoque la richesse culturelle et 
                l'art de vivre méditerranéen.
              </p>
              <Link
                to="/boutique?collection=Carthage"
                className="inline-block bg-amber-600 text-white px-6 py-3 rounded-md hover:bg-amber-700 transition-colors"
              >
                Découvrir la collection
              </Link>
            </div>
          </div>

          {/* Collection Sidi Bou Said */}
          <div className="group cursor-pointer">
            <div className="relative overflow-hidden rounded-lg mb-6">
              <img
                src="https://images.unsplash.com/photo-1599696848652-f0ff23bc911f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHw0fHxsdXh1cnklMjBpbnRlcmlvciUyMGRlc2lnbnxlbnwwfHx8fDE3NTc3ODI0Mzd8MA&ixlib=rb-4.1.0&q=85"
                alt="Collection Sidi Bou Said"
                className="w-full h-80 object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="absolute bottom-6 left-6 text-white">
                <h3 className="text-3xl font-bold mb-2">Collection Sidi Bou Said</h3>
                <p className="text-lg opacity-90">Fraîcheur méditerranéenne</p>
              </div>
            </div>
            <div className="space-y-4">
              <p className="text-gray-600">
                Capturant l'essence du célèbre village tunisien, cette collection se distingue 
                par ses nuances de bleu et blanc, évoquant la sérénité des ruelles pittoresques 
                et la beauté de la côte méditerranéenne.
              </p>
              <Link
                to="/boutique?collection=Sidi Bou Said"
                className="inline-block bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 transition-colors"
              >
                Découvrir la collection
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Boutique Page
const Boutique = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ collection: '', category: '' });

  useEffect(() => {
    fetchProducts();
  }, [filter]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filter.collection) params.append('collection', filter.collection);
      if (filter.category) params.append('category', filter.category);
      
      const response = await axios.get(`${API}/products?${params}`);
      setProducts(response.data);
    } catch (error) {
      console.error('Erreur lors du chargement des produits:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Boutique</h1>
          <p className="text-xl text-gray-600">
            Découvrez notre sélection de pièces d'exception
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-8">
          <select
            value={filter.collection}
            onChange={(e) => setFilter({ ...filter, collection: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
          >
            <option value="">Toutes les collections</option>
            <option value="Carthage">Carthage</option>
            <option value="Sidi Bou Said">Sidi Bou Said</option>
          </select>
          
          <select
            value={filter.category}
            onChange={(e) => setFilter({ ...filter, category: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
          >
            <option value="">Toutes les catégories</option>
            <option value="Éclairage">Éclairage</option>
            <option value="Décoration">Décoration</option>
            <option value="Mobilier">Mobilier</option>
          </select>
        </div>

        {/* Products Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Chargement des produits...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {products.map(product => (
              <div key={product.id} className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
                <img
                  src={product.images[0]}
                  alt={product.name}
                  className="w-full h-64 object-cover"
                />
                <div className="p-6">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-sm text-amber-600 font-medium">{product.collection}</span>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">{product.category}</span>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{product.name}</h3>
                  <p className="text-gray-600 mb-4 line-clamp-2">{product.description}</p>
                  <div className="flex justify-between items-center">
                    <span className="text-2xl font-bold text-gray-900">{product.price}€</span>
                    <div className="space-x-2">
                      <Link
                        to={`/produit/${product.id}`}
                        className="bg-amber-600 text-white px-4 py-2 rounded-md hover:bg-amber-700 transition-colors"
                      >
                        Voir détails
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && products.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-600">Aucun produit trouvé avec ces filtres.</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Professional Space
const ProfessionalSpace = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.is_professional && user?.is_verified) {
      fetchProfessionalProducts();
    }
  }, [user]);

  const fetchProfessionalProducts = async () => {
    try {
      const response = await axios.get(`${API}/products?professional_only=true`);
      setProducts(response.data);
    } catch (error) {
      console.error('Erreur lors du chargement des produits professionnels:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!user?.is_professional) {
    return (
      <div className="min-h-screen py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-6">Espace Professionnel</h1>
          <p className="text-xl text-gray-600 mb-8">
            Cet espace est réservé aux professionnels de la décoration et de l'aménagement.
          </p>
          <Link
            to="/register?type=pro"
            className="inline-block bg-amber-600 text-white px-8 py-4 rounded-md text-lg font-medium hover:bg-amber-700 transition-colors"
          >
            Créer un compte professionnel
          </Link>
        </div>
      </div>
    );
  }

  if (!user.is_verified) {
    return (
      <div className="min-h-screen py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-6">Compte en attente de vérification</h1>
          <p className="text-xl text-gray-600 mb-8">
            Votre compte professionnel est en cours de vérification. Vous recevrez un email 
            de confirmation une fois la vérification terminée.
          </p>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
            <h3 className="text-lg font-medium text-yellow-800 mb-2">Prochaines étapes :</h3>
            <ul className="text-left text-yellow-700 space-y-1">
              <li>• Vérification de vos informations d'entreprise</li>
              <li>• Validation de votre statut professionnel</li>
              <li>• Activation de votre accès au catalogue exclusif</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Catalogue Professionnel</h1>
          <p className="text-xl text-gray-600">
            Découvrez notre gamme exclusive réservée aux professionnels
          </p>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Chargement du catalogue professionnel...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {products.map(product => (
              <div key={product.id} className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow border-l-4 border-blue-600">
                <img
                  src={product.images[0]}
                  alt={product.name}
                  className="w-full h-64 object-cover"
                />
                <div className="p-6">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-sm text-blue-600 font-medium">{product.collection}</span>
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">PRO</span>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{product.name}</h3>
                  <p className="text-gray-600 mb-4">{product.description}</p>
                  <div className="flex justify-between items-center">
                    <span className="text-2xl font-bold text-gray-900">{product.price}€</span>
                    <Link
                      to="/contact?type=devis"
                      className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                    >
                      Demander un devis
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-12 text-center">
          <Link
            to="/contact?type=devis"
            className="inline-block bg-blue-600 text-white px-8 py-4 rounded-md text-lg font-medium hover:bg-blue-700 transition-colors"
          >
            Demander un devis personnalisé
          </Link>
        </div>
      </div>
    </div>
  );
};

// Contact Page with Quote Form
const Contact = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    company_name: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    message: '',
    products: []
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await axios.post(`${API}/quotes`, formData);
      setSuccess(true);
      setFormData({
        company_name: '',
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        message: '',
        products: []
      });
    } catch (error) {
      console.error('Erreur lors de l\'envoi du devis:', error);
      alert('Erreur lors de l\'envoi. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen py-12">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="bg-green-50 border border-green-200 rounded-lg p-8">
            <h1 className="text-3xl font-bold text-green-800 mb-4">Demande envoyée avec succès !</h1>
            <p className="text-green-700 mb-6">
              Votre demande de devis a été transmise à notre équipe. Nous vous recontacterons dans les plus brefs délais.
            </p>
            <button
              onClick={() => setSuccess(false)}
              className="bg-green-600 text-white px-6 py-3 rounded-md hover:bg-green-700 transition-colors mr-4"
            >
              Nouvelle demande
            </button>
            <Link
              to="/"
              className="inline-block bg-gray-600 text-white px-6 py-3 rounded-md hover:bg-gray-700 transition-colors"
            >
              Retour à l'accueil
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Contact & Devis</h1>
          <p className="text-xl text-gray-600">
            Parlons de votre projet de décoration intérieure
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Informations de contact</h2>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-6 h-6 bg-amber-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm">📧</span>
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">Email</h3>
                  <p className="text-gray-600">contact@maisonzephira.com</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-6 h-6 bg-amber-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm">📞</span>
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">Téléphone</h3>
                  <p className="text-gray-600">+33 1 23 45 67 89</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-6 h-6 bg-amber-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm">🏢</span>
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">Showroom</h3>
                  <p className="text-gray-600">123 Avenue des Arts<br />75001 Paris, France</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-6 h-6 bg-amber-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm">🕒</span>
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">Horaires</h3>
                  <p className="text-gray-600">Lun-Ven: 9h-18h<br />Sam: 10h-16h</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Demande de devis</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Prénom *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nom *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Raison sociale *
                </label>
                <input
                  type="text"
                  required
                  value={formData.company_name}
                  onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Téléphone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description de votre projet *
                </label>
                <textarea
                  rows={5}
                  required
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Décrivez votre projet, vos besoins, budget estimé, délais..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-amber-600 text-white py-3 px-6 rounded-md font-medium hover:bg-amber-700 transition-colors disabled:opacity-50"
              >
                {loading ? 'Envoi en cours...' : 'Envoyer la demande'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

// Login Page
const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await login(formData.email, formData.password);
    
    if (result.success) {
      navigate('/');
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen py-12">
      <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Connexion</h1>
          <p className="text-gray-600">Accédez à votre espace personnel</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <p className="text-red-600">{error}</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mot de passe
            </label>
            <input
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-amber-600 text-white py-3 px-6 rounded-md font-medium hover:bg-amber-700 transition-colors disabled:opacity-50"
          >
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-gray-600">
            Pas encore de compte ?{' '}
            <Link to="/register" className="text-amber-600 hover:text-amber-700 font-medium">
              S'inscrire
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

// Register Page
const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    phone: '',
    is_professional: false,
    company_name: '',
    siret: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('type') === 'pro') {
      setFormData(prev => ({ ...prev, is_professional: true }));
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await register(formData);
    
    if (result.success) {
      navigate('/');
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen py-12">
      <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            {formData.is_professional ? 'Inscription Professionnelle' : 'Inscription'}
          </h1>
          <p className="text-gray-600">
            {formData.is_professional 
              ? 'Créez votre compte professionnel pour accéder au catalogue exclusif'
              : 'Créez votre compte pour découvrir nos collections'
            }
          </p>
        </div>

        <div className="mb-6">
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              type="button"
              onClick={() => setFormData({ ...formData, is_professional: false })}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                !formData.is_professional
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Particulier
            </button>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, is_professional: true })}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                formData.is_professional
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Professionnel
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <p className="text-red-600">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Prénom *
              </label>
              <input
                type="text"
                required
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nom *
              </label>
              <input
                type="text"
                required
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email *
            </label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mot de passe *
            </label>
            <input
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Téléphone
            </label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            />
          </div>

          {formData.is_professional && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom de l'entreprise *
                </label>
                <input
                  type="text"
                  required
                  value={formData.company_name}
                  onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  SIRET
                </label>
                <input
                  type="text"
                  value={formData.siret}
                  onChange={(e) => setFormData({ ...formData, siret: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                <p className="text-blue-700 text-sm">
                  <strong>Note :</strong> Votre compte professionnel sera vérifié avant activation. 
                  Vous recevrez un email de confirmation une fois la vérification terminée.
                </p>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-amber-600 text-white py-3 px-6 rounded-md font-medium hover:bg-amber-700 transition-colors disabled:opacity-50"
          >
            {loading ? 'Inscription...' : 'S\'inscrire'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-gray-600">
            Déjà un compte ?{' '}
            <Link to="/login" className="text-amber-600 hover:text-amber-700 font-medium">
              Se connecter
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

// Marque Page
const Marque = () => {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-96 flex items-center justify-center overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1616046229478-9901c5536a45?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHwxfHxob21lJTIwZGVjb3J8ZW58MHx8fHwxNzU3NzUxNTI2fDA&ixlib=rb-4.1.0&q=85)'
          }}
        />
        <div className="absolute inset-0 bg-black bg-opacity-50" />
        
        <div className="relative z-10 text-center text-white max-w-4xl mx-auto px-4">
          <h1 className="text-5xl md:text-6xl font-bold mb-4">Notre Histoire</h1>
          <p className="text-xl md:text-2xl font-light">
            L'héritage méditerranéen au cœur de la décoration moderne
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        
        {/* Manifeste */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">Notre Manifeste</h2>
          <div className="prose prose-lg max-w-none">
            <p className="text-gray-600 text-lg leading-relaxed mb-6">
              Maison Zephira puise son inspiration dans la richesse culturelle de la Méditerranée, 
              en particulier dans l'héritage artistique de Carthage et la beauté pittoresque de Sidi Bou Said. 
              Notre nom évoque le souffle léger et rafraîchissant du vent méditerranéen, 
              porteur de traditions millénaires et de modernité.
            </p>
            <p className="text-gray-600 text-lg leading-relaxed mb-6">
              Nous croyons que chaque intérieur raconte une histoire unique, mêlant l'héritage du passé 
              aux aspirations du présent. Nos créations célèbrent cette fusion harmonieuse entre 
              tradition et innovation, entre artisanat ancestral et design contemporain.
            </p>
            <p className="text-gray-600 text-lg leading-relaxed">
              Chaque pièce de nos collections est pensée pour transformer vos espaces en véritables 
              havres de paix, où l'art de vivre méditerranéen se déploie dans toute sa splendeur.
            </p>
          </div>
        </section>

        {/* Valeurs */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">Nos Valeurs</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-amber-50 p-6 rounded-lg">
              <h3 className="text-xl font-semibold text-amber-800 mb-3">Authenticité</h3>
              <p className="text-amber-700">
                Nous privilégions les matériaux nobles et les techniques artisanales traditionnelles, 
                garantissant l'authenticité et la qualité de chaque création.
              </p>
            </div>
            <div className="bg-blue-50 p-6 rounded-lg">
              <h3 className="text-xl font-semibold text-blue-800 mb-3">Innovation</h3>
              <p className="text-blue-700">
                Nous réinventons constamment les codes de la décoration méditerranéenne, 
                créant des pièces intemporelles adaptées aux modes de vie contemporains.
              </p>
            </div>
            <div className="bg-green-50 p-6 rounded-lg">
              <h3 className="text-xl font-semibold text-green-800 mb-3">Durabilité</h3>
              <p className="text-green-700">
                Nous nous engageons dans une démarche éco-responsable, privilégiant 
                les matériaux durables et les circuits courts de production.
              </p>
            </div>
            <div className="bg-purple-50 p-6 rounded-lg">
              <h3 className="text-xl font-semibold text-purple-800 mb-3">Excellence</h3>
              <p className="text-purple-700">
                Chaque détail compte dans nos créations. Nous poursuivons l'excellence 
                dans le design, la finition et le service client.
              </p>
            </div>
          </div>
        </section>

        {/* Histoire */}
        <section className="mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">Notre Histoire</h2>
          <div className="space-y-8">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-12 h-12 bg-amber-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">2020</span>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Naissance de Maison Zephira</h3>
                <p className="text-gray-600">
                  Fondée par des passionnés d'art méditerranéen, Maison Zephira voit le jour 
                  avec l'ambition de démocratiser l'élégance méditerranéenne dans la décoration intérieure.
                </p>
              </div>
            </div>
            
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">2022</span>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Lancement des Collections Signature</h3>
                <p className="text-gray-600">
                  Création de nos deux collections emblématiques : Carthage et Sidi Bou Said, 
                  qui rencontrent un succès immédiat auprès des particuliers et professionnels.
                </p>
              </div>
            </div>
            
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-12 h-12 bg-green-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">2024</span>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Expansion Digitale</h3>
                <p className="text-gray-600">
                  Lancement de notre plateforme digitale et de notre service dédié aux professionnels, 
                  permettant une expérience d'achat premium et personnalisée.
                </p>
              </div>
            </div>
            
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0 w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">2025</span>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Vers de Nouveaux Horizons</h3>
                <p className="text-gray-600">
                  Développement de nouvelles collections et expansion internationale, 
                  toujours guidés par notre passion pour l'art de vivre méditerranéen.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="text-center bg-gray-50 p-12 rounded-lg">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Rejoignez l'Aventure Maison Zephira
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Découvrez nos collections et laissez-vous inspirer par l'art de vivre méditerranéen
          </p>
          <div className="space-x-4">
            <Link
              to="/collections"
              className="inline-block bg-amber-600 text-white px-8 py-4 rounded-md text-lg font-medium hover:bg-amber-700 transition-colors"
            >
              Nos Collections
            </Link>
            <Link
              to="/contact"
              className="inline-block border-2 border-amber-600 text-amber-600 px-8 py-4 rounded-md text-lg font-medium hover:bg-amber-600 hover:text-white transition-colors"
            >
              Nous Contacter
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
};

// Main App Component
function App() {
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const initializeData = async () => {
      try {
        await axios.post(`${API}/init-data`);
        console.log('Données d\'exemple initialisées');
      } catch (error) {
        console.log('Les données existent déjà ou erreur d\'initialisation');
      } finally {
        setInitialized(true);
      }
    };

    initializeData();
  }, []);

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Initialisation de Maison Zephira...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <BrowserRouter>
        <AuthProvider>
          <Header />
          <main>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/marque" element={<Marque />} />
              <Route path="/collections" element={<Collections />} />
              <Route path="/boutique" element={<Boutique />} />
              <Route path="/pro" element={<ProfessionalSpace />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Routes>
          </main>
          <Footer />
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;