import { ReactNode } from "react";
import Header from "@/components/Header";
import { MovingEmojis } from "@/components/MovingEmojis";

interface LayoutProps {
  children: ReactNode;
  showMovingEmojis?: boolean;
}

const Layout = ({ children, showMovingEmojis = false }: LayoutProps) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 relative">
      {showMovingEmojis && <MovingEmojis />}
      <Header />
      <main className="relative z-10">
        {children}
      </main>
    </div>
  );
};

export default Layout;