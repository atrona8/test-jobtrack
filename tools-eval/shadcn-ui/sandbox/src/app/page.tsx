import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const candidatures = [
  { entreprise: "Acme Corp", poste: "Développeur Full-Stack", statut: "Entretien" },
  { entreprise: "Globex", poste: "Ingénieur Backend", statut: "En attente" },
  { entreprise: "Initech", poste: "Lead Frontend", statut: "Refusé" },
];

export default function Home() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-16">
      <header className="flex flex-col gap-2">
        <Badge>tools-eval / shadcn-ui</Badge>
        <h1 className="text-2xl font-semibold tracking-tight">
          Démo des 6 composants générés
        </h1>
        <p className="text-sm text-muted-foreground">
          button, card, input, label, badge, table — générés par{" "}
          <code>npx shadcn@latest add</code> dans ce bac à sable isolé.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Nouvelle candidature</CardTitle>
          <CardDescription>Formulaire de test (card + input + label + button)</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="entreprise">Entreprise</Label>
            <Input id="entreprise" placeholder="Nom de l'entreprise" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="poste">Poste</Label>
            <Input id="poste" placeholder="Intitulé du poste" />
          </div>
          <Button className="self-start">Ajouter</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Candidatures (table)</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Entreprise</TableHead>
                <TableHead>Poste</TableHead>
                <TableHead>Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {candidatures.map((c) => (
                <TableRow key={c.entreprise}>
                  <TableCell>{c.entreprise}</TableCell>
                  <TableCell>{c.poste}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{c.statut}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  );
}
