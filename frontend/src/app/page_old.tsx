import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight, ShieldCheck, TrendingUp, Users, Globe, Package } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Navbar */}
      <header className="fixed top-0 w-full z-50 glass border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-amber-400 to-orange-600 rounded-lg flex items-center justify-center text-white font-bold">
              S
            </div>
            <span className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Senel Express</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login">
              <Button variant="ghost" className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white">
                Sign In
              </Button>
            </Link>
            <Link href="/register">
              <Button variant="premium" className="shadow-lg shadow-amber-500/20">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-100 via-background to-background dark:from-slate-900 dark:via-background dark:to-background opacity-70"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 text-sm font-medium mb-8 border border-amber-100 dark:border-amber-800/30 animate-fade-in-up">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
            </span>
            The #1 B2B Marketplace for Global Trade
          </div>
          <h1 className="text-5xl md:text-7xl font-bold text-slate-900 dark:text-white tracking-tight mb-6 leading-tight">
            Sourcing Made <span className="text-gradient-gold">Simple</span> & <br className="hidden md:block" />
            <span className="text-gradient-gold">Profitable</span> for Everyone.
          </h1>
          <p className="text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Connect directly with verified manufacturers, access tiered wholesale pricing, and streamline your supply chain with our premium B2B platform.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/register">
              <Button size="lg" variant="premium" className="h-14 px-8 text-lg rounded-full">
                Start Sourcing Now <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link href="/shop">
              <Button size="lg" variant="outline" className="h-14 px-8 text-lg rounded-full border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">
                Explore Products
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 bg-slate-50 dark:bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4">Why Choose Senel Express?</h2>
            <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
              Built for modern businesses, our platform offers tools that simplify procurement and maximize profitability.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: TrendingUp,
                title: "Tiered Pricing",
                desc: "Unlock exclusive bulk discounts automatically as you increase your order quantity.",
                color: "text-blue-500",
                bg: "bg-blue-50 dark:bg-blue-900/20"
              },
              {
                icon: ShieldCheck,
                title: "Verified Vendors",
                desc: "Trade with confidence. Every supplier is vetted to ensure quality and reliability.",
                color: "text-green-500",
                bg: "bg-green-50 dark:bg-green-900/20"
              },
              {
                icon: Globe,
                title: "Global Logistics",
                desc: "Seamless shipping and tracking integration to get your goods where they need to be.",
                color: "text-purple-500",
                bg: "bg-purple-50 dark:bg-purple-900/20"
              }
            ].map((feature, i) => (
              <div key={i} className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 hover:shadow-md transition-all duration-300 hover:-translate-y-1">
                <div className={`w-14 h-14 ${feature.bg} ${feature.color} rounded-xl flex items-center justify-center mb-6`}>
                  <feature.icon className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">{feature.title}</h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { label: "Active Users", value: "10K+", icon: Users },
              { label: "Products Listed", value: "50K+", icon: Package },
              { label: "Countries Served", value: "120+", icon: Globe },
              { label: "Transactions", value: "$50M+", icon: TrendingUp },
            ].map((stat, i) => (
              <div key={i} className="p-6">
                <div className="text-4xl font-bold text-slate-900 dark:text-white mb-2">{stat.value}</div>
                <div className="text-slate-500 dark:text-slate-400 font-medium flex items-center justify-center gap-2">
                  <stat.icon className="w-4 h-4" /> {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 bg-gradient-to-br from-amber-400 to-orange-600 rounded-lg flex items-center justify-center text-white font-bold">
                S
              </div>
              <span className="text-xl font-bold text-white tracking-tight">Senel Express</span>
            </div>
            <p className="max-w-sm text-slate-400">
              Empowering businesses worldwide with a seamless, secure, and efficient wholesale marketplace experience.
            </p>
          </div>
          <div>
            <h4 className="text-white font-bold mb-6">Platform</h4>
            <ul className="space-y-4">
              <li><Link href="/shop" className="hover:text-amber-400 transition-colors">Browse Products</Link></li>
              <li><Link href="/register" className="hover:text-amber-400 transition-colors">Sell on Senel</Link></li>
              <li><Link href="#" className="hover:text-amber-400 transition-colors">Pricing</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-6">Support</h4>
            <ul className="space-y-4">
              <li><Link href="#" className="hover:text-amber-400 transition-colors">Help Center</Link></li>
              <li><Link href="#" className="hover:text-amber-400 transition-colors">Terms of Service</Link></li>
              <li><Link href="#" className="hover:text-amber-400 transition-colors">Privacy Policy</Link></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-8 border-t border-slate-800 text-center text-slate-500 text-sm">
          © {new Date().getFullYear()} Senel Express. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
