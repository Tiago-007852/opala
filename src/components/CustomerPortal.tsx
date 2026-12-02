import { formatKz } from "../utils/format";
import DishPhoto from "./DishPhoto";
import MenuCard from "./MenuCard";
import DrinksMenu from "./DrinksMenu";
import Ornament from "./Ornament";
import FeaturedCarousel from "./FeaturedCarousel";
import { categories } from "../data/categories";
import { getCategoryCover } from "../utils/photos";
import { restaurant, whatsappLink, welcomeParagraphs, farewellParagraphs } from "../data/restaurant";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Menu as MenuIcon, 
  X, 
  ShoppingBag, 
  Plus, 
  Minus, 
  MapPin, 
  Clock, 
  Phone, 
  Instagram, 
  Facebook, 
  Calendar, 
  Users, 
  Sparkles, 
  ArrowRight, 
  ChevronRight, 
  CheckCircle2, 
  ShieldCheck, 
  MessageSquare,
  AlertCircle,
  HelpCircle,
  TrendingUp,
  Award,
  MessageCircle,
  Wine,
  UtensilsCrossed,
  UserRound,
  LogOut,
  ShieldCheck as ShieldIcon
} from "lucide-react";
import { MenuItem, CartItem, Order, Table, Booking, SiteAccount } from "../types";

const MenuSkeleton = () => (
  <div className="bg-brand-mist border border-line rounded-3xl overflow-hidden flex flex-col justify-between h-[450px] animate-pulse">
    <div>
      {/* Image placeholder */}
      <div className="h-56 bg-brand-mist relative">
        <div className="absolute inset-0 bg-gradient-to-t from-brand-soft via-brand-mist/40 to-transparent" />
        <div className="absolute top-4 left-4 flex gap-1.5">
          <div className="h-5 w-16 bg-brand-soft rounded-full" />
          <div className="h-5 w-12 bg-brand-soft rounded-full" />
        </div>
      </div>
      {/* Content */}
      <div className="p-6 space-y-3">
        <div className="flex justify-between items-start gap-4">
          <div className="h-6 bg-brand-soft rounded w-2/3" />
          <div className="h-6 bg-brand/10 rounded w-1/4" />
        </div>
        <div className="space-y-2 pt-2">
          <div className="h-3.5 bg-brand-mist rounded w-full" />
          <div className="h-3.5 bg-brand-mist rounded w-5/6" />
        </div>
      </div>
    </div>
    {/* Footer */}
    <div className="px-6 pb-6 pt-2 border-t border-line flex justify-between items-center">
      <div className="h-3.5 w-24 bg-brand-soft rounded" />
      <div className="h-8 w-24 bg-brand-soft rounded-full" />
    </div>
  </div>
);

interface CustomerPortalProps {
  state: {
    menuItems: MenuItem[];
    orders: Order[];
    tables: Table[];
    bookings: Booking[];
  };
  isLoading?: boolean;
  onPlaceOrder: (orderData: any) => Promise<any>;
  onMakeBooking: (bookingData: any) => Promise<any>;
  /** Conta autenticada (cliente ou administração). */
  account?: SiteAccount | null;
  onOpenAccount: (mode?: 'login' | 'register') => void;
  onLogout: () => void;
  onOpenAdminPanel: () => void;
}

