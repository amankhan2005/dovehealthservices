import { useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, History, Pencil, Plus, Settings2, Trash2, X } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "./AuthContext";
import { PageHeader } from "./AdminLayout";
import { Badge, Button, ConfirmModal, EmptyState, ErrorState, Field, LoadingBlock, Modal, Notice, Panel, Toggle, useAsync, useToast } from "../components/ui";

const TYPE_LABEL = { rating: "1–5 rating", single_choice: "Single choice", multi_choice: "Multiple choice", text: "Text response" };
const DEFAULT_LABELS = ["Very poor", "Poor", "Fair", "Good", "Excellent"];

function QuestionEditor({ open, onClose, surveyType, question, categories, onSaved }) {
  const toast = useToast();
  const editing = !!question;
  const [form, setForm] = useState(() =>
    question
      ? {
          category: question.category,
          prompt: question.prompt,
          helpText: question.helpText || "",
          type: question.type,
          options: question.options.length ? question.options : [{ label: "" }, { label: "" }],
          customLabels: !!question.ratingLabels,
          ratingLabels: question.ratingLabels || DEFAULT_LABELS,
          required: question.required,
          enabled: question.enabled,
        }
      : { category: "", prompt: "", helpText: "", type: "rating", options: [{ label: "" }, { label: "" }], customLabels: false, ratingLabels: DEFAULT_LABELS, required: true, enabled: true }
  );
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const isChoice = form.type.endsWith("choice");
  const lockedType = editing && question.responses > 0;

  const setOption = (i, label) => setForm((f) => ({ ...f, options: f.options.map((o, j) => (j === i ? { ...o, label } : o)) }));
  const moveOption = (i, d) =>
    setForm((f) => {
      const o = [...f.options];
      [o[i], o[i + d]] = [o[i + d], o[i]];
      return { ...f, options: o };
    });

  async function save() {
    setSaving(true);
    setError(null);
    setErrors({});
    const body = {
      surveyType,
      category: form.category,
      prompt: form.prompt,
      helpText: form.helpText,
      type: form.type,
      options: isChoice ? form.options.filter((o) => o.label.trim()) : [],
      ratingLabels: form.type === "rating" && form.customLabels ? form.ratingLabels : null,
      required: form.required,
      enabled: form.enabled,
    };
    try {
      const res = editing ? await api.put(`/admin/questions/${question.id}`, body) : await api.post("/admin/questions", body);
      toast(editing ? (res.question.version > question.version ? "Question updated — new version saved." : "Question updated.") : "Question added.");
      onSaved();
    } catch (err) {
      setErrors(err.errors || {});
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editing ? "Edit question" : "Add question"}
      description={`${surveyType === "employee" ? "Employee" : "Client"} survey`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save} loading={saving}>{editing ? "Save changes" : "Add question"}</Button>
        </>
      }
    >
      <div className="space-y-5">
        {editing && question.responses > 0 && (
          <Notice icon={History}>
            This question has {question.responses} answers. Changing the wording saves a new version; past responses keep the wording they were answered with. The answer type can't be changed.
          </Notice>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Topic" required error={errors.category} hint="Groups questions in reports, e.g. “Communication”.">
            {(p) => (
              <>
                <input {...p} className="input" list="categories" maxLength={80} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                <datalist id="categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
              </>
            )}
          </Field>
          <Field label="Answer type" required error={errors.type} hint={lockedType ? "Locked because this question has answers." : undefined}>
            {(p) => (
              <select {...p} className="input" value={form.type} disabled={lockedType} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {Object.entries(TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            )}
          </Field>
        </div>
        <Field label="Question" required error={errors.prompt}>
          {(p) => <textarea {...p} rows={2} className="input" maxLength={500} value={form.prompt} onChange={(e) => setForm({ ...form, prompt: e.target.value })} />}
        </Field>
        <Field label="Help text" hint="Optional guidance shown under the question." error={errors.helpText}>
          {(p) => <input {...p} className="input" maxLength={500} value={form.helpText} onChange={(e) => setForm({ ...form, helpText: e.target.value })} />}
        </Field>

        {isChoice && (
          <fieldset className="rounded-md border border-line p-4">
            <legend className="px-1 text-[13.5px] font-semibold text-ink">Options</legend>
            <ol className="space-y-2">
              {form.options.map((o, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="w-5 text-right text-[12.5px] tabular-nums text-muted">{i + 1}</span>
                  <input className="input" aria-label={`Option ${i + 1}`} maxLength={200} value={o.label} onChange={(e) => setOption(i, e.target.value)} />
                  <Button variant="ghost" size="sm" className="px-2" disabled={i === 0} onClick={() => moveOption(i, -1)} aria-label="Move up"><ArrowUp className="size-4" /></Button>
                  <Button variant="ghost" size="sm" className="px-2" disabled={i === form.options.length - 1} onClick={() => moveOption(i, 1)} aria-label="Move down"><ArrowDown className="size-4" /></Button>
                  <Button variant="ghost" size="sm" className="px-2" disabled={form.options.length <= 2} onClick={() => setForm((f) => ({ ...f, options: f.options.filter((_, j) => j !== i) }))} aria-label="Remove option"><X className="size-4" /></Button>
                </li>
              ))}
            </ol>
            {errors.options && <p className="field-error">{errors.options}</p>}
            <Button variant="secondary" size="sm" className="mt-3" disabled={form.options.length >= 15} onClick={() => setForm((f) => ({ ...f, options: [...f.options, { label: "" }] }))}>
              <Plus className="size-4" /> Add option
            </Button>
          </fieldset>
        )}

        {form.type === "rating" && (
          <div className="rounded-md border border-line p-4">
            <Toggle checked={form.customLabels} onChange={(v) => setForm({ ...form, customLabels: v })} label="Custom scale labels" description="Otherwise the survey's default 1–5 labels are used." />
            {form.customLabels && (
              <div className="mt-4 grid gap-2 sm:grid-cols-5">
                {form.ratingLabels.map((l, i) => (
                  <label key={i} className="text-[12px] font-semibold text-muted">
                    {i + 1}
                    <input
                      className="input mt-1 min-h-10 text-[13.5px]"
                      maxLength={40}
                      value={l}
                      onChange={(e) => setForm((f) => ({ ...f, ratingLabels: f.ratingLabels.map((x, j) => (j === i ? e.target.value : x)) }))}
                    />
                  </label>
                ))}
              </div>
            )}
            {errors.ratingLabels && <p className="field-error">{errors.ratingLabels}</p>}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Toggle checked={form.required} onChange={(v) => setForm({ ...form, required: v })} label="Required" description="People must answer before submitting." />
          <Toggle checked={form.enabled} onChange={(v) => setForm({ ...form, enabled: v })} label="Enabled" description="Shown on the live survey." />
        </div>
        {error && !Object.keys(errors).length && <ErrorState error={error} compact />}
      </div>
    </Modal>
  );
}

function SurveySettings({ survey, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(survey);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const { title, intro, privacyNotice, sensitiveConcernsNotice, thankYouMessage, allowPublicResponses, active, ratingLabels } = form;
      await api.put(`/admin/surveys/${survey.type}`, { title, intro, privacyNotice, sensitiveConcernsNotice, thankYouMessage, allowPublicResponses, active, ratingLabels });
      toast("Survey settings saved.");
      onSaved();
    } catch (err) {
      setErrors(err.errors || {});
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} size="lg" title="Survey settings" description={`${survey.type === "employee" ? "Employee" : "Client"} survey wording and access`}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} loading={saving}>Save settings</Button></>}
    >
      <div className="space-y-5">
        <div className="grid gap-4 rounded-md border border-line p-4 sm:grid-cols-2">
          <Toggle checked={form.active} onChange={(v) => setForm({ ...form, active: v })} label="Survey open" description="When off, the survey page shows as unavailable." />
          <Toggle checked={form.allowPublicResponses} onChange={(v) => setForm({ ...form, allowPublicResponses: v })} label="Accept responses without an invitation" description="When off, only personal invitation links work." />
        </div>
        <Field label="Title" required error={errors.title} hint={survey.type === "client" ? "The heading clients see. Use friendly wording (e.g. “We'd Love to Hear About Your Experience”), not an internal label like “Client Survey”." : "The heading employees see on the survey page."}>{(p) => <input {...p} className="input" maxLength={160} value={form.title} onChange={set("title")} />}</Field>
        <Field label="Introduction" error={errors.intro}>{(p) => <textarea {...p} rows={3} className="input" maxLength={2000} value={form.intro} onChange={set("intro")} />}</Field>
        <Field label="Privacy notice" required error={errors.privacyNotice} hint="Shown above the consent checkbox. Must be approved in Dove Health's privacy review.">
          {(p) => <textarea {...p} rows={4} className="input" maxLength={4000} value={form.privacyNotice} onChange={set("privacyNotice")} />}
        </Field>
        <Field label="Sensitive concerns and crisis information" error={errors.sensitiveConcernsNotice} hint="Explain the safe channel for urgent or sensitive concerns.">
          {(p) => <textarea {...p} rows={3} className="input" maxLength={2000} value={form.sensitiveConcernsNotice} onChange={set("sensitiveConcernsNotice")} />}
        </Field>
        <Field label="Thank-you message" error={errors.thankYouMessage}>{(p) => <textarea {...p} rows={2} className="input" maxLength={2000} value={form.thankYouMessage} onChange={set("thankYouMessage")} />}</Field>
        <fieldset>
          <legend className="field-label">Default 1–5 scale labels</legend>
          <div className="grid gap-2 sm:grid-cols-5">
            {form.ratingLabels.map((l, i) => (
              <label key={i} className="text-[12px] font-semibold text-muted">
                {i + 1}
                <input className="input mt-1 min-h-10 text-[13.5px]" maxLength={40} value={l} onChange={(e) => setForm((f) => ({ ...f, ratingLabels: f.ratingLabels.map((x, j) => (j === i ? e.target.value : x)) }))} />
              </label>
            ))}
          </div>
        </fieldset>
        {error && <ErrorState error={error} compact />}
      </div>
    </Modal>
  );
}

export default function Questions() {
  const { can } = useAuth();
  const toast = useToast();
  const { system } = useOutletContext() || {};
  const [type, setType] = useState("employee");
  const [editor, setEditor] = useState(null); // {question?}
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const { data, loading, error, reload } = useAsync(() => Promise.all([api.get(`/admin/questions?type=${type}`), api.get("/admin/surveys")]), [type]);
  const manage = can("questions:manage");
  const questions = data?.[0].questions || [];
  const categories = data?.[0].categories || [];
  const survey = data?.[1].surveys.find((s) => s.type === type);

  async function toggle(q) {
    try {
      await api.patch(`/admin/questions/${q.id}/status`, { enabled: !q.enabled });
      toast(q.enabled ? "Question disabled — it's hidden from the survey." : "Question enabled.");
      reload();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function move(i, d) {
    const ids = questions.map((q) => q.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    try {
      await api.post("/admin/questions/reorder", { surveyType: type, ids });
      reload();
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function remove() {
    setBusy(true);
    try {
      const res = await api.del(`/admin/questions/${removing.id}`);
      toast(res.archived ? "Question archived. Its past answers stay in reports." : "Question deleted.");
      setRemoving(null);
      reload();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Survey content"
        title="Questions"
        description="Add, edit, reorder and enable questions for each survey. Changes apply to the live survey immediately."
        actions={
          <>
            {system?.publicUrl && (
              <a className="btn btn-ghost btn-sm" href={`${system.publicUrl}/${type}`} target="_blank" rel="noreferrer">
                Preview survey <ExternalLink className="size-3.5" />
              </a>
            )}
            {can("surveys:manage") && survey && (
              <Button variant="secondary" size="sm" onClick={() => setSettingsOpen(true)}><Settings2 className="size-4" /> Survey settings</Button>
            )}
            {manage && <Button size="sm" onClick={() => setEditor({})}><Plus className="size-4" /> Add question</Button>}
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex rounded-md border border-line-strong bg-white p-0.5" role="tablist" aria-label="Survey">
          {["employee", "client"].map((k) => (
            <button key={k} type="button" role="tab" aria-selected={type === k} onClick={() => setType(k)}
              className={`rounded px-4 py-1.5 text-[13.5px] font-medium ${type === k ? "bg-brand text-white" : "text-ink-2 hover:bg-paper"}`}>
              {k === "employee" ? "Employee survey" : "Client survey"}
            </button>
          ))}
        </div>
        {survey && (
          <span className="flex flex-wrap gap-2">
            <Badge tone={survey.active ? "success" : "warn"} dot>{survey.active ? "Open" : "Closed"}</Badge>
            <Badge tone="neutral">{survey.allowPublicResponses ? "Open link + invitations" : "Invitation only"}</Badge>
          </span>
        )}
      </div>

      <Panel bodyClassName="">
        {error ? (
          <div className="p-4"><ErrorState error={error} onRetry={reload} /></div>
        ) : loading && !data ? (
          <LoadingBlock rows={8} />
        ) : !questions.length ? (
          <EmptyState title="No questions yet" action={manage && <Button onClick={() => setEditor({})}><Plus className="size-4" /> Add question</Button>}>
            Add the first question for this survey.
          </EmptyState>
        ) : (
          <ol className={loading ? "opacity-60" : ""}>
            {questions.map((q, i) => (
              <li key={q.id} className={`flex flex-col gap-3 border-b border-line px-5 py-4 last:border-0 sm:flex-row sm:items-center ${q.enabled ? "" : "bg-[#fbfaf7]"}`}>
                <span className="hidden w-6 shrink-0 text-[13px] font-semibold tabular-nums text-muted sm:block">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="eyebrow mb-1 text-[11.5px]">{q.category}</p>
                  <p className={`text-[14.5px] font-semibold ${q.enabled ? "text-ink" : "text-muted"}`}>{q.prompt}</p>
                  <p className="mt-1.5 flex flex-wrap gap-1.5">
                    <Badge tone="brand">{TYPE_LABEL[q.type]}</Badge>
                    <Badge>{q.required ? "Required" : "Optional"}</Badge>
                    {!q.enabled && <Badge tone="warn">Disabled</Badge>}
                    {q.version > 1 && <Badge>v{q.version}</Badge>}
                    <span className="text-[12.5px] text-muted">{q.responses.toLocaleString()} answers</span>
                  </p>
                </div>
                {manage && (
                  <div className="flex shrink-0 items-center gap-1">
                    <Toggle checked={q.enabled} onChange={() => toggle(q)} />
                    <span className="mx-1 h-6 w-px bg-line" aria-hidden="true" />
                    <Button variant="ghost" size="sm" className="px-2" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="size-4" /></Button>
                    <Button variant="ghost" size="sm" className="px-2" disabled={i === questions.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="size-4" /></Button>
                    <Button variant="ghost" size="sm" className="px-2" onClick={() => setEditor({ question: q })} aria-label="Edit"><Pencil className="size-4" /></Button>
                    <Button variant="ghost" size="sm" className="px-2 text-crisis" onClick={() => setRemoving(q)} aria-label={q.responses ? "Archive" : "Delete"}><Trash2 className="size-4" /></Button>
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </Panel>
      <p className="mt-3 text-[13px] text-muted">Every survey also ends with an optional “Anything else you'd like to share?” comment box and the required name and email fields.</p>

      {editor && (
        <QuestionEditor
          open
          key={editor.question?.id || "new"}
          surveyType={type}
          question={editor.question}
          categories={categories}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            reload();
          }}
        />
      )}
      {settingsOpen && survey && <SurveySettings survey={survey} onClose={() => setSettingsOpen(false)} onSaved={() => { setSettingsOpen(false); reload(); }} />}
      <ConfirmModal
        open={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={remove}
        loading={busy}
        danger
        title={removing?.responses ? "Archive this question?" : "Delete this question?"}
        confirmLabel={removing?.responses ? "Archive" : "Delete"}
      >
        {removing?.responses
          ? `This question has ${removing.responses} answers, so it will be archived rather than deleted: it disappears from the survey and this list, and its past answers stay in reports.`
          : "This question has no answers yet and will be permanently deleted."}
      </ConfirmModal>
    </>
  );
}
