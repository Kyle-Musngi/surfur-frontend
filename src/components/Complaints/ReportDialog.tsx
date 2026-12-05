import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Flag, X } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import {
  complaintApi,
  complaintCategories,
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
        if (!busy) onClose();
      }}
    >
      <div className="complaint-dialog__heading">
        <h2 id="report-title">
          {user?.role === "shelter_admin" ? "Report User" : "Report Shelter"}
        </h2>
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          aria-label="Close report"
        >
          <X size={20} />
        </button>
      </div>
      {saved ? (
        <div role="status">
          <h3>Report saved: {saved.reference}</h3>
          <p>Your complaint will be reviewed privately.</p>
          <Link to={`${base}/${saved.id}`} onClick={onClose}>
            View report and progress
          </Link>
          <button type="button" onClick={onClose}>
            Done
          </button>
        </div>
      ) : (
        <form
          className="complaint-form"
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
              {complaintCategories.map((c) => (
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
          <EvidenceInput files={files} onChange={setFiles} />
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
            <button type="button" disabled={busy} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" disabled={busy}>
              {busy ? "Saving..." : "Submit Report"}
            </button>
          </div>
        </form>
      )}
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
          onChange={(e) => {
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
}: {
  title: string;
  text: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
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
        if (!busy) onCancel();
      }}
    >
      <h2 id="confirm-complaint-title">{title}</h2>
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
          {busy ? "Saving..." : "Confirm action"}
        </button>
      </div>
    </dialog>
  );
}
