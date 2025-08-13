import { SignedIn, SignedOut, SignInButton, UserButton } from '@clerk/clerk-react'
import { Button } from '@/components/ui/button'
import { MovingEmojis } from '@/components/MovingEmojis'

export const AuthWrapper = ({ children }: { children: React.ReactNode }) => {
  const hasClerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
  
  // If no Clerk key, just render children without authentication
  if (!hasClerkKey) {
    return (
      <div className="relative">
        <MovingEmojis />
        <div className="relative z-10">
          {children}
        </div>
      </div>
    );
  }

  return (
    <>
      <SignedOut>
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-pink-50 relative">
          <MovingEmojis />
          <div className="text-center space-y-6 p-8 bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg max-w-md w-full mx-4 relative z-10">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold text-gray-900">Welcome to MoodWeave</h1>
              <p className="text-gray-600">Connect with your emotions and track your mood journey</p>
            </div>
            <SignInButton>
              <Button size="lg" className="w-full">
                Sign In to Continue
              </Button>
            </SignInButton>
          </div>
        </div>
      </SignedOut>
      <SignedIn>
        <div className="relative">
          <MovingEmojis />
          <div className="relative z-10">
            {children}
          </div>
        </div>
      </SignedIn>
    </>
  )
}

export const AuthButton = () => {
  const hasClerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
  
  if (!hasClerkKey) {
    return (
      <div className="flex items-center gap-4">
        <Button variant="outline" disabled>
          Demo Mode
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4">
      <SignedIn>
        <UserButton afterSignOutUrl="/" />
      </SignedIn>
      <SignedOut>
        <SignInButton>
          <Button variant="outline">Sign In</Button>
        </SignInButton>
      </SignedOut>
    </div>
  )
}