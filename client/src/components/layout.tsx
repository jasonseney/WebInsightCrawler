
import { Link } from "wouter";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-white">
        <div className="max-w-6xl mx-auto p-4 flex justify-between items-center">
          <Link href="/">
            <a className="text-xl font-bold text-[#2D3748] hover:text-[#4A5568]">
              WebCrawler AI
            </a>
          </Link>
          <nav className="flex gap-4">
            <Link href="/about">
              <a className="text-[#4A5568] hover:text-[#2D3748]">About</a>
            </Link>
            <a href="mailto:support@example.com" className="text-[#4A5568] hover:text-[#2D3748]">
              Contact Support
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1 bg-[#F7FAFC]">
        {children}
      </main>

      <footer className="border-t bg-white">
        <div className="max-w-6xl mx-auto p-4 text-sm text-[#4A5568]">
          <div className="flex justify-between items-center">
            <div>© 2024 WebCrawler AI. All rights reserved.</div>
            <div className="flex gap-4">
              <Link href="/privacy">
                <a className="hover:text-[#2D3748]">Privacy Policy</a>
              </Link>
              <Link href="/terms">
                <a className="hover:text-[#2D3748]">Terms of Service</a>
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
