import { UserPlus } from 'lucide-react';
import AuthCard from './AuthCard';

export default function RegisterPage() {
  return (
    <AuthCard
      icon={<UserPlus className="h-7 w-7" />}
      title="Create an Account"
      subtitle="Join the community and find your next sports partner."
      sign_up
      footer_text="Already have an account?"
      footer_link={{ to: '/login', label: 'Sign in' }}
    />
  );
}
