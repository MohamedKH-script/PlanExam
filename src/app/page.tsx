import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Field } from "@/components/ui/Field";
import { Logo } from "@/components/ui/Logo";

export default function Page() {
  return (
      <main className="mx-auto flex max-w-xl flex-col gap-6 p-8">
        <Logo />
        <Card className="flex flex-col gap-4">
          <Chip>Maths · 4 coef.</Chip>
          <Field label="Email" name="email" placeholder="toi@exemple.com" />
          <Field label="Mot de passe" name="password" type="password" error="Champ obligatoire" />
          <div className="flex flex-wrap gap-3">
            <Button>Primary</Button>
            <Button variant="frosted">Frosted</Button>
            <Button variant="accent">Accent</Button>
            <Button loading>Envoi</Button>
            <ButtonLink href="/login" variant="frosted">Lien</ButtonLink>
          </div>
        </Card>
      </main>
  );
}