export default function CustomerPortal({
  state,
  isLoading,
  onPlaceOrder,
  onMakeBooking,
  account = null,
  onOpenAccount,
  onLogout,
  onOpenAdminPanel,
}: CustomerPortalProps) {
  const [activeTab, setActiveTab] = useState<'home' | 'menu' | 'booking' | 'gallery' | 'about'>('home');
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
  const [selectedTag, setSelectedTag] = useState<string>('todos');
  
  // Product Detail Modal
  const [selectedProduct, setSelectedProduct] = useState<MenuItem | null>(null);
  const [productQty, setProductQty] = useState<number>(1);
  const [selectedExtras, setSelectedExtras] = useState<{ name: string; price: number }[]>([]);
  const [selectedSauce, setSelectedSauce] = useState<string>('');
  const [productNotes, setProductNotes] = useState<string>('');

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [cartNotes, setCartNotes] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'cartao' | 'transferência' | 'dinheiro' | 'online'>('cartao');
  const [customerName, setCustomerName] = useState<string>('');
  const [appliedCoupon, setAppliedCoupon] = useState<string>('');
  const [couponDiscount, setCouponDiscount] = useState<number>(0);
  const [couponMessage, setCouponMessage] = useState<string>('');

  // Table recognition
  const [tableId, setTableId] = useState<string | null>(null);

  // Active placed order tracker (for real-time acompanhamento)
  const [activePlacedOrder, setActivePlacedOrder] = useState<Order | null>(null);
  const [isTrackingOpen, setIsTrackingOpen] = useState<boolean>(false);

  // Booking Form State
  const [bookingForm, setBookingForm] = useState({
    name: '',
    phone: '',
    email: '',
    date: '',
    time: '',
    people: 2,
    notes: ''
  });
  const [bookingSuccess, setBookingSuccess] = useState<boolean>(false);

  // Conta autenticada → reservas e pedidos já com os dados da pessoa.
  useEffect(() => {
    if (!account) return;
    setBookingForm((form) => ({
      ...form,
      name: form.name || account.name,
      phone: form.phone || account.phone,
      email: form.email || account.email,
    }));
    setCustomerName((current) => current || account.name);
  }, [account]);

  // Parse table parameter from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mesa = params.get('mesa');
    if (mesa) {
      setTableId(mesa);
      // Greet table automatically and navigate to menu
      setActiveTab('menu');
    }
  }, []);

  // Update tracking order from global state changes in real-time
  useEffect(() => {
    if (activePlacedOrder) {
      const liveOrder = state.orders.find(o => o.id === activePlacedOrder.id);
      if (liveOrder) {
        setActivePlacedOrder(liveOrder);
      }
    }
  }, [state.orders, activePlacedOrder]);

  // Calculations
  const cartSubtotal = cart.reduce((sum, item) => {
    const extrasTotal = item.selectedExtras.reduce((s, ex) => s + ex.price, 0);
    return sum + (item.menuItem.price + extrasTotal) * item.quantity;
  }, 0);
  
  const cartTax = parseFloat((cartSubtotal * 0.1).toFixed(2));
  const cartDiscount = couponDiscount > 0 ? (appliedCoupon === 'VIPGOLD' ? 50 : parseFloat((cartSubtotal * (couponDiscount / 100)).toFixed(2))) : 0;
  const cartTotal = parseFloat((cartSubtotal + cartTax - cartDiscount).toFixed(2));

  const handleApplyCoupon = () => {
    const code = appliedCoupon.toUpperCase().trim();
    if (code === 'OPALA10') {
      setCouponDiscount(10);
      setCouponMessage('Cupom OPALA10 aplicado: 10% de desconto!');
    } else if (code === 'VIPGOLD' && cartSubtotal >= 300) {
      setCouponDiscount(50); // simulated fixed or huge percent
      setCouponMessage('Cupom VIPGOLD aplicado: R$ 50,00 de desconto!');
    } else if (code === 'BEMVINDO') {
      setCouponDiscount(15);
      setCouponMessage('Cupom BEMVINDO aplicado: 15% de desconto!');
    } else {
      setCouponDiscount(0);
      setCouponMessage('Cupom inválido ou valor mínimo não atingido.');
    }
  };

  const handleAddToCart = () => {
    if (!selectedProduct) return;
    const newItem: CartItem = {
      menuItem: selectedProduct,
      quantity: productQty,
      selectedExtras: [...selectedExtras],
      selectedSauce: selectedSauce,
      notes: productNotes
    };
    setCart([...cart, newItem]);
    
    // reset product modal states
    setSelectedProduct(null);
    setProductQty(1);
    setSelectedExtras([]);
    setSelectedSauce('');
    setProductNotes('');
  };

  const handleRemoveFromCart = (index: number) => {
    const updated = [...cart];
    updated.splice(index, 1);
    setCart(updated);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    const orderPayload = {
      tableId: tableId || "",
      items: cart,
      subtotal: cartSubtotal,
      tax: cartTax,
      discount: cartDiscount,
      total: cartTotal,
      paymentMethod: paymentMethod,
      status: "recebido",
      customerName: customerName || "Mesa " + (tableId || "Delivery"),
      notes: cartNotes
    };

    try {
      const placed = await onPlaceOrder(orderPayload);
      setActivePlacedOrder(placed);
      setCart([]);
      setIsCartOpen(false);
      setIsTrackingOpen(true);
    } catch (e) {
      console.error(e);
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingForm.name || !bookingForm.phone || !bookingForm.date) return;
    try {
      await onMakeBooking(bookingForm);
      setBookingSuccess(true);
      setTimeout(() => {
        setBookingSuccess(false);
        setActiveTab('home');
        // mantém os dados da conta para a próxima reserva
        setBookingForm({
          name: account?.name ?? '',
          phone: account?.phone ?? '',
          email: account?.email ?? '',
          date: '',
          time: '',
          people: 2,
          notes: ''
        });
      }, 4000);
    } catch (err) {
      console.error(err);
    }
  };

  // Filter Logic
  const filteredItems = state.menuItems.filter(item => {
    const matchesCategory = selectedCategory === 'todos' || item.category === selectedCategory;
    const matchesTag = selectedTag === 'todos' || item.tags.includes(selectedTag as any);
    return matchesCategory && matchesTag;
  });

  return (
    <div className="min-h-screen bg-white text-ink font-sans selection:bg-brand selection:text-white relative overflow-x-clip">
      
      {/* Sleek Theme Ambient Glows */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-8%] right-[-12%] w-[620px] h-[620px] bg-brand-light opacity-25 rounded-full blur-[140px]"></div>
        <div className="absolute top-[40%] left-[-10%] w-[420px] h-[420px] bg-brand-soft opacity-80 rounded-full blur-[120px]"></div>
      </div>

      {/* Table Welcome Banner */}
      {tableId && (
        <div id="table-banner" className="relative z-10 bg-gradient-to-r from-brand/10 via-brand/20 to-brand/10 border-b border-brand/30 py-3 px-4 text-center text-sm font-medium tracking-wide flex items-center justify-center gap-2">
          <Sparkles className="w-4 h-4 text-brand-deep animate-pulse" />
          <span>Atendimento digital ativo. Você está na <span className="text-brand-deep font-bold underline">Mesa {tableId}</span>. Todos os pedidos serão associados à sua mesa.</span>
        </div>
      )}

      {/* Header / Nav */}
      <header className="sticky top-0 z-40 bg-white/75 backdrop-blur-xl backdrop-saturate-150 border-b border-line/80 shadow-[0_10px_30px_-24px_rgba(15,30,48,0.35)] py-4 px-6 md:px-12 flex justify-between items-center transition-all">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-brand/60 to-transparent" />
        <button
          id="header-logo"
          onClick={() => setActiveTab('home')}
          aria-label="Opala, Lda — início"
          className="shrink-0 w-[58px] md:w-[92px] h-10"
        >
          <img
            src="/img/logo.png"
            alt="Opala, Lda"
            className="absolute top-0 left-6 md:left-12 h-[68px] md:h-[112px] w-auto drop-shadow-[0_14px_22px_rgba(43,114,181,0.35)]"
          />
        </button>

        <nav className="hidden md:flex items-center gap-8 text-[11px] uppercase tracking-[0.24em] font-semibold text-ink/55">
          <button 
            id="nav-home"
            onClick={() => setActiveTab('home')} 
            data-active={activeTab === 'home'}
            className={`nav-link hover:text-ink transition-colors py-1 ${activeTab === 'home' ? 'text-ink' : ''}`}
          >
            HOME
          </button>
          <button 
            id="nav-menu"
            onClick={() => setActiveTab('menu')} 
            data-active={activeTab === 'menu'}
            className={`nav-link hover:text-ink transition-colors py-1 ${activeTab === 'menu' ? 'text-ink' : ''}`}
          >
            CARDÁPIO DIGITAL
          </button>
          <button 
            id="nav-booking"
            onClick={() => setActiveTab('booking')} 
            data-active={activeTab === 'booking'}
            className={`nav-link hover:text-ink transition-colors py-1 ${activeTab === 'booking' ? 'text-ink' : ''}`}
          >
            RESERVAS
          </button>
          <button 
            id="nav-about"
            onClick={() => setActiveTab('about')} 
            data-active={activeTab === 'about'}
            className={`nav-link hover:text-ink transition-colors py-1 ${activeTab === 'about' ? 'text-ink' : ''}`}
          >
            A NOSSA CASA
          </button>
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-4">
          {/* Conta do site: entrar / criar conta · ou painel, se for a administração */}
          {account ? (
            <div className="flex items-center gap-1.5">
              {account.kind === 'admin' ? (
                <button
                  id="btn-open-admin"
                  onClick={onOpenAdminPanel}
                  className="bg-brand/10 border border-brand/40 text-brand-deep text-[10px] uppercase tracking-wider px-3.5 py-2 rounded-full flex items-center gap-1.5 hover:bg-brand/20 transition-all font-semibold"
                >
                  <ShieldIcon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Painel Admin</span>
                </button>
              ) : (
                <span className="hidden lg:flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-ink/65 px-2">
                  <UserRound className="w-3.5 h-3.5 text-brand-deep" />
                  {account.name.split(' ')[0]}
                </span>
              )}
              <button
                id="btn-account-logout"
                onClick={onLogout}
                title="Sair da conta"
                aria-label="Sair da conta"
                className="bg-brand-mist hover:bg-brand-soft p-2.5 rounded-full border border-line hover:border-ink/20 transition-all text-ink/65 hover:text-ink flex items-center justify-center"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              id="btn-account"
              onClick={() => onOpenAccount('login')}
              className="btn-ghost text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.18em] px-3.5 sm:px-4 py-2.5 rounded-full flex items-center gap-1.5 font-semibold whitespace-nowrap"
            >
              <UserRound className="w-3.5 h-3.5 text-brand-deep" />
              <span>Entrar</span>
            </button>
          )}

          {activePlacedOrder && (
            <button 
              id="btn-track-order"
              onClick={() => setIsTrackingOpen(true)}
              className="bg-brand/10 border border-brand/30 text-brand-deep text-[10px] uppercase tracking-wider px-3.5 py-2 rounded-full flex items-center gap-1.5 hover:bg-brand/20 transition-all font-semibold"
            >
              <Clock className="w-3 h-3 animate-spin text-brand-deep" />
              <span>Acompanhar Pedido</span>
            </button>
          )}

          <button 
            id="btn-cart"
            onClick={() => setIsCartOpen(true)}
            className="relative btn-primary p-2.5 rounded-full flex items-center justify-center"
          >
            <ShoppingBag className="w-5 h-5" />
            {cart.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-ink text-white text-[10px] font-bold min-w-5 h-5 px-1 rounded-full flex items-center justify-center ring-2 ring-white">
                {cart.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Mobile navigation (o menu do topo só aparece em ecrãs grandes) */}
      <nav className="md:hidden sticky top-[73px] z-30 bg-white/95 backdrop-blur-md border-b border-line grid grid-cols-4 gap-1.5 px-3 py-2.5 text-[10px] uppercase tracking-[0.04em] min-[400px]:tracking-wider font-bold">
        {([
          { id: 'home', label: 'Início' },
          { id: 'menu', label: 'Cardápio' },
          { id: 'booking', label: 'Reservas' },
          { id: 'about', label: 'A Nossa Casa' }
        ] as const).map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`min-w-0 px-1 py-2 rounded-full whitespace-nowrap text-center leading-none border transition-all ${
              activeTab === t.id ? 'btn-primary text-white border-transparent' : 'bg-white text-ink/60 border-line'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* Main Content Areas */}
      <main className="pb-16">
        
        {/* TAB: HOME */}
        {activeTab === 'home' && (
          <div id="tab-home">
            {/* Hero */}
            <section className="relative overflow-hidden">
              <div className="absolute inset-0 z-0 bg-pattern-soft opacity-70" />
              <div className="absolute inset-0 z-0 bg-gradient-to-b from-brand-soft/70 via-white/40 to-white" />
              <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[900px] h-[420px] z-0 bg-brand-light/30 rounded-full blur-[120px]" />
              <div className="relative z-10 max-w-6xl mx-auto px-6 py-16 md:py-24 grid md:grid-cols-2 gap-12 items-center">
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8 }}
                  className="space-y-6 text-center md:text-left"
                >
                  <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-white/80 backdrop-blur px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.3em] text-brand-deep shadow-[0_8px_24px_-16px_rgba(43,114,181,0.6)]">
                    <Sparkles className="w-3.5 h-3.5" /> Restaurante Opala
                  </span>
                  <h1 className="text-5xl md:text-7xl leading-[1.1] text-ink" style={{ fontFamily: "'Dancing Script', cursive" }}>
                    Seja bem-vindo <span className="text-gradient-brand">à nossa casa!</span>
                  </h1>
                  <p className="text-base md:text-lg font-light text-ink/65 max-w-lg mx-auto md:mx-0 leading-relaxed">
                    Sente-se, relaxe, escolha com calma e permita-se desfrutar. Faça o seu pedido e desfrute!
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
                    <button
                      id="hero-menu"
                      onClick={() => setActiveTab('menu')}
                      className="btn-primary text-white font-bold py-4 px-8 rounded-full transition-all tracking-widest text-[11px] uppercase flex items-center justify-center gap-2 "
                    >
                      Ver Cardápio
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                    <a
                      id="hero-whatsapp"
                      href={whatsappLink()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost font-bold py-4 px-8 rounded-full tracking-widest text-[11px] uppercase flex items-center justify-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4 text-brand-deep" />
                      Pedir no WhatsApp
                    </a>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.8, delay: 0.15 }}
                  className="hidden md:block"
                >
                  <div className="relative max-w-sm mx-auto">
                    <div aria-hidden="true" className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-brand-light/50 via-white to-brand/30 blur-2xl" />
                    <div aria-hidden="true" className="absolute -inset-3 rounded-[1.75rem] border border-brand/20" />
                    <img
                      src="/img/capa.jpg"
                      alt="Menú Opala"
                      className="relative w-full rounded-3xl border border-white shadow-[0_40px_80px_-30px_rgba(43,114,181,0.55)]"
                    />
                  </div>
                </motion.div>
              </div>
            </section>

            {/* Carrossel de destaques */}
            <FeaturedCarousel
              items={state.menuItems}
              onOpen={setSelectedProduct}
              onSeeCategory={(id) => { setActiveTab('menu'); setSelectedCategory(id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            />

            {/* Categorias */}
            <section className="py-16 px-6 max-w-6xl mx-auto">
              <div className="text-center mb-10">
                <span className="text-brand-deep text-xs uppercase tracking-[0.3em] font-semibold block mb-2">O nosso cardápio</span>
                <h2 className="text-3xl md:text-4xl font-serif tracking-wide">O que vai apetecer hoje?</h2>
                <Ornament className="mt-5" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                {categories.map(cat => {
                  const cover = getCategoryCover(cat.id);
                  const count = state.menuItems.filter(i => i.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => { setActiveTab('menu'); setSelectedCategory(cat.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      className="group relative overflow-hidden h-40 rounded-3xl card-premium hover:border-brand/50 text-left transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-28px_rgba(43,114,181,0.5)]"
                    >
                      {cover ? (
                        <img
                          src={cover}
                          alt=""
                          decoding="async"
                          className="absolute right-0 inset-y-0 h-full w-[62%] object-cover transition-transform duration-700 group-hover:scale-110"
                          style={{ WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 45%)', maskImage: 'linear-gradient(to right, transparent 0%, #000 45%)' }}
                        />
                      ) : (
                        <div className="absolute right-6 top-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-brand/30 flex items-center justify-center text-brand-deep/70">
                          {cat.id === 'bebidas' ? <Wine className="w-10 h-10" strokeWidth={1.2} /> : <UtensilsCrossed className="w-10 h-10" strokeWidth={1.2} />}
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-r from-white via-white/70 to-transparent" />
                      <div className="relative h-full p-6 flex flex-col justify-end">
                        <span className="block text-2xl font-serif text-ink group-hover:text-brand-deep transition-colors leading-tight max-w-[60%] font-medium">{cat.label}</span>
                        <span className="text-[10px] uppercase tracking-widest text-ink/60 flex items-center gap-1 mt-2">
                          {count} opções <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-1" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Mensagem de boas-vindas */}
            <section className="relative py-24 px-6 overflow-hidden bg-gradient-to-b from-brand-mist via-brand-soft/60 to-white border-y border-line">
              <div aria-hidden="true" className="absolute inset-0 bg-pattern-soft opacity-40" />
              <div className="relative max-w-3xl mx-auto text-center space-y-6">
                <h3 className="text-4xl md:text-5xl text-gradient-brand" style={{ fontFamily: "'Dancing Script', cursive" }}>Seja bem-vindo à nossa casa!</h3>
                {welcomeParagraphs.map((p, i) => (
                  <p key={i} className="text-lg md:text-xl text-ink/80 font-serif font-light leading-relaxed">{p}</p>
                ))}
                <p className="text-3xl text-ink pt-2" style={{ fontFamily: "'Dancing Script', cursive" }}>Bom apetite!</p>
              </div>
            </section>

            {/* Contactos */}
            <section className="pt-20 pb-8 px-6 max-w-5xl mx-auto">
              <div className="text-center mb-10">
                <span className="text-brand-deep text-xs uppercase tracking-[0.3em] font-semibold block mb-2">{restaurant.socialName}</span>
                <h2 className="text-3xl md:text-4xl font-serif tracking-wide">Faça o seu pedido e desfrute!</h2>
              </div>
              <div className="flex flex-wrap justify-center gap-6 [&>div]:w-full [&>div]:md:w-[calc(33.333%-1rem)]">
                <div className="group card-premium p-8 rounded-3xl space-y-3 transition-all duration-500 hover:-translate-y-1 hover:border-brand/40">
                  <span className="inline-flex w-12 h-12 rounded-2xl items-center justify-center bg-gradient-to-br from-brand-soft to-white border border-brand/20 text-brand-deep shadow-[0_10px_24px_-14px_rgba(43,114,181,0.6)] group-hover:from-brand group-hover:to-brand-deep group-hover:text-white transition-all duration-500"><Phone className="w-5 h-5" /></span>
                  <h4 className="text-lg font-serif text-ink">Ligue-nos</h4>
                  <p className="text-ink/70 text-sm font-light leading-relaxed">
                    {restaurant.phones.map(ph => (
                      <a key={ph} href={`tel:${ph.replace(/\s/g, '')}`} className="block hover:text-brand-deep transition-colors">{ph}</a>
                    ))}
                  </p>
                </div>
                <div className="group card-premium p-8 rounded-3xl space-y-3 transition-all duration-500 hover:-translate-y-1 hover:border-brand/40">
                  <span className="inline-flex w-12 h-12 rounded-2xl items-center justify-center bg-gradient-to-br from-brand-soft to-white border border-brand/20 text-brand-deep shadow-[0_10px_24px_-14px_rgba(43,114,181,0.6)] group-hover:from-brand group-hover:to-brand-deep group-hover:text-white transition-all duration-500"><MessageCircle className="w-5 h-5" /></span>
                  <h4 className="text-lg font-serif text-ink">WhatsApp</h4>
                  <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="text-brand-deep text-sm hover:underline block">
                    Enviar mensagem
                  </a>
                </div>
                {restaurant.address && (
                  <div className="group card-premium p-8 rounded-3xl space-y-3 transition-all duration-500 hover:-translate-y-1 hover:border-brand/40">
                    <span className="inline-flex w-12 h-12 rounded-2xl items-center justify-center bg-gradient-to-br from-brand-soft to-white border border-brand/20 text-brand-deep shadow-[0_10px_24px_-14px_rgba(43,114,181,0.6)] group-hover:from-brand group-hover:to-brand-deep group-hover:text-white transition-all duration-500"><MapPin className="w-5 h-5" /></span>
                    <h4 className="text-lg font-serif text-ink">Localização</h4>
                    <p className="text-ink/70 text-sm font-light">{restaurant.address}</p>
                  </div>
                )}
                {restaurant.hours && (
                  <div className="group card-premium p-8 rounded-3xl space-y-3 transition-all duration-500 hover:-translate-y-1 hover:border-brand/40">
                    <span className="inline-flex w-12 h-12 rounded-2xl items-center justify-center bg-gradient-to-br from-brand-soft to-white border border-brand/20 text-brand-deep shadow-[0_10px_24px_-14px_rgba(43,114,181,0.6)] group-hover:from-brand group-hover:to-brand-deep group-hover:text-white transition-all duration-500"><Clock className="w-5 h-5" /></span>
                    <h4 className="text-lg font-serif text-ink">Horário</h4>
                    <p className="text-ink/70 text-sm font-light">{restaurant.hours}</p>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {/* TAB: CARDÁPIO DIGITAL */}
        {activeTab === 'menu' && (
          <div id="tab-menu" className="px-6 md:px-12 max-w-7xl mx-auto pt-12 relative z-10">
            
            <div className="text-center max-w-2xl mx-auto mb-16">
              <span className="text-brand-deep text-xs uppercase tracking-[0.3em] font-semibold block mb-3">Restaurante Opala</span>
              <h2 className="text-6xl md:text-7xl text-ink mb-4 leading-none" style={{ fontFamily: "'Dancing Script', cursive" }}>Cardápio</h2>
              <Ornament className="mb-5" />
              <p className="text-ink/60 font-light text-sm leading-relaxed">
                Toque nos pratos para ver os detalhes e fazer o seu pedido.
              </p>
            </div>

            {/* Categories scrollbar */}
            <div className="flex gap-2 overflow-x-auto pb-4 mb-10 scrollbar-thin scrollbar-thumb-zinc-800 border-b border-line">
              {[
                { id: 'todos', label: 'Todos' },
                { id: 'pequeno-almoco', label: 'Pequeno-Almoço' },
                { id: 'entradas', label: 'Entradas' },
                { id: 'petiscos', label: 'Petiscos' },
                { id: 'carnes', label: 'Pratos de Carne' },
                { id: 'peixes', label: 'Pratos de Peixe' },
                { id: 'massas', label: 'Massas' },
                { id: 'fastfood', label: 'Fast-Food' },
                { id: 'sobremesas', label: 'Sobremesas' },
                { id: 'bebidas', label: 'Bebidas' }
              ].map(cat => (
                <button 
                  id={`cat-filter-${cat.id}`}
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-6 py-2.5 rounded-full text-[10px] font-bold tracking-widest uppercase whitespace-nowrap border transition-all ${
                    selectedCategory === cat.id 
                      ? 'btn-primary text-white border-transparent' 
                      : 'bg-white hover:bg-brand-soft hover:border-brand/30 text-ink/65 border-line'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Tags / Badges selector */}
            {state.menuItems.some(i => i.tags.length > 0) && (
            <div className="flex flex-wrap gap-2 mb-12">
              {[
                { id: 'todos', label: 'Todos os Estilos' },
                { id: 'Novo', label: 'Novidades ✨' },
                { id: 'Mais vendido', label: 'Mais Vendidos 🔥' },
                { id: 'Vegano', label: 'Opções Veganas 🥗' },
                { id: 'Sem Glúten', label: 'Sem Glúten 🌾' },
                { id: 'Picante', label: 'Toque Picante 🌶️' }
              ].map(tag => (
                <button 
                  id={`tag-filter-${tag.id}`}
                  key={tag.id}
                  onClick={() => setSelectedTag(tag.id)}
                  className={`px-4 py-1.5 rounded-full text-[10px] uppercase font-semibold tracking-wider transition-all ${
                    selectedTag === tag.id
                      ? 'bg-brand/10 text-brand-deep border border-brand/30'
                      : 'bg-transparent text-ink/50 border border-line hover:text-ink/70 hover:border-line'
                  }`}
                >
                  {tag.label}
                </button>
              ))}
            </div>
            )}

            {/* Menu Grid */}
            {isLoading ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {Array.from({ length: 6 }).map((_, i) => <MenuSkeleton key={i} />)}
              </div>
            ) : selectedCategory === 'todos' ? (
              <div className="space-y-20">
                {categories.map(cat => {
                  const items = filteredItems.filter(i => i.category === cat.id);
                  if (items.length === 0) return null;
                  return (
                    <section key={cat.id} id={`secao-${cat.id}`}>
                      <div className="text-center mb-10">
                        <h3 className="text-4xl md:text-5xl text-gradient-brand pb-1" style={{ fontFamily: "'Dancing Script', cursive" }}>{cat.label}</h3>
                        <Ornament className="mt-3" />
                      </div>
                      {cat.id === 'bebidas' ? (
                        <DrinksMenu items={items} onOpen={setSelectedProduct} />
                      ) : (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                          {items.map(item => <MenuCard key={item.id} item={item} onOpen={setSelectedProduct} />)}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            ) : selectedCategory === 'bebidas' ? (
              <DrinksMenu items={filteredItems} onOpen={setSelectedProduct} />
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredItems.map(item => <MenuCard key={item.id} item={item} onOpen={setSelectedProduct} />)}
              </div>
            )}
          </div>
        )}

        {/* TAB: RESERVAS */}
        {activeTab === 'booking' && (
          <div id="tab-booking" className="px-6 md:px-12 max-w-4xl mx-auto pt-12 relative z-10">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <span className="text-brand-deep text-xs uppercase tracking-[0.3em] font-semibold block mb-3">Reservas Privadas</span>
              <h2 className="text-4xl md:text-5xl font-serif tracking-wide mb-4">Garanta Sua Mesa Exclusiva</h2>
              <p className="text-ink/60 font-light text-sm leading-relaxed">
                Planeje uma noite extraordinária de sabores no Restaurante Opala. A confirmação é instantânea e 100% automatizada.
              </p>
            </div>

            {/* Conta: dados já preenchidos, ou convite para criar conta */}
            {account ? (
              <div className="mb-6 flex items-center gap-2 text-xs text-brand-deep/90 bg-brand/5 border border-brand/20 rounded-2xl px-4 py-3">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  A reservar com a conta de <strong className="font-semibold">{account.name}</strong> — dados preenchidos automaticamente.
                </span>
              </div>
            ) : (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-xs text-ink/65 bg-brand-mist border border-line rounded-2xl px-4 py-3">
                <span>Crie conta e não volte a escrever os seus dados.</span>
                <button
                  onClick={() => onOpenAccount('register')}
                  className="text-brand-deep hover:underline font-semibold uppercase tracking-wider text-[10px]"
                >
                  Criar conta
                </button>
              </div>
            )}

            {bookingSuccess ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="card-premium border-brand/30 p-12 rounded-[2rem] text-center space-y-6"
              >
                <div className="w-16 h-16 bg-brand/10 text-brand-deep rounded-full flex items-center justify-center mx-auto border border-brand/30">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-serif text-ink">Sua Reserva foi Confirmada!</h3>
                <p className="text-ink/65 max-w-md mx-auto leading-relaxed text-sm font-light">
                  Enviamos os detalhes e o código de confirmação para o seu e-mail e telefone cadastrados. Estaremos esperando você com uma atmosfera única.
                </p>
                <p className="text-xs text-brand-deep uppercase tracking-widest font-extrabold">Até breve no Restaurante Opala</p>
              </motion.div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="card-premium rounded-[2rem] p-8 md:p-12 space-y-8">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs uppercase tracking-[0.2em] text-ink/60 font-semibold">Nome Completo</label>
                    <input 
                      id="booking-name"
                      type="text" 
                      required
                      placeholder="Ex: Alexandre Silva"
                      value={bookingForm.name}
                      onChange={(e) => setBookingForm({ ...bookingForm, name: e.target.value })}
                      className="w-full bg-white border border-line rounded-xl py-3.5 px-4 text-sm text-ink focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs uppercase tracking-[0.2em] text-ink/60 font-semibold">Telefone / WhatsApp</label>
                    <input 
                      id="booking-phone"
                      type="tel" 
                      required
                      placeholder="Ex: +244 923 456 789"
                      value={bookingForm.phone}
                      onChange={(e) => setBookingForm({ ...bookingForm, phone: e.target.value })}
                      className="w-full bg-white border border-line rounded-xl py-3.5 px-4 text-sm text-ink focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 transition-all"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs uppercase tracking-[0.2em] text-ink/60 font-semibold">Data do Jantar</label>
                    <input 
                      id="booking-date"
                      type="date" 
                      required
                      value={bookingForm.date}
                      onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                      className="w-full bg-white border border-line rounded-xl py-3.5 px-4 text-sm text-ink focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs uppercase tracking-[0.2em] text-ink/60 font-semibold">Horário</label>
                    <input 
                      id="booking-time"
                      type="time" 
                      required
                      value={bookingForm.time}
                      onChange={(e) => setBookingForm({ ...bookingForm, time: e.target.value })}
                      className="w-full bg-white border border-line rounded-xl py-3.5 px-4 text-sm text-ink focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs uppercase tracking-[0.2em] text-ink/60 font-semibold">Pessoas</label>
                    <div className="flex items-center gap-3 bg-white border border-line rounded-xl py-2.5 px-3">
                      <button 
                        type="button"
                        onClick={() => setBookingForm({ ...bookingForm, people: Math.max(1, bookingForm.people - 1) })}
                        className="p-1 text-ink/50 hover:text-ink"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="flex-1 text-center font-semibold text-ink">{bookingForm.people}</span>
                      <button 
                        type="button"
                        onClick={() => setBookingForm({ ...bookingForm, people: Math.min(20, bookingForm.people + 1) })}
                        className="p-1 text-ink/50 hover:text-ink"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-[0.2em] text-ink/60 font-semibold">E-mail para Confirmação</label>
                  <input 
                    id="booking-email"
                    type="email" 
                    placeholder="seuemail@exemplo.com"
                    value={bookingForm.email}
                    onChange={(e) => setBookingForm({ ...bookingForm, email: e.target.value })}
                    className="w-full bg-white border border-line rounded-xl py-3.5 px-4 text-sm text-ink focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-[0.2em] text-ink/60 font-semibold">Observações Especiais (Ex: Restrições alimentares, alergias, datas comemorativas)</label>
                  <textarea 
                    id="booking-notes"
                    rows={3}
                    placeholder="Insira detalhes que tornarão sua visita ainda melhor..."
                    value={bookingForm.notes}
                    onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                    className="w-full bg-white border border-line rounded-xl py-3.5 px-4 text-sm text-ink focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 transition-all resize-none"
                  />
                </div>

                <button 
                  id="booking-submit"
                  type="submit"
                  className="w-full btn-primary text-white font-extrabold py-4 rounded-full transition-all tracking-widest text-[11px] uppercase "
                >
                  Solicitar Confirmação Automática
                </button>
              </form>
            )}
          </div>
        )}

        {/* TAB: GALLERY */}
        {activeTab === 'gallery' && (
          <div id="tab-gallery" className="px-6 md:px-12 max-w-7xl mx-auto pt-12 relative z-10">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <span className="text-brand-deep text-xs uppercase tracking-[0.3em] font-semibold block mb-3">Galeria Opala</span>
              <h2 className="text-4xl md:text-5xl font-serif tracking-wide mb-4">Nossa Atmosfera Luxuosa</h2>
              <p className="text-ink/60 font-light text-sm leading-relaxed">
                Uma fusão sutil de arquitetura moderna, iluminação cênica de baixa intensidade e arte contemporânea em cada detalhe.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { img: "https://images.unsplash.com/photo-1544025162-d76694265947?w=600", tag: "Culinária" },
                { img: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600", tag: "Salão Principal" },
                { img: "https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=600", tag: "Bar & Drinks" },
                { img: "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=600", tag: "Ambiente Externo" },
                { img: "https://images.unsplash.com/photo-1532636875304-0c8fe119ff91?w=600", tag: "Ingredientes Raros" },
                { img: "https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?w=600", tag: "Cozinha do Chef" }
              ].map((item, index) => (
                <div key={index} className="h-80 rounded-2xl overflow-hidden border border-line relative group cursor-pointer">
                  <img 
                    src={item.img} 
                    alt={item.tag} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-60 group-hover:opacity-85 transition-opacity" />
                  <div className="absolute bottom-4 left-4">
                    <span className="bg-brand/15 border border-brand/30 text-brand-deep text-[10px] px-3.5 py-1.5 rounded-full tracking-widest uppercase font-bold">
                      {item.tag}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: ABOUT */}
        {activeTab === 'about' && (
          <div id="tab-about" className="relative z-10">
            <div className="absolute inset-0 -z-10 bg-pattern-soft opacity-60" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-soft/60 via-white/60 to-white" />
            <div className="px-6 md:px-12 max-w-3xl mx-auto pt-16 pb-8 text-center space-y-6">
              <img src="/img/logo.png" alt="Opala, Lda" className="h-20 mx-auto" />
              <h2 className="text-4xl md:text-5xl text-gradient-brand pb-1" style={{ fontFamily: "'Dancing Script', cursive" }}>Seja bem-vindo à nossa casa!</h2>
              {welcomeParagraphs.map((p, i) => (
                <p key={i} className="text-lg text-ink/80 font-serif font-light leading-relaxed">{p}</p>
              ))}
              <p className="text-3xl text-ink" style={{ fontFamily: "'Dancing Script', cursive" }}>Bom apetite!</p>
            </div>
            <div className="px-6 md:px-12 max-w-3xl mx-auto py-16 text-center space-y-6 border-t border-line">
              {farewellParagraphs.map((p, i) => (
                <p key={i} className="text-lg text-ink/80 font-serif font-light leading-relaxed">{p}</p>
              ))}
              <p className="text-3xl text-gradient-brand pb-1" style={{ fontFamily: "'Dancing Script', cursive" }}>Até breve!</p>
            </div>
          </div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="relative z-10 bg-gradient-to-b from-white via-brand-mist to-brand-soft/70 border-t border-line text-ink/60 overflow-hidden">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/60 to-transparent" />
        <div aria-hidden="true" className="absolute -bottom-40 left-1/2 -translate-x-1/2 w-[900px] h-[360px] bg-brand-light/30 rounded-full blur-[120px]" />

        {/* Faixa de destaque */}
        <div className="relative px-6 md:px-12 pt-16">
          <div className="max-w-6xl mx-auto rounded-[2rem] p-8 md:p-12 bg-gradient-to-br from-brand via-brand-hover to-brand-deep text-white shadow-[0_40px_80px_-40px_rgba(43,114,181,0.8)] overflow-hidden relative">
            <div aria-hidden="true" className="absolute inset-0 bg-pattern-soft opacity-[0.08] mix-blend-luminosity" />
            <div aria-hidden="true" className="absolute -top-24 -right-24 w-72 h-72 rounded-full border border-white/20" />
            <div aria-hidden="true" className="absolute -top-10 -right-10 w-44 h-44 rounded-full border border-white/25" />
            <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div className="space-y-2 text-center md:text-left">
                <span className="text-[10px] uppercase tracking-[0.35em] font-semibold text-white/80">{restaurant.socialName}</span>
                <p className="text-4xl md:text-5xl leading-tight" style={{ fontFamily: "'Dancing Script', cursive" }}>Uma mesa à sua espera.</p>
                <p className="text-sm font-light text-white/85 max-w-md">Reserve com antecedência ou faça já o seu pedido. Estamos prontos para o receber.</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 justify-center shrink-0">
                <button
                  onClick={() => { setActiveTab('booking'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="bg-white text-brand-deep hover:text-ink font-bold py-4 px-7 rounded-full tracking-widest text-[11px] uppercase flex items-center justify-center gap-2 shadow-[0_14px_30px_-14px_rgba(15,30,48,0.55)] transition-all hover:-translate-y-0.5"
                >
                  <Calendar className="w-4 h-4" /> Reservar mesa
                </button>
                <a
                  href={whatsappLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border border-white/50 hover:border-white hover:bg-white/10 text-white font-bold py-4 px-7 rounded-full tracking-widest text-[11px] uppercase flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="relative max-w-6xl mx-auto px-6 md:px-12 pt-14 pb-10 grid md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-5">
            <img src="/img/logo.png" alt="Opala, Lda" className="h-20 drop-shadow-[0_14px_22px_rgba(43,114,181,0.35)]" />
            <p className="text-sm text-ink/60 leading-relaxed font-light max-w-xs">
              Faça o seu pedido e desfrute!
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              {restaurant.instagramUrl && <a href={restaurant.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="w-10 h-10 rounded-full bg-white border border-line text-ink/60 hover:text-white hover:bg-brand hover:border-brand flex items-center justify-center transition-all shadow-[0_8px_20px_-14px_rgba(43,114,181,0.6)]"><Instagram className="w-4 h-4" /></a>}
              {restaurant.facebookUrl && <a href={restaurant.facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="w-10 h-10 rounded-full bg-white border border-line text-ink/60 hover:text-white hover:bg-brand hover:border-brand flex items-center justify-center transition-all shadow-[0_8px_20px_-14px_rgba(43,114,181,0.6)]"><Facebook className="w-4 h-4" /></a>}
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="w-10 h-10 rounded-full bg-white border border-line text-ink/60 hover:text-white hover:bg-brand hover:border-brand flex items-center justify-center transition-all shadow-[0_8px_20px_-14px_rgba(43,114,181,0.6)]"><MessageCircle className="w-4 h-4" /></a>
              <span className="text-[10px] uppercase tracking-[0.25em] text-ink/50 font-semibold pl-2">{restaurant.socialName}</span>
            </div>
          </div>

          <div className="md:col-span-3 space-y-4">
            <h5 className="text-ink text-[11px] font-semibold uppercase tracking-[0.25em] flex items-center gap-2"><span className="w-5 h-px bg-brand" />Acesso Rápido</h5>
            <ul className="space-y-2.5 text-sm font-light">
              {([
                { id: 'home', label: 'Início' },
                { id: 'menu', label: 'Cardápio Digital' },
                { id: 'booking', label: 'Reservas' },
                { id: 'about', label: 'A Nossa Casa' }
              ] as const).map(l => (
                <li key={l.id}>
                  <button onClick={() => { setActiveTab(l.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="group inline-flex items-center gap-2 hover:text-brand-deep transition-colors">
                    <ChevronRight className="w-3 h-3 text-brand -ml-1 transition-transform group-hover:translate-x-0.5" />{l.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-4">
            <h5 className="text-ink text-[11px] font-semibold uppercase tracking-[0.25em] flex items-center gap-2"><span className="w-5 h-px bg-brand" />Contacto</h5>
            {restaurant.phones.map(ph => (
              <a key={ph} href={`tel:${ph.replace(/\s/g, '')}`} className="flex items-center gap-2.5 text-sm font-light text-ink/70 hover:text-brand-deep transition-colors"><Phone className="w-4 h-4 text-brand" />{ph}</a>
            ))}
            {restaurant.address && <p className="flex items-start gap-2.5 text-sm font-light text-ink/70"><MapPin className="w-4 h-4 text-brand mt-0.5 shrink-0" />{restaurant.address}</p>}
            {restaurant.hours && <p className="flex items-start gap-2.5 text-sm font-light text-ink/70"><Clock className="w-4 h-4 text-brand mt-0.5 shrink-0" />{restaurant.hours}</p>}
          </div>
        </div>

        <div className="relative max-w-6xl mx-auto px-6 md:px-12">
          <div className="border-t border-brand/15 py-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-light text-ink/50">
            <span>&copy; {new Date().getFullYear()} {restaurant.legalName}. Todos os direitos reservados.</span>
            <span className="flex items-center gap-2 tracking-[0.2em] uppercase text-[10px]"><Sparkles className="w-3 h-3 text-brand" /> Restaurante Opala</span>
          </div>
        </div>
      </footer>

      {/* Botão flutuante de WhatsApp */}
      <a
        id="floating-whatsapp"
        href={whatsappLink()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Falar no WhatsApp"
        className="fixed bottom-5 right-5 z-30 bg-[#25D366] hover:bg-[#1ebe5b] text-ink w-14 h-14 rounded-full flex items-center justify-center shadow-xl shadow-ink/20 transition-all hover:scale-105"
      >
        <MessageCircle className="w-7 h-7" />
      </a>

      {/* MODAL: PRODUCT DETAIL PAGE */}
      <AnimatePresence>
        {selectedProduct && (
          <div id="product-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-ink/35 backdrop-blur-sm" onClick={() => setSelectedProduct(null)} />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white border border-line rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-y-auto z-10 grid md:grid-cols-2 shadow-[0_40px_100px_-30px_rgba(15,30,48,0.45)]"
            >
              {/* Left Column: Media */}
              <div className="relative h-64 md:h-full min-h-[300px]">
                <DishPhoto item={selectedProduct} className="w-full h-full" showLabel iconSize="w-16 h-16" />
                <button 
                  id="close-product-modal"
                  onClick={() => setSelectedProduct(null)}
                  className="absolute top-4 left-4 bg-white/85 hover:bg-white p-2 rounded-full border border-line text-ink md:hidden"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Right Column: Details & Customizations */}
              <div className="p-8 space-y-6 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex justify-between items-start gap-4">
                    <h2 className="text-2xl font-medium tracking-tight text-ink">{selectedProduct.name}</h2>
                    <span className="text-xl text-brand-deep font-semibold whitespace-nowrap">Kz {formatKz(selectedProduct.price)}</span>
                  </div>

                  <p className="text-ink/60 text-sm leading-relaxed font-light">{selectedProduct.description}</p>

                  {/* Ingredients */}
                  {selectedProduct.ingredients.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-xs uppercase tracking-widest text-ink/50 font-bold block">Ingredientes principais</span>
                    <p className="text-xs text-ink/70 font-light">{selectedProduct.ingredients.join(" • ")}</p>
                  </div>
                  )}

                  {/* Nutrition */}
                  {selectedProduct.nutritionalValue && (
                  <div className="space-y-2">
                    <span className="text-xs uppercase tracking-widest text-ink/50 font-bold block">Tabela Nutricional (Aprox)</span>
                    <div className="grid grid-cols-4 gap-2 bg-brand-mist border border-line rounded-lg p-2.5 text-center text-[10px]">
                      <div>
                        <span className="text-ink/50 block">Calorias</span>
                        <span className="font-semibold text-ink">{selectedProduct.nutritionalValue.calories} kcal</span>
                      </div>
                      <div>
                        <span className="text-ink/50 block">Proteínas</span>
                        <span className="font-semibold text-ink">{selectedProduct.nutritionalValue.protein}g</span>
                      </div>
                      <div>
                        <span className="text-ink/50 block">Carboidratos</span>
                        <span className="font-semibold text-ink">{selectedProduct.nutritionalValue.carbs}g</span>
                      </div>
                      <div>
                        <span className="text-ink/50 block">Gorduras</span>
                        <span className="font-semibold text-ink">{selectedProduct.nutritionalValue.fat}g</span>
                      </div>
                    </div>
                  </div>
                  )}

                  {/* Extras Selection */}
                  {selectedProduct.extras.length > 0 && (
                    <div className="space-y-3 pt-2">
                      <span className="text-xs uppercase tracking-widest text-ink/60 font-bold block">Adicionar Extras</span>
                      <div className="space-y-2">
                        {selectedProduct.extras.map(ex => {
                          const isSelected = selectedExtras.some(e => e.name === ex.name);
                          return (
                            <button 
                              key={ex.name}
                              type="button"
                              onClick={() => {
                               if (isSelected) {
                                  setSelectedExtras(selectedExtras.filter(e => e.name !== ex.name));
                                } else {
                                  setSelectedExtras([...selectedExtras, ex]);
                                }
                              }}
                              className={`w-full flex justify-between items-center text-xs p-3 rounded-lg border transition-all ${
                                isSelected 
                                  ? 'bg-brand/15 border-brand/40 text-ink' 
                                  : 'bg-white border-line text-ink/60 hover:border-ink/15'
                              }`}
                            >
                              <span>{ex.name}</span>
                              <span className="text-brand-deep">+ Kz {formatKz(ex.price)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Sauce selection */}
                  {selectedProduct.sauces.length > 0 && (
                    <div className="space-y-2.5">
                      <span className="text-xs uppercase tracking-widest text-ink/60 font-bold block">Escolher Molho / Acompanhamento</span>
                      <div className="grid grid-cols-2 gap-2">
                        {selectedProduct.sauces.map(sauce => (
                          <button 
                            key={sauce}
                            type="button"
                            onClick={() => setSelectedSauce(sauce)}
                            className={`text-[11px] p-2.5 rounded-lg border text-center transition-all ${
                              selectedSauce === sauce
                                ? 'bg-brand/15 border-brand/40 text-brand-deep font-medium'
                                : 'bg-white border-line text-ink/60 hover:border-ink/15'
                            }`}
                          >
                            {sauce}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Notes */}
                  <div className="space-y-1.5">
                    <span className="text-xs uppercase tracking-widest text-ink/60 font-bold block">Observações do Prato</span>
                    <input 
                      type="text" 
                      placeholder="Ex: sem cebola, ponto de carne mais passado..."
                      value={productNotes}
                      onChange={(e) => setProductNotes(e.target.value)}
                      className="w-full bg-white border border-line rounded-lg py-2.5 px-3 text-xs text-ink focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
                    />
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="space-y-4 pt-4 border-t border-line">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-ink/60 uppercase tracking-widest font-bold">Quantidade</span>
                    <div className="flex items-center gap-4 bg-white border border-line rounded-lg p-1.5">
                      <button 
                        onClick={() => setProductQty(Math.max(1, productQty - 1))}
                        className="p-1 text-ink/60 hover:text-ink"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="font-semibold text-ink w-6 text-center">{productQty}</span>
                      <button 
                        onClick={() => setProductQty(productQty + 1)}
                        className="p-1 text-ink/60 hover:text-ink"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <button 
                      onClick={() => setSelectedProduct(null)}
                      className="flex-1 bg-transparent hover:bg-brand-mist text-ink/65 hover:text-ink border border-line py-3.5 rounded-lg text-xs tracking-widest uppercase transition-colors"
                    >
                      Voltar
                    </button>
                    <button 
                      id="add-to-cart-action"
                      onClick={handleAddToCart}
                      className="flex-1 btn-primary text-white font-bold py-3.5 rounded-lg text-xs tracking-widest uppercase transition-colors"
                    >
                      Adicionar ao Pedido
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DRAWER: SHOPPING CART */}
      <AnimatePresence>
        {isCartOpen && (
          <div id="cart-drawer" className="fixed inset-0 z-50 flex justify-end">
            <div className="absolute inset-0 bg-ink/35 backdrop-blur-sm" onClick={() => setIsCartOpen(false)} />
            
            <motion.div 
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="relative bg-white border-l border-line w-full max-w-md h-full flex flex-col justify-between shadow-[0_40px_100px_-30px_rgba(15,30,48,0.45)] z-10"
            >
              {/* Header */}
              <div className="p-6 border-b border-line flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-brand-deep" />
                  <h3 className="text-lg font-medium">Seu Pedido</h3>
                  <span className="text-xs bg-brand/10 text-brand-deep px-2 py-0.5 rounded-full font-bold">
                    {cart.length}
                  </span>
                </div>
                <button 
                  onClick={() => setIsCartOpen(false)}
                  className="text-ink/60 hover:text-ink"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Items Area */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                    <ShoppingBag className="w-12 h-12 text-brand/30" />
                    <h4 className="text-base font-medium text-ink/60">Seu carrinho está vazio</h4>
                    <p className="text-xs text-ink/50 max-w-xs leading-relaxed">
                      Visite nosso menu e monte seu pedido completo com o melhor da alta gastronomia.
                    </p>
                    <button 
                      onClick={() => { setIsCartOpen(false); setActiveTab('menu'); }}
                      className="bg-brand/10 border border-brand/20 text-brand-deep text-xs px-4 py-2 rounded-lg hover:bg-brand/20"
                    >
                      Ver Cardápio
                    </button>
                  </div>
                ) : (
                  cart.map((item, index) => {
                    const extrasSum = item.selectedExtras.reduce((s, ex) => s + ex.price, 0);
                    const itemTotal = (item.menuItem.price + extrasSum) * item.quantity;
                    return (
                      <div key={index} className="flex gap-4 border-b border-line pb-4">
                        <DishPhoto item={item.menuItem} className="w-16 h-16 rounded-lg shrink-0" iconSize="w-6 h-6" />
                        <div className="flex-1 space-y-1">
                          <div className="flex justify-between items-start">
                            <h4 className="text-sm font-medium">{item.menuItem.name}</h4>
                            <span className="text-sm text-brand-deep font-semibold">Kz {formatKz(itemTotal)}</span>
                          </div>
                          
                          <div className="text-[10px] text-ink/60 font-light space-y-0.5">
                            <p>Qtd: {item.quantity} x Kz {formatKz(item.menuItem.price)}</p>
                            {item.selectedSauce && <p>Molho: {item.selectedSauce}</p>}
                            {item.selectedExtras.length > 0 && (
                              <p>Extras: {item.selectedExtras.map(e => `${e.name} (+Kz ${e.price})`).join(", ")}</p>
                            )}
                            {item.notes && <p className="italic">Obs: "{item.notes}"</p>}
                          </div>

                          <button 
                            onClick={() => handleRemoveFromCart(index)}
                            className="text-[10px] text-red-500 hover:underline pt-1"
                          >
                            Excluir item
                          </button>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              {/* Summary and Pay Area */}
              {cart.length > 0 && (
                <div className="p-6 bg-brand-mist border-t border-line space-y-6">
                  
                  {/* Dynamic Fields */}
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bold block">Seu Nome para Identificar</label>
                      <input 
                        type="text" 
                        required
                        placeholder="Ex: Alexandre Silva"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full bg-white border border-line rounded-lg py-2 px-3 text-xs text-ink focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bold block">Cupom de Desconto</label>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          placeholder="Ex: OPALA10"
                          value={appliedCoupon}
                          onChange={(e) => setAppliedCoupon(e.target.value)}
                          className="flex-1 bg-white border border-line rounded-lg py-2 px-3 text-xs text-ink focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
                        />
                        <button 
                          onClick={handleApplyCoupon}
                          className="bg-brand-soft text-ink text-xs px-4 rounded-lg hover:bg-brand-soft transition-colors border border-line"
                        >
                          Aplicar
                        </button>
                      </div>
                      {couponMessage && (
                        <p className={`text-[10px] ${couponDiscount > 0 ? 'text-emerald-600' : 'text-red-500'}`}>{couponMessage}</p>
                      )}
                    </div>

                    {/* Payment Method */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] uppercase tracking-widest text-ink/60 font-bold block">Forma de Pagamento</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { id: 'cartao', label: 'Cartão de Crédito/Débito' },
                          { id: 'transferência', label: 'Pix / Transferência' },
                          { id: 'dinheiro', label: 'Dinheiro (Físico)' },
                          { id: 'online', label: 'Pagamento Digital' }
                        ].map(pm => (
                          <button 
                            key={pm.id}
                            type="button"
                            onClick={() => setPaymentMethod(pm.id as any)}
                            className={`text-[10px] p-2 rounded-lg border text-center transition-all ${
                              paymentMethod === pm.id
                                ? 'bg-brand/15 border-brand/40 text-brand-deep font-semibold'
                                : 'bg-white border-line text-ink/60 hover:border-ink/15'
                            }`}
                          >
                            {pm.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Pricing Breakdown */}
                  <div className="space-y-2 border-t border-line pt-4 text-xs">
                    <div className="flex justify-between text-ink/60">
                      <span>Subtotal</span>
                      <span>Kz {formatKz(cartSubtotal)}</span>
                    </div>
                    <div className="flex justify-between text-ink/60">
                      <span>Taxa de serviço (10%)</span>
                      <span>Kz {formatKz(cartTax)}</span>
                    </div>
                    {cartDiscount > 0 && (
                      <div className="flex justify-between text-emerald-600">
                        <span>Desconto</span>
                        <span>- Kz {formatKz(cartDiscount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-ink font-semibold text-sm pt-2 border-t border-line">
                      <span>Total do Pedido</span>
                      <span className="text-brand-deep">Kz {formatKz(cartTotal)}</span>
                    </div>
                  </div>

                  <button 
                    id="checkout-action"
                    onClick={handleCheckout}
                    className="w-full btn-primary text-white font-extrabold py-4 rounded-full text-xs tracking-widest uppercase transition-all "
                  >
                    Enviar Pedido para Cozinha
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* TRACKING MODAL */}
      <AnimatePresence>
        {isTrackingOpen && activePlacedOrder && (
          <div id="tracking-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-ink/35 backdrop-blur-sm" onClick={() => setIsTrackingOpen(false)} />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white border border-line rounded-3xl w-full max-w-xl p-8 shadow-[0_40px_100px_-30px_rgba(15,30,48,0.45)] z-10 text-center space-y-6"
            >
              <button 
                onClick={() => setIsTrackingOpen(false)}
                className="absolute top-4 right-4 text-ink/50 hover:text-ink"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1">
                <span className="text-xs uppercase bg-brand/15 text-brand-deep border border-brand/30 px-3.5 py-1.5 rounded-full tracking-wider font-bold">
                  Acompanhamento Real-Time
                </span>
                <h3 className="text-2xl font-serif pt-4 text-ink">Código do Pedido: {activePlacedOrder.id}</h3>
                <p className="text-xs text-ink/50 font-light">Mesa associada: {activePlacedOrder.tableId || "Delivery"}</p>
              </div>

              {/* Status Visual Tracking Line */}
              <div className="py-8 relative">
                {/* Line */}
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-brand-mist -translate-x-1/2" />

                {/* Steps */}
                <div className="space-y-6 relative z-10">
                  {[
                    { id: 'recebido', label: 'Pedido Recebido', desc: 'Sua solicitação foi registrada e está na fila.' },
                    { id: 'preparando', label: 'Em Preparação', desc: 'Nossos chefs de alta gastronomia estão preparando seu prato.' },
                    { id: 'pronto', label: 'Pronto', desc: 'Seu prato atingiu a temperatura perfeita e está montado.' },
                    { id: 'entregue', label: 'Entregue', desc: 'Pedido servido na sua mesa. Aproveite a experiência!' }
                  ].map((step, idx) => {
                    const statusOrder = ['recebido', 'preparando', 'pronto', 'entregue', 'cancelado'];
                    const currentIdx = statusOrder.indexOf(activePlacedOrder.status);
                    const stepIdx = statusOrder.indexOf(step.id);
                    
                    const isDone = currentIdx >= stepIdx && activePlacedOrder.status !== 'cancelado';
                    const isCurrent = activePlacedOrder.status === step.id;

                    return (
                      <div key={step.id} className="flex gap-4 items-start text-left max-w-md mx-auto">
                        <div className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                          isDone 
                            ? 'bg-brand border-brand text-white font-bold' 
                            : 'bg-white border-line text-ink/50'
                        } ${isCurrent ? 'ring-4 ring-brand/20' : ''}`}>
                          {isDone ? <CheckCircle2 className="w-4 h-4 text-white" /> : <span>{idx + 1}</span>}
                        </div>
                        <div>
                          <h4 className={`text-sm font-medium ${isDone ? 'text-ink' : 'text-ink/50'}`}>{step.label}</h4>
                          <p className="text-xs text-ink/50 leading-relaxed font-light">{step.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {activePlacedOrder.status === 'cancelado' && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-lg flex items-center gap-2 text-xs text-left max-w-sm mx-auto">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>Este pedido foi cancelado pelo salão. Por favor, acione um garçom ou fale no WhatsApp do restaurante.</span>
                </div>
              )}

              <div className="space-y-1.5 pt-4 border-t border-line">
                <span className="text-[10px] uppercase tracking-widest text-ink/50 block">Tempo médio estimado</span>
                <span className="text-2xl font-serif text-brand-deep block">15 a 25 Minutos</span>
                <p className="text-[10px] text-ink/50 font-light italic">
                  O painel da cozinha atualiza o status instantaneamente. Mantenha essa tela aberta para acompanhar em tempo real.
                </p>
              </div>

              <button 
                onClick={() => setIsTrackingOpen(false)}
                className="w-full bg-brand-mist hover:bg-brand-soft border border-line py-3 rounded-full text-xs tracking-widest uppercase transition-colors"
              >
                Minimizar Acompanhamento
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
