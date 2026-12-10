"use client";

import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, BookOpenText, Check, Clipboard, FileJson2, FileUp, KeyRound, LoaderCircle, LockKeyhole, RefreshCw, ShieldCheck, Trash2, Upload, WandSparkles } from "lucide-react";
import { ApiError, apiErrorMessage } from "@/lib/api/client";
import { getAdminCatalog, getAdminUpload, listAdminUploads, retryAdminUpload, uploadAdminContent, validateAdminContent, type AdminMetadata, type AdminUploadRecord, type AdminValidationResult } from "@/lib/api/admin";
import type { JsonValue } from "@/lib/api/types";
import { Button } from "@/components/ui/button";

type SourceMode = "paste" | "file";
type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function localContentCheck(category: string, value: unknown): string | null {
  if (!isObject(value)) return "The JSON root must be an object.";
  if (category === "NOTES") {
    if (Array.isArray(value.pages) && value.pages.length) return null;
    if (Array.isArray(value.sections) && value.sections.length) return null;
    if (typeof value.content === "string" && value.content.trim()) return null;
    return "Notes need a non-empty pages array, sections array, or content string.";
  }
  if (!Array.isArray(value.questions) || value.questions.length === 0) {
    return "Question content needs a non-empty questions array.";
  }
  return null;
}

function formatDate(value: string | null) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function statusClass(status: string) {
  return `admin-status admin-status-${status.toLowerCase()}`;
}

function processingStalled(record: AdminUploadRecord) {
  if (record.status !== "PENDING" && record.status !== "PROCESSING") return false;
  const since = record.processingStartedAt ?? record.createdAt;
  return Date.now() - new Date(since).getTime() > 20_000;
}

function getRecordPreview(content: unknown, category: string) {
  if (!isObject(content)) return [];
  if (category === "NOTES") {
    if (Array.isArray(content.pages)) return content.pages.slice(0, 6).map((page, index) => {
      const item = isObject(page) ? page : {};
      return { label: `Page ${String(item.pageNumber ?? index + 1)}`, text: String(item.text ?? "") };
    });
    if (Array.isArray(content.sections)) return content.sections.slice(0, 6).map((section, index) => {
      const item = isObject(section) ? section : {};
      return { label: String(item.title ?? `Section ${index + 1}`), text: String(item.content ?? item.text ?? "") };
    });
    return typeof content.content === "string" ? [{ label: "Content", text: content.content }] : [];
  }
  if (!Array.isArray(content.questions)) return [];
  return content.questions.slice(0, 8).map((raw, index) => {
    const item = isObject(raw) ? raw : {};
    return {
      label: `Q${String(item.id ?? item.number ?? item.questionNumber ?? index + 1)} · ${String(item.type ?? item.questionType ?? "Question")}`,
      text: String(item.question ?? item.questionText ?? "")
    };
  });
}

