import { LoginForm } from '@/components/editor/login-form';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { Container, PageHeading, ErrorState } from '@/components/ui/primitives';
export default function Login() {
  return (
    <Container reading className="py-16">
      <PageHeading subtitle="A quiet place to write and publish.">Welcome back</PageHeading>
      {isSupabaseConfigured() ? (
        <LoginForm />
      ) : (
        <ErrorState>
          The studio is not configured yet. Set NEXT_PUBLIC_SUPABASE_URL and
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, run the database migrations, and provision an
          administrator before signing in.
        </ErrorState>
      )}
    </Container>
  );
}
