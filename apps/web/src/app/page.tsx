import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function HomePage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Template Nest AI</h1>
        </CardTitle>
        <CardDescription>
          Esqueleto do web: um app Next.js que chama a API pelo servidor, com
          tipos gerados do documento OpenAPI.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Link href="/health" className="underline underline-offset-4">
          Ver a saúde da API
        </Link>
      </CardContent>
    </Card>
  );
}
