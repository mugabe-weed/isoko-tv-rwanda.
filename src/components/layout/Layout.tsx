import { useState, type ReactNode } from 'react';
import { Footer } from './Footer';
import { Header } from '../navigation/Header';
import { SearchModal } from '../navigation/SearchModal';

export function Layout({ children }: { children: ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F3EF] text-[#171717]">
      <Header onOpenSearch={() => setSearchOpen(true)} />
      <main className="flex-1">{children}</main>
      <Footer />
      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
