import { useNavigate } from 'react-router';
import { EmptyState } from '@/components/feedback';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/app/routes';

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <EmptyState
      title="Página não encontrada"
      description="O endereço acessado não existe."
      icon="🧭"
      action={<Button onClick={() => navigate(ROUTES.home)}>Voltar ao início</Button>}
    />
  );
}
