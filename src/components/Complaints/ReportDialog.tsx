import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Copy, Flag, X } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import {
  complaintApi,
  shelterComplaintCategories,
  userComplaintCategories,
  type Complaint,
} from "../../api/complaints";
import { getApiErrorMessage } from "../../api/client";
import type { MessagingMessage } from "../../api/messaging";
import { IMAGE_ACCEPT } from "../../utils/imageUploads";
import { DEFAULT_SHELTER_IMAGE } from "../../utils/constants";
import { SafeImage } from "../SafeImage/SafeImage";
import "./Complaints.css";

export interface ReportContext {
  shelterId: string;
  shelterName: string;
  reportedUserName?: string;
  shelterLogo?: string | null;
  conversationId?: string;
  petId?: string;
  inquiryId?: string;
  source?: string;
  messages?: MessagingMessage[];
  selectedMessageId?: string;
}
export function ReportDialog({
  context,
  onClose,
}: {
  context: ReportContext;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [selected, setSelected] = useState<string[]>(
    context.selectedMessageId ? [context.selectedMessageId] : [],
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [saved, setSaved] = useState<Complaint | null>(null);
  const [dirty, setDirty] = useState(Boolean(context.selectedMessageId));
  const [discard, setDiscard] = useState(false);
  const [copied, setCopied] = useState(false);
  const requestClose = () => {
    if (busy) return;
    if (!saved && dirty) setDiscard(true);
    else onClose();
  };
  const key = useRef(crypto.randomUUID());
  useEffect(() => {
    const old = document.activeElement as HTMLElement | null;
    dialog.current?.showModal();
    return () => {
      old?.focus({ preventScroll: true });
    };
  }, []);
  const base =
    user?.role === "shelter_admin" ? "/shelter/complaints" : "/complaints";
  return (
    <dialog
      ref={dialog}
      className="complaint-dialog"
      aria-labelledby="report-title"
      onCancel={(e) => {
        e.preventDefault();
        // File inputs emit a bubbling cancel event too; only dismiss for the dialog itself.
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div className="complaint-dialog__heading">
        <h2 id="report-title">
          {saved ? "Report Submitted Successfully" : context.selectedMessageId ? "Report Message" : user?.role === "shelter_admin" ? "Report User" : "Report Shelter"}
        </h2>
        <button
          type="button"
          disabled={busy}
          onClick={requestClose}
          aria-label="Close report"
        >
          <X size={20} />
        </button>
      </div>
      {saved ? (
        <div className="complaint-success">
          <CheckCircle2 size={48} aria-hidden="true" />
          <p>Your complaint has been submitted and will be reviewed privately by the SurFur administrator.</p>
          <div className="complaint-reference"><span>Reference Number</span><code>{saved.reference}</code>
            <button type="button" onClick={async () => {
              try { await navigator.clipboard.writeText(saved.reference); setCopied(true); }
              catch { setError("Copy unavailable. Select and copy the full reference above."); }
            }}><Copy size={16} /> {copied ? "Reference Copied" : "Copy Reference"}</button>
          </div>
          <p>You can track the progress of your complaint through My Reports.</p>
          {error && <p role="alert">{error}</p>}
          <div className="complaint-actions"><button type="button" onClick={onClose}>Done</button>
            <Link className="complaint-button complaint-button--primary" to={`${base}/${saved.id}`} onClick={onClose}>View My Report</Link>
          </div>
        </div>
      ) : (
        <form
          className="complaint-form"
          onChange={() => setDirty(true)}
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            setBusy(true);
            setError("");
            const data = new FormData(e.currentTarget);
            data.set("reason", reason);
            data.set("details", description);
            data.set("client_id", key.current);
            data.set("shelter_id", context.shelterId);
            data.set("source", context.source || "chat");
            data.set("message_ids", JSON.stringify(selected));
            if (context.selectedMessageId) data.set("reported_message_id", context.selectedMessageId);
            if (context.petId) data.set("related_pet", context.petId);
            if (context.inquiryId)
              data.set("related_inquiry", context.inquiryId);
            if (!data.get("incident_date")) data.delete("incident_date");
            files.forEach((f) => data.append("evidence", f));
            try {
              setSaved(
                await complaintApi.submit(
                  data,
                  context.conversationId,
                  setProgress,
                ),
              );
            } catch (err) {
              setError(getApiErrorMessage(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <p>
            Help us maintain a safe and trustworthy adoption community. Your
            report will be reviewed privately by the SurFur Platform
            Administrator.
          </p>
          <div className="complaint-subject">
            {
              <SafeImage
                src={context.shelterLogo || DEFAULT_SHELTER_IMAGE}
                alt="Shelter logo"
              />
            }
            <strong>
              {user?.role === "shelter_admin"
                ? `Reported user: ${context.reportedUserName || "Conversation participant"}`
                : context.shelterName}
            </strong>
          </div>
          <p className="complaint-notice">
            Complaints are private allegations, not public findings. Reporter
            identity and evidence are restricted; limited disclosure may be
            necessary for legitimate investigation requirements.
          </p>
          <label>
            Reason for reporting
            <select
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            >
              <option value="">Select a reason</option>
              {(user?.role === "shelter_admin" ? userComplaintCategories : shelterComplaintCategories).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          {reason === "Animal abuse or neglect" && (
            <p className="complaint-notice" role="note">
              If an animal is in immediate danger, contact the appropriate local
              authorities or animal welfare organization. Do not wait for an
              online complaint investigation.
            </p>
          )}
          <label>
            Detailed description
            <textarea
              required
              minLength={10}
              maxLength={5000}
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happened. Include an explanation for Other concerns."
            />
          </label>
          <label>
            Incident date, if known
            <input
              type="date"
              name="incident_date"
              max={new Date().toLocaleDateString("en-CA")}
            />
          </label>
          {context.petId && <p>Related animal reference will be included.</p>}
          {context.inquiryId && (
            <p>Related adoption application reference will be included.</p>
          )}
          {!!context.messages?.length && (
            <fieldset>
              <legend>Select relevant messages (optional, up to 10)</legend>
              <p>
                Only selected messages and their attachments will be copied as
                evidence.
              </p>
              <div className="complaint-message-selection">
                {context.messages
                  .filter((m) => !m.local_status)
                  .map((m) => (
                    <label key={m.id}>
                      <input
                        type="checkbox"
                        checked={selected.includes(m.id)}
                        onChange={(e) =>
                          setSelected((ids) =>
                            e.target.checked
                              ? [...ids, m.id].slice(0, 10)
                              : ids.filter((id) => id !== m.id),
                          )
                        }
                      />
                      <span>
                        {m.sender_name}: {m.content || "[Attachment]"}{" "}
                        <small>{new Date(m.created_at).toLocaleString()}</small>
                      </span>
                    </label>
                  ))}
              </div>
            </fieldset>
          )}
          <EvidenceInput files={files} onChange={(next) => { setFiles(next); setDirty(true); }} />
          <label className="complaint-check">
            <input
              type="checkbox"
              name="accuracy_confirmed"
              value="true"
              required
            />
            I confirm that the information provided is accurate to the best of
            my knowledge.
          </label>
          {error && (
            <p role="alert" className="complaint-error">
              {error}
            </p>
          )}
          {busy && (
            <label>
              Uploading / saving report: {progress}%
              <progress value={progress} max={100} />
            </label>
          )}
          <div className="complaint-actions">
            <button type="button" disabled={busy} onClick={requestClose}>
              Cancel
            </button>
            <button type="submit" disabled={busy}>
              {busy ? "Saving..." : "Submit Report"}
            </button>
          </div>
        </form>
      )}
      {discard && <ConfirmComplaintAction title="Discard unsaved report?" text="Your complaint information and selected evidence have not been submitted." busy={false} onConfirm={onClose} onCancel={() => setDiscard(false)} confirmLabel="Discard report" />}
    </dialog>
  );
}
export function EvidenceInput({
  files,
  onChange,
}: {
  files: File[];
  onChange: (files: File[]) => void;
}) {
  const [error, setError] = useState("");
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const next = files.map((f) => URL.createObjectURL(f));
    setUrls(next);
    return () => next.forEach(URL.revokeObjectURL);
  }, [files]);
  return (
    <div>
      <label>
        Supporting evidence (optional)
        <input
          type="file"
          accept={`${IMAGE_ACCEPT},.pdf`}
          multiple
          ref={(input) => {
            if (!input) return;
            const stopCancel = (event: Event) => event.stopPropagation();
            input.addEventListener("cancel", stopCancel);
            return () => input.removeEventListener("cancel", stopCancel);
          }}
          onChange={(e) => {
            if (!e.target.files?.length) return;
            const next = [...files, ...Array.from(e.target.files || [])];
            e.target.value = "";
            if (
              next.length > 5 ||
              next.some(
                (f) =>
                  f.size >
                  (f.name.toLowerCase().endsWith(".pdf") ? 10 : 5) *
                    1024 *
                    1024,
              ) ||
              next.reduce((n, f) => n + f.size, 0) > 20 * 1024 * 1024
            ) {
              setError(
                "Up to 5 files: 5 MB per image, 10 MB per PDF, 20 MB total.",
              );
              return;
            }
            setError("");
            onChange(next);
          }}
        />
      </label>
      <small>
        Supported raster images and PDF documents. Images are securely
          normalized for previews; original uploads are retained privately for
          investigation. Evidence is private.
      </small>
      {error && <p role="alert">{error}</p>}
      <div className="complaint-evidence-grid">
        {files.map((f, i) => (
          <div key={`${f.name}-${i}`}>
            {f.type.startsWith("image/") && (
              <img src={urls[i]} alt={`Preview of ${f.name}`} />
            )}
            <span>{f.name}</span>
            <button
              type="button"
              onClick={() => onChange(files.filter((_, n) => n !== i))}
            >
              Remove {f.name}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
export function ReportShelterAction(props: ReportContext) {
  const { isAuthenticated, user } = useAuth();
  const [open, setOpen] = useState(false);
  if (user && user.role !== "adopter") return null;
  if (!isAuthenticated)
    return (
      <Link
        className="complaint-report-link"
        to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}
      >
        <Flag size={15} />
        Log in to Report Shelter
      </Link>
    );
  return (
    <>
      <button
        type="button"
        className="complaint-report-link"
        onClick={() => setOpen(true)}
      >
        <Flag size={15} />
        Report Shelter
      </button>
      {open && <ReportDialog context={props} onClose={() => setOpen(false)} />}
    </>
  );
}

export function ConfirmComplaintAction({
  title,
  text,
  busy,
  onConfirm,
  onCancel,
  confirmLabel = "Confirm action",
}: {
  title: string;
  text: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const old = document.activeElement as HTMLElement | null;
    ref.current?.showModal();
    return () => old?.focus({ preventScroll: true });
  }, []);
  return (
    <dialog
      ref={ref}
      className="complaint-dialog"
      aria-labelledby="confirm-complaint-title"
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <h2 id="confirm-complaint-title" className="complaint-confirm-title"><AlertTriangle size={24} aria-hidden="true" />{title}</h2>
      <p>{text}</p>
      <p>
        This action is recorded. Existing adoption records and evidence are
        preserved.
      </p>
      <div className="complaint-actions">
        <button type="button" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
        <button type="button" disabled={busy} onClick={onConfirm}>
          {busy ? "Saving..." : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
