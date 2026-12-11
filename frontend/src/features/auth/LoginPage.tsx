import { LogIn } from 'lucide-react';
import AuthCard from './AuthCard';

export default function LoginPage() {
  return (
    <AuthCard
      icon={<LogIn className="h-7 w-7" />}
      title="Welcome Back"
      subtitle="Sign in to continue finding sports partners."
      sign_up={false}
      footer_text="Don't have an account?"
      footer_link={{ to: '/register', label: 'Create an account' }}
    />
  );
}