export function ContentManager() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [keyDraft, setKeyDraft] = useState("");
  const [adminKey, setAdminKey] = useState("");
  const [authCycle, setAuthCycle] = useState(0);
  const [authError, setAuthError] = useState("");
  const [programCode, setProgramCode] = useState("DS");
  const [levelCode, setLevelCode] = useState("");
  const [subjectCode, setSubjectCode] = useState("");
  const [categoryCode, setCategoryCode] = useState("");
  const [weekNumber, setWeekNumber] = useState("");
  const [sourceMode, setSourceMode] = useState<SourceMode>("paste");
  const [pastedJson, setPastedJson] = useState("");
  const [fileJson, setFileJson] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [jsonError, setJsonError] = useState("");
  const [validation, setValidation] = useState<AdminValidationResult | null>(null);
  const [validatedSignature, setValidatedSignature] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [selectedUploadId, setSelectedUploadId] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [notesJson, setNotesJson] = useState("");
  const [notesWeekNumber, setNotesWeekNumber] = useState("");
  const [notesError, setNotesError] = useState("");
  const [notesMessage, setNotesMessage] = useState("");
  const [notesValidation, setNotesValidation] = useState<AdminValidationResult | null>(null);
  const [notesValidatedSignature, setNotesValidatedSignature] = useState("");
  const [notesValidating, setNotesValidating] = useState(false);
  const [notesUploading, setNotesUploading] = useState(false);

  const catalogQuery = useQuery({
    queryKey: ["admin-catalog", authCycle],
    queryFn: () => getAdminCatalog(adminKey),
    enabled: Boolean(adminKey),
    retry: false
  });
  const historyQuery = useQuery({
    queryKey: ["admin-content-history", authCycle],
    queryFn: () => listAdminUploads(adminKey),
    enabled: Boolean(adminKey),
    retry: false,
    refetchInterval: query => query.state.data?.some(item => item.status === "PENDING" || item.status === "PROCESSING") ? 2000 : false
  });
  const detailQuery = useQuery({
    queryKey: ["admin-content-detail", authCycle, selectedUploadId],
    queryFn: () => getAdminUpload(adminKey, selectedUploadId),
    enabled: Boolean(adminKey && selectedUploadId),
    retry: false,
    refetchInterval: query => query.state.data?.status === "PENDING" || query.state.data?.status === "PROCESSING" ? 2000 : false
  });

  const programs = catalogQuery.data?.programs ?? [];
  const currentProgram = programs.find(program => program.code === programCode) ?? programs[0];
  const levels = currentProgram?.levels ?? [];
  const currentLevel = levels.find(level => level.code === levelCode);
  const subjects = currentLevel?.subjects ?? [];
  const currentSubject = subjects.find(subject => subject.code === subjectCode);
  const categories = catalogQuery.data?.contentCategories ?? [];
  const currentCategory = categories.find(category => category.code === categoryCode);
  const activeText = sourceMode === "paste" ? pastedJson : fileJson;
  const activeFilename = sourceMode === "file" ? fileName : "";

  const metadata: AdminMetadata | null = currentProgram && currentLevel && currentSubject && currentCategory
    ? {
      program: currentProgram.code,
      academicLevel: currentLevel.code,
      subjectCode: currentSubject.code,
      contentCategory: currentCategory.code,
      ...(activeFilename ? { originalFilename: activeFilename } : {}),
      ...(currentCategory.code === "NOTES" && weekNumber ? { weekNumber: Number(weekNumber) } : {})
    }
    : null;

  const signature = metadata ? `${JSON.stringify(metadata)}\u0000${activeText}` : "";
  let parsedContent: unknown = null;
  if (activeText.trim()) {
    try { parsedContent = JSON.parse(activeText) as unknown; } catch { parsedContent = null; }
  }
  const previewRecords = currentCategory ? getRecordPreview(parsedContent, currentCategory.code) : [];
  const declaredCount = isObject(parsedContent)
    ? currentCategory?.code === "NOTES"
      ? (Array.isArray(parsedContent.pages) ? parsedContent.pages.length : Array.isArray(parsedContent.sections) ? parsedContent.sections.length : 1)
      : Array.isArray(parsedContent.questions) ? parsedContent.questions.length : 0
    : 0;
  const isValidated = Boolean(validation?.valid && validatedSignature === signature);

  async function connectAdmin() {
    const candidate = keyDraft.trim();
    if (!candidate) {
      setAuthError("Enter the configured admin ingestion key.");
      return;
    }
    setAuthError("");
    try {
      await getAdminCatalog(candidate);
      setAdminKey(candidate);
      setAuthCycle(value => value + 1);
      setKeyDraft("");
    } catch (error) {
      setAuthError(apiErrorMessage(error));
    }
  }

  function resetValidation() {
    setValidation(null);
    setValidatedSignature("");
    setJsonError("");
    setUploadError("");
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    resetValidation();
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json") || (file.type && file.type !== "application/json")) {
      setJsonError("Choose a .json file with application/json content type.");
      event.target.value = "";
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setJsonError("JSON files must be 3 MB or smaller.");
      event.target.value = "";
      return;
    }
    try {
      setFileJson(await file.text());
      setFileName(file.name);
      setFileSize(file.size);
      setSourceMode("file");
    } catch {
      setJsonError("The selected file could not be read.");
    }
  }

  function removeFile() {
    setFileJson("");
    setFileName("");
    setFileSize(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
    resetValidation();
  }

  function handleFormat() {
    try {
      const formatted = JSON.stringify(JSON.parse(activeText), null, 2);
      if (sourceMode === "paste") setPastedJson(formatted);
      else setFileJson(formatted);
      resetValidation();
    } catch {
      setJsonError("Cannot format invalid JSON. Fix the syntax first.");
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeText);
      setActionMessage("JSON copied to clipboard.");
    } catch {
      setActionMessage("Clipboard access was unavailable.");
    }
    window.setTimeout(() => setActionMessage(""), 2200);
  }

  async function handleValidate() {
    setUploadError("");
    setActionMessage("");
    if (!metadata || !currentCategory) {
      setJsonError("Select a program, academic level, subject, and content category first.");
      return;
    }
    if (currentCategory.code === "NOTES" && !weekNumber) {
      setJsonError("Enter a week number for Notes content.");
      return;
    }
    if (new TextEncoder().encode(activeText).byteLength > 3 * 1024 * 1024) {
      setJsonError("JSON content must be 3 MB or smaller.");
      return;
    }
    let content: unknown;
    try { content = JSON.parse(activeText) as unknown; } catch {
      setJsonError("JSON syntax is invalid. Check the highlighted input and try again.");
      setValidation(null);
      setValidatedSignature("");
      return;
    }
    const shapeError = localContentCheck(currentCategory.code, content);
    if (shapeError) {
      setJsonError(shapeError);
      setValidation(null);
      setValidatedSignature("");
      return;
    }
    setJsonError("");
    setValidating(true);
    try {
      const result = await validateAdminContent(adminKey, metadata, content as JsonValue, activeFilename || undefined);
      setValidation(result);
      setValidatedSignature(signature);
    } catch (error) {
      setValidation(null);
      setValidatedSignature("");
      if (error instanceof ApiError && error.details) {
        setJsonError(JSON.stringify(error.details, null, 2));
      } else {
        setJsonError(apiErrorMessage(error));
      }
    } finally {
      setValidating(false);
    }
  }

  async function handleUpload() {
    if (!metadata || !isValidated || !parsedContent) return;
    setUploading(true);
    setUploadError("");
    setActionMessage("");
    try {
      const uploaded = await uploadAdminContent(adminKey, metadata, parsedContent as JsonValue, activeFilename || undefined);
      setSelectedUploadId(uploaded.id);
      setActionMessage("Upload accepted. Processing status will update here.");
      await queryClient.invalidateQueries({ queryKey: ["admin-content-history", authCycle] });
    } catch (error) {
      if (error instanceof ApiError && error.code === "DUPLICATE_CONTENT") {
        const duplicate = isObject(error.details) && isObject(error.details.document) ? error.details.document : null;
        if (duplicate && typeof duplicate.id === "string") {
          setSelectedUploadId(duplicate.id);
          await queryClient.invalidateQueries({ queryKey: ["admin-content-history", authCycle] });
        }
        setUploadError("This exact JSON has already been uploaded. Select its existing history entry to inspect status or retry if it failed.");
      } else {
        setUploadError(apiErrorMessage(error));
      }
    } finally {
      setUploading(false);
    }
  }

  const notesMetadata: AdminMetadata | null = currentProgram && currentLevel && currentSubject && notesWeekNumber
    ? {
      program: currentProgram.code,
      academicLevel: currentLevel.code,
      subjectCode: currentSubject.code,
      contentCategory: "NOTES",
      weekNumber: Number(notesWeekNumber)
    }
    : null;
  const notesSignature = notesMetadata ? `${JSON.stringify(notesMetadata)}\u0000${notesJson}` : "";
  let parsedNotes: unknown = null;
  if (notesJson.trim()) {
    try { parsedNotes = JSON.parse(notesJson) as unknown; } catch { parsedNotes = null; }
  }
  const notesPreview = getRecordPreview(parsedNotes, "NOTES");
  const notesRecordCount = isObject(parsedNotes)
    ? (Array.isArray(parsedNotes.pages) ? parsedNotes.pages.length : Array.isArray(parsedNotes.sections) ? parsedNotes.sections.length : 1)
    : 0;
  const notesIsValidated = Boolean(notesValidation?.valid && notesValidatedSignature === notesSignature);

  async function handleNotesValidate() {
    setNotesError("");
    setNotesMessage("");
    setNotesValidation(null);
    setNotesValidatedSignature("");
    if (!notesMetadata) {
      setNotesError("Select a program, academic level, subject, and week number first.");
      return;
    }
    const week = Number(notesWeekNumber);
    if (!Number.isInteger(week) || week < 1) {
      setNotesError("Week number must be a positive whole number.");
      return;
    }
    if (new TextEncoder().encode(notesJson).byteLength > 3 * 1024 * 1024) {
      setNotesError("Notes JSON must be 3 MB or smaller.");
      return;
    }
    let content: unknown;
    try { content = JSON.parse(notesJson) as unknown; } catch {
      setNotesError("JSON syntax is invalid. Check the notes content and try again.");
      return;
    }
    const shapeError = localContentCheck("NOTES", content);
    if (shapeError) {
      setNotesError(shapeError);
      return;
    }

    setNotesValidating(true);
    try {
      const result = await validateAdminContent(adminKey, notesMetadata, content as JsonValue);
      setNotesValidation(result);
      setNotesValidatedSignature(notesSignature);
    } catch (error) {
      setNotesError(error instanceof ApiError && error.details ? JSON.stringify(error.details, null, 2) : apiErrorMessage(error));
    } finally {
      setNotesValidating(false);
    }
  }

  async function handleNotesUpload() {
    if (!notesMetadata || !notesIsValidated || !parsedNotes) return;
    setNotesError("");
    setNotesMessage("");
    setNotesUploading(true);
    try {
      const uploaded = await uploadAdminContent(adminKey, notesMetadata, parsedNotes as JsonValue);
      setSelectedUploadId(uploaded.id);
      setNotesMessage("Notes upload accepted. Processing status will update in the upload history.");
      setNotesJson("");
      setNotesValidation(null);
      setNotesValidatedSignature("");
      await queryClient.invalidateQueries({ queryKey: ["admin-content-history", authCycle] });
    } catch (error) {
      if (error instanceof ApiError && error.code === "DUPLICATE_CONTENT") {
        const duplicate = isObject(error.details) && isObject(error.details.document) ? error.details.document : null;
        if (duplicate && typeof duplicate.id === "string") {
          setSelectedUploadId(duplicate.id);
          await queryClient.invalidateQueries({ queryKey: ["admin-content-history", authCycle] });
        }
        setNotesError("These exact notes have already been uploaded. Check the existing history entry.");
      } else {
        setNotesError(apiErrorMessage(error));
      }
    } finally {
      setNotesUploading(false);
    }
  }

  async function handleRetry(record: AdminUploadRecord) {
    setActionMessage("");
    setUploadError("");
    try {
      const updated = await retryAdminUpload(adminKey, record.id);
      setSelectedUploadId(updated.id);
      await queryClient.invalidateQueries({ queryKey: ["admin-content-history", authCycle] });
      setActionMessage("Processing retry queued.");
    } catch (error) {
      setUploadError(apiErrorMessage(error));
    }
  }

  function disconnectAdmin() {
    setAdminKey("");
    setAuthCycle(value => value + 1);
    setSelectedUploadId("");
    setValidation(null);
    setValidatedSignature("");
  }

  if (!adminKey) {
    return (
      <section className="admin-access-panel" aria-labelledby="admin-access-heading">
        <div className="admin-access-icon"><LockKeyhole size={20} aria-hidden="true" /></div>
        <div>
          <p className="page-eyebrow">Restricted workspace</p>
          <h2 id="admin-access-heading">Admin access</h2>
          <p>Enter the configured admin ingestion key. It is held in memory for this page session and is not saved in browser storage.</p>
        </div>
        <form className="admin-key-form" onSubmit={event => { event.preventDefault(); void connectAdmin(); }}>
          <label className="filter-control">
            <span>Admin ingestion key</span>
            <input type="password" autoComplete="current-password" value={keyDraft} onChange={event => setKeyDraft(event.target.value)} placeholder="Enter key" />
          </label>
          {authError && <p className="admin-error" role="alert">{authError}</p>}
          <Button type="submit"><KeyRound size={15} />Verify access</Button>
        </form>
      </section>
    );
  }

  return (
    <div className="admin-content-page">
      <header className="admin-page-heading">
        <div>
          <p className="page-eyebrow">DS · Content operations</p>
          <h2>Academic content</h2>
          <p>Validate structured JSON, ingest it into the learning index, and monitor processing.</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={disconnectAdmin}><ShieldCheck size={15} />Disconnect</Button>
      </header>

      {catalogQuery.isError && <div className="admin-error" role="alert">{apiErrorMessage(catalogQuery.error)}</div>}
      {catalogQuery.isLoading && <div className="data-loading"><LoaderCircle className="admin-spin" size={16} />Loading program catalog…</div>}

      {catalogQuery.data && (
        <div className="admin-content-grid">
          <div className="admin-workflow">
            <section className="admin-section" aria-labelledby="admin-select-heading">
              <div className="admin-section-heading"><span className="admin-step-number">1</span><div><h3 id="admin-select-heading">Academic placement</h3><p>Choose where this content belongs.</p></div></div>
              <div className="admin-selection-grid">
                <label className="filter-control"><span>Program</span><select value={programCode} onChange={event => { setProgramCode(event.target.value); setLevelCode(""); setSubjectCode(""); setCategoryCode(""); resetValidation(); }}><option value="">Select program</option>{programs.map(program => <option value={program.code} key={program.code}>{program.code} · {program.name}</option>)}</select></label>
                <label className="filter-control"><span>Academic level</span><select value={levelCode} disabled={!programCode} onChange={event => { setLevelCode(event.target.value); setSubjectCode(""); setCategoryCode(""); resetValidation(); }}><option value="">Select level</option>{levels.map(level => <option value={level.code} key={level.code}>{level.name}</option>)}</select></label>
                <label className="filter-control"><span>Subject</span><select value={subjectCode} disabled={!levelCode} onChange={event => { setSubjectCode(event.target.value); setCategoryCode(""); resetValidation(); }}><option value="">Select subject</option>{subjects.map(subject => <option value={subject.code} key={subject.code}>{subject.code} · {subject.name}</option>)}</select></label>
                <label className="filter-control"><span>Content category</span><select value={categoryCode} disabled={!subjectCode} onChange={event => { setCategoryCode(event.target.value); resetValidation(); }}><option value="">Select category</option>{categories.map(category => <option value={category.code} key={category.code}>{category.label}</option>)}</select></label>
                {categoryCode === "NOTES" && <label className="filter-control"><span>Week number</span><input type="number" min="1" step="1" value={weekNumber} onChange={event => { setWeekNumber(event.target.value); resetValidation(); }} placeholder="Required for Notes" /></label>}
              </div>
              {currentSubject && currentLevel && <p className="admin-selection-summary">{currentProgram?.name} <span>/</span> {currentLevel.name} <span>/</span> <strong>{currentSubject.code} · {currentSubject.name}</strong>{currentCategory && <> <span>/</span> {currentCategory.label}</>}</p>}
            </section>

            <section className="admin-section" aria-labelledby="admin-notes-heading">
              <div className="admin-section-heading"><span className="admin-step-number"><BookOpenText size={14} aria-hidden="true" /></span><div><h3 id="admin-notes-heading">Paste notes JSON</h3><p>Paste structured course notes as pages, sections, or a content string.</p></div></div>
              <div className="admin-notes-grid">
                <label className="filter-control"><span>Week number</span><input type="number" min="1" step="1" value={notesWeekNumber} onChange={event => { setNotesWeekNumber(event.target.value); setNotesValidation(null); setNotesValidatedSignature(""); setNotesError(""); }} placeholder="Required" /></label>
                <span className="admin-notes-placement">{currentSubject ? `${currentProgram?.name} / ${currentLevel?.name} / ${currentSubject.code} · ${currentSubject.name}` : "Select a program, level, and subject above"}</span>
              </div>
              <div className="admin-source-toolbar">
                <span className="admin-editor-hint">Notes JSON · 3 MB maximum</span>
                <div className="admin-editor-actions">
                  <Button type="button" variant="ghost" size="sm" onClick={() => { try { setNotesJson(JSON.stringify(JSON.parse(notesJson), null, 2)); setNotesValidation(null); setNotesValidatedSignature(""); setNotesError(""); } catch { setNotesError("Cannot format invalid JSON. Fix the syntax first."); } }} disabled={!notesJson.trim()}><WandSparkles size={14} />Format</Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => { setNotesJson(""); setNotesValidation(null); setNotesValidatedSignature(""); setNotesError(""); setNotesMessage(""); }} disabled={!notesJson}><Trash2 size={14} />Clear</Button>
                </div>
              </div>
              <label className="sr-only" htmlFor="admin-notes-json-input">Paste notes JSON</label>
              <textarea id="admin-notes-json-input" className="admin-json-editor" spellCheck={false} value={notesJson} onChange={event => { setNotesJson(event.target.value); setNotesValidation(null); setNotesValidatedSignature(""); setNotesError(""); setNotesMessage(""); }} placeholder={'{\n  "sections": [\n    { "title": "Topic", "content": "Notes text..." }\n  ]\n}'} />
              <div className="admin-validation-row">
                <span>{notesRecordCount} notes records detected</span>
                <Button type="button" variant="outline" onClick={() => void handleNotesValidate()} disabled={notesValidating || !notesJson.trim() || !notesMetadata}>{notesValidating ? <><LoaderCircle className="admin-spin" />Validating…</> : <><Check size={15} />Validate notes JSON</>}</Button>
              </div>
              {notesValidation && notesValidatedSignature === notesSignature && <div className="admin-valid-banner"><Check size={15} />Valid for Notes · {notesValidation.recordCount} records</div>}
              {notesValidation?.warnings.map((warning, index) => <div className="admin-warning" key={`${warning.path}-${index}`}><AlertCircle size={15} /><span><strong>{warning.path}</strong> · {warning.message}</span></div>)}
              {notesPreview.length > 0 && <div className="admin-preview-list">{notesPreview.map((record, index) => <article key={`${record.label}-${index}`}><span>{record.label}</span><p>{record.text || "No text supplied; inspect source content before relying on this item."}</p></article>)}{notesRecordCount > notesPreview.length && <small>Showing {notesPreview.length} of {notesRecordCount} records.</small>}</div>}
              <div className="admin-notes-upload-row">
                <Button type="button" className="admin-upload-button" onClick={() => void handleNotesUpload()} disabled={notesUploading || !notesIsValidated}>{notesUploading ? <><LoaderCircle className="admin-spin" />Uploading…</> : <><Upload size={15} />Upload and process notes</>}</Button>
                {!notesIsValidated && <span>Validate the pasted notes JSON to enable upload.</span>}
              </div>
              {notesError && <p className="admin-error" role="alert">{notesError}</p>}
              {notesMessage && <p className="admin-success" role="status">{notesMessage}</p>}
            </section>

            <section className="admin-section" aria-labelledby="admin-json-heading">
              <div className="admin-section-heading"><span className="admin-step-number">2</span><div><h3 id="admin-json-heading">JSON source</h3><p>Paste a JSON object or load one .json file. Only the active source is submitted.</p></div></div>
              <div className="admin-source-toolbar">
                <div className="admin-segmented" role="tablist" aria-label="JSON source type">
                  <button type="button" role="tab" aria-selected={sourceMode === "paste"} className={sourceMode === "paste" ? "is-active" : ""} onClick={() => { setSourceMode("paste"); resetValidation(); }}>Paste JSON</button>
                  <button type="button" role="tab" aria-selected={sourceMode === "file"} className={sourceMode === "file" ? "is-active" : ""} onClick={() => { setSourceMode("file"); resetValidation(); }}>JSON file</button>
                </div>
                <div className="admin-editor-actions">
                  <Button type="button" variant="ghost" size="sm" onClick={handleFormat} disabled={!activeText.trim()}><WandSparkles size={14} />Format</Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => void handleCopy()} disabled={!activeText}><Clipboard size={14} />Copy</Button>
                  {sourceMode === "paste" ? <Button type="button" variant="ghost" size="sm" onClick={() => { setPastedJson(""); resetValidation(); }} disabled={!pastedJson}><Trash2 size={14} />Clear</Button> : <Button type="button" variant="ghost" size="sm" onClick={removeFile} disabled={!fileName}><Trash2 size={14} />Remove</Button>}
                </div>
              </div>
              {sourceMode === "paste" ? (
                <label className="sr-only" htmlFor="admin-json-input">Paste content JSON</label>
              ) : null}
              {sourceMode === "paste" ? (
                <textarea id="admin-json-input" className="admin-json-editor" spellCheck={false} value={pastedJson} onChange={event => { setPastedJson(event.target.value); resetValidation(); }} placeholder={'{\n  "questions": []\n}'} aria-describedby="admin-json-hint" />
              ) : (
                <div className="admin-file-drop">
                  <input ref={fileInputRef} className="sr-only" type="file" accept=".json,application/json" onChange={event => void handleFileChange(event)} aria-label="Choose JSON file" />
                  {fileName ? <><FileJson2 size={19} /><strong>{fileName}</strong><span>{(fileSize / 1024).toFixed(1)} KB</span></> : <><FileUp size={19} /><strong>Choose a JSON file</strong><span>JSON only · 3 MB maximum</span></>}
                  <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}><FileUp size={14} />{fileName ? "Replace file" : "Browse files"}</Button>
                </div>
              )}
              <p id="admin-json-hint" className="admin-editor-hint">Original JSON is stored unchanged with the upload record. Formatting is an explicit editor action.</p>
              {jsonError && <pre className="admin-error admin-error-detail" role="alert">{jsonError}</pre>}
            </section>

            <section className="admin-section" aria-labelledby="admin-preview-heading">
              <div className="admin-section-heading"><span className="admin-step-number">3</span><div><h3 id="admin-preview-heading">Validate and preview</h3><p>Server validation checks category structure before any upload is created.</p></div></div>
              <div className="admin-validation-row">
                <span>{declaredCount} {categoryCode === "NOTES" ? "content records" : "questions detected"}</span>
                <Button type="button" variant="outline" onClick={() => void handleValidate()} disabled={validating || !activeText.trim() || !metadata || (categoryCode === "NOTES" && !weekNumber)}>{validating ? <><LoaderCircle className="admin-spin" />Validating…</> : <><Check size={15} />Validate JSON</>}</Button>
              </div>
              {validation && validatedSignature === signature && <div className="admin-valid-banner"><Check size={15} />Valid for {validation.category} · {validation.recordCount} records</div>}
              {validation?.warnings.map((warning, index) => <div className="admin-warning" key={`${warning.path}-${index}`}><AlertCircle size={15} /><span><strong>{warning.path}</strong> · {warning.message}</span></div>)}
              {previewRecords.length > 0 && <div className="admin-preview-list">{previewRecords.map((record, index) => <article key={`${record.label}-${index}`}><span>{record.label}</span><p>{record.text || "No text supplied; inspect source content before relying on this item."}</p></article>)}{declaredCount > previewRecords.length && <small>Showing {previewRecords.length} of {declaredCount} records.</small>}</div>}
              {isValidated && <Button type="button" className="admin-upload-button" onClick={() => void handleUpload()} disabled={uploading}>{uploading ? <><LoaderCircle className="admin-spin" />Creating upload…</> : <><Upload size={15} />Upload and process</>}</Button>}
              {uploadError && <p className="admin-error" role="alert">{uploadError}</p>}
              {actionMessage && <p className="admin-success" role="status">{actionMessage}</p>}
            </section>
          </div>

          <aside className="admin-history" aria-labelledby="admin-history-heading">
            <div className="admin-history-heading"><div><p className="page-eyebrow">Content records</p><h3 id="admin-history-heading">Upload history</h3></div><Button type="button" variant="ghost" size="icon" aria-label="Refresh upload history" onClick={() => void historyQuery.refetch()}><RefreshCw size={15} /></Button></div>
            {historyQuery.isLoading && <div className="admin-history-empty"><LoaderCircle className="admin-spin" size={16} />Loading uploads…</div>}
            {historyQuery.isError && <div className="admin-error" role="alert">{apiErrorMessage(historyQuery.error)}</div>}
            {!historyQuery.isLoading && !historyQuery.isError && historyQuery.data?.length === 0 && <div className="admin-history-empty">No JSON uploads yet.</div>}
            <div className="admin-history-list">
              {(historyQuery.data ?? []).map(record => (
                <button type="button" key={record.id} className={`admin-history-item${record.id === selectedUploadId ? " is-active" : ""}`} onClick={() => setSelectedUploadId(record.id)}>
                  <span className={statusClass(record.status)}>{record.status}</span>
                  <strong>{record.courseCode} · {record.contentCategory}</strong>
                  <span>{record.courseName} · {record.academicLevel}</span>
                  <small>{formatDate(record.createdAt)} · {record.contentRecordCount ?? "—"} records</small>
                </button>
              ))}
            </div>
            {selectedUploadId && detailQuery.data && (
              <section className="admin-upload-detail" aria-label="Upload details">
                <div className="admin-detail-title"><strong>{detailQuery.data.title}</strong><span className={statusClass(detailQuery.data.status)}>{detailQuery.data.status}</span></div>
                <dl><div><dt>Uploaded by</dt><dd>{detailQuery.data.uploadedBy || "Unknown"}</dd></div><div><dt>Processing started</dt><dd>{formatDate(detailQuery.data.processingStartedAt)}</dd></div><div><dt>Completed</dt><dd>{formatDate(detailQuery.data.processedAt)}</dd></div><div><dt>Indexed chunks</dt><dd>{detailQuery.data.chunkCount}</dd></div></dl>
                {detailQuery.data.errorMessage && <pre className="admin-error admin-error-detail">{detailQuery.data.errorMessage}</pre>}
                {(detailQuery.data.status === "FAILED" || processingStalled(detailQuery.data)) && <Button type="button" variant="outline" size="sm" onClick={() => void handleRetry(detailQuery.data!)}><RefreshCw size={14} />Retry processing</Button>}
                {detailQuery.data.originalFilename && <small className="admin-source-filename">Source file: {detailQuery.data.originalFilename}</small>}
                {detailQuery.data.originalContent && <details className="admin-original-json"><summary>View original JSON</summary><pre>{JSON.stringify(detailQuery.data.originalContent, null, 2)}</pre></details>}
              </section>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
