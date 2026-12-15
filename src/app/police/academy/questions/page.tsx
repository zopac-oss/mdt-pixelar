import type { Metadata } from "next";
import { Trash2 } from "lucide-react";
import { commands, requireMe } from "@/lib/me";
import { Empty, PageHeader, Panel } from "@/components/ui";
import { ActionForm } from "@/components/ActionForm";
import { Input, Select } from "@/components/form";
import { addQuestion, deleteQuestion } from "../actions";
import { listQuestions } from "../data";
import type { PaQuestion } from "../model";

export const metadata: Metadata = { title: "Banque à questions" };

export default async function QuestionsPage() {
  const [me, questions] = await Promise.all([requireMe(), listQuestions()]);
  const lead = commands(me, "Police Academy");

  const block = (kind: PaQuestion["kind"], title: string, hint: string) => {
    const list = questions.filter((q) => q.kind === kind);
    return (
      <Panel title={title} action={<span className="ident text-[12.5px] text-text-3">{list.length}</span>}>
        <p className="border-b border-line px-5 py-2.5 text-[12.5px] text-text-3">{hint}</p>
        {list.length ? (
          <ol className="divide-y divide-line">
            {list.map((q, i) => (
              <li key={q.id} className="flex items-start gap-3 px-5 py-3">
                <span className="ident w-6 shrink-0 pt-0.5 text-[12.5px] text-text-3">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px]">{q.text}</span>
                  {q.answer && <span className="block text-[12px] text-text-3">Réponse attendue : {q.answer}</span>}
                </span>
                {lead && (
                  <form action={deleteQuestion}>
                    <input type="hidden" name="id" value={q.id} />
                    <button type="submit" aria-label={`Supprimer : ${q.text}`} className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-danger">
                      <Trash2 aria-hidden className="size-4" />
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <Empty>Aucune question.</Empty>
        )}
      </Panel>
    );
  };

  return (
    <>
      <PageHeader title="Banque à questions" description="Les questions du formulaire de candidature et celles du test final. Chaque session choisit son questionnaire final ici." />
      <div className="grid gap-5 xl:grid-cols-2">
        {block("Formulaire", "Formulaire de candidature", "Posées à chaque nouveau candidat ajouté à une session.")}
        {block("Test final", "Test final", "À cocher dans l'onglet « Questionnaire final » d'une session. 1 point par bonne réponse.")}
      </div>
      {lead ? (
        <Panel title="Ajouter une question" className="mt-5">
          <ActionForm action={addQuestion} submit="Ajouter" reset className="grid gap-4 p-5 md:grid-cols-[200px_minmax(0,1fr)_minmax(0,1fr)]">
            <Select label="Type" name="kind" required options={["Formulaire", "Test final"]} />
            <Input label="Question" name="text" required />
            <Input label="Réponse attendue (test final)" name="answer" />
          </ActionForm>
        </Panel>
      ) : (
        <p className="mt-5 text-[12.5px] text-text-3">Seul le Commanding Officer de la Police Academy modifie la banque.</p>
      )}
    </>
  );
}
