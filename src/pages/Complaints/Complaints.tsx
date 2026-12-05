import { AdministrativeAlerts } from "../../components/Complaints/AdministrativeAlerts";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, Clock, SearchCheck, CheckCircle2, Eye, RefreshCw, SlidersHorizontal } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import {
  complaintApi,
  complaintCategories,
  complaintStatuses,
  label,
  type Evidence,
} from "../../api/complaints";
import { getApiErrorMessage } from "../../api/client";
import { adminService } from "../../services/adminService";
import {
  EvidenceInput,
  ConfirmComplaintAction,
} from "../../components/Complaints/ReportDialog";
import "../../components/Complaints/Complaints.css";

export function ComplaintStatistics({ target }: { target?: string }) {
  const query = useQuery({
    queryKey: ["complaint-stats", target],
    queryFn: () => complaintApi.stats(target),
    refetchInterval: 15000,
  });
  if (query.error) return <p role="alert">{getApiErrorMessage(query.error)}</p>;
  const stats = query.data;
  const cards = [
    { title: "Total Reports", value: stats?.total, icon: ClipboardList, note: "All complaint statuses" },
    { title: "Pending Reports", value: stats ? stats.submitted + stats.pending_review : undefined, icon: Clock, note: "Submitted + pending review" },
    { title: "Active Investigations", value: stats ? stats.under_investigation + stats.awaiting_information : undefined, icon: SearchCheck, note: "Investigating + awaiting information" },
    { title: "Resolved Reports", value: stats?.resolved, icon: CheckCircle2, note: "Completed investigations" },
  ];
  return <section aria-label="Report statistics">
    <div className="complaint-stats">{cards.map(({ title, value, icon: Icon, note }, i) =>
      <div className={`complaint-stat complaint-stat--${i}`} key={title}><div><span>{title}</span><strong>{value ?? "Loading"}</strong><small>{note}</small></div><Icon size={23} /></div>)}</div>
    <details className="complaint-secondary-stats"><summary>All status statistics</summary><div>{Object.entries(stats || {}).filter(([key]) => key !== "pending" && key !== "total").map(([key, count]) => <span key={key}>{label(key)} <b>{count}</b></span>)}</div></details>
  </section>;
}

export function ComplaintsPage() {
  const { user } = useAuth();
  const admin = user?.role === "platform_admin";
  const location = useLocation();
  const target = location.pathname.includes("user-reports")
    ? "user"
    : "shelter";
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [moreFilters, setMoreFilters] = useState(false);
  const client = useQueryClient();
  useEffect(() => {
    setPage(1);
    setFilters({});
  }, [target]);
  const query = useQuery({
    queryKey: ["complaints", filters, page, admin, target],
    queryFn: () =>
      complaintApi.list({ ...filters, page, ...(admin ? { target } : {}) }),
    refetchInterval: 15000,
  });
  const shelters = useQuery({
    queryKey: ["complaint-shelter-filter"],
    queryFn: () => adminService.listShelters({ page_size: 100 }),
    enabled: admin,
  });
  const update = (key: string, value: string) => {
    setPage(1);
    setFilters((f) => ({ ...f, [key]: value }));
  };
  const title = admin
    ? target === "user"
      ? "User Reports"
      : "Shelter Reports"
    : "My Reports & Investigation Notices";
  return (
    <div className="complaint-page">
      <header className="complaint-page-header"><div><span className="complaint-eyebrow">{admin ? "TRUST & SAFETY" : "YOUR COMPLAINTS"}</span><h1>{title}</h1>
        <p>{admin ? `Review, investigate, and manage complaints submitted against ${target === "user" ? "users" : "animal shelters"}.` : "Track your reports, review investigation updates, and respond securely."}</p></div>
        <button type="button" disabled={query.isFetching} onClick={() => { void query.refetch(); void client.invalidateQueries({ queryKey: ["complaint-stats"] }); }}><RefreshCw size={16} />Refresh</button>
      </header>
      {admin && <ComplaintStatistics target={target} />}
      {admin && <AdministrativeAlerts key={target} resource={target === "user" ? "user_complaint" : "complaint"} />}
      <section className="complaint-management"><div className="complaint-management-heading"><h2>Complaint Management</h2><div className="complaint-actions"><button type="button" aria-expanded={moreFilters} onClick={() => setMoreFilters(!moreFilters)}><SlidersHorizontal size={16} />More Filters</button><button type="button" onClick={() => { setFilters({}); setPage(1); }}>Clear Filters</button></div></div>
      <div className="complaint-filters">
        <label>
          {target === "user" && admin ? "Search reference, user or shelter" : "Search reference or shelter"}
          <input
            value={filters.search || ""}
            onChange={(e) => update("search", e.target.value)}
          />
        </label>
        <label>
          Status
          <select
            value={filters.status || ""}
            onChange={(e) => update("status", e.target.value)}
          >
            <option value="">All statuses</option>
            {complaintStatuses.map((s) => (
              <option value={s} key={s}>
                {label(s)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Category
          <select
            value={filters.reason || ""}
            onChange={(e) => update("reason", e.target.value)}
          >
            <option value="">All categories</option>
            {complaintCategories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        {moreFilters && admin && (
          <>
            <label>
              Shelter
              <select
                value={filters.shelter || ""}
                onChange={(e) => update("shelter", e.target.value)}
              >
                <option value="">All shelters</option>
                {shelters.data?.results?.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Priority
              <select
                value={filters.priority || ""}
                onChange={(e) => update("priority", e.target.value)}
              >
                <option value="">All priorities</option>
                {["normal", "high", "urgent"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {moreFilters && <>
        <label>
          From
          <input
            type="date"
            value={filters.from || ""}
            onChange={(e) => update("from", e.target.value)}
          />
        </label>
        <label>
          To
          <input
            type="date"
            value={filters.to || ""}
            onChange={(e) => update("to", e.target.value)}
          />
        </label>
        </>}
        <label>
          Sort
          <select
            value={filters.ordering || "-created_at"}
            onChange={(e) => update("ordering", e.target.value)}
          >
            <option value="-created_at">Newest first</option>
            <option value="created_at">Oldest first</option>
            <option value="-updated_at">Recently updated</option>
            <option value="status">Status</option>
            <option value="priority">Priority</option>
          </select>
        </label>
      </div>
      {query.isLoading && <p role="status">Loading reports...</p>}
      {query.error && <p role="alert">{getApiErrorMessage(query.error)}</p>}
      {!query.isLoading && !query.error && !query.data?.count && (
        <div className="complaint-card">No reports match these filters.</div>
      )}
      <div className="complaint-list">
        {query.data?.results.map((r) => (
          <article className="complaint-row" key={r.id}>
            <div className="complaint-row-subject"><span className="complaint-reference-short" title={r.reference}>{r.reference.length > 20 ? `${r.reference.slice(0, 14)}...${r.reference.slice(-4)}` : r.reference}</span>
              <h2>{r.target === "user" ? r.reported_user_name || "User investigation" : r.shelter_name}</h2>
              {admin && <small>Reporter: {r.reporter_name}</small>}
              <details><summary>Full reference</summary><code>{r.reference}</code></details>
            </div>
            <div className="complaint-row-category"><span>{r.reason || "Private investigation notice"}</span><small>{label(r.source || "Private notice")}</small></div>
            <div className="complaint-row-dates"><span>{new Date(r.created_at).toLocaleDateString()}</span><small>Updated {new Date(r.updated_at).toLocaleDateString()}</small></div>
            <div className="complaint-row-status"><span className={`complaint-badge complaint-badge--${r.status}`}>{label(r.status)}</span><small className={`complaint-priority complaint-priority--${r.priority}`}>{label(r.priority)} priority</small></div>
            <Link className="complaint-button" to={`${location.pathname}/${r.id}`}><Eye size={16} />View Details</Link>
          </article>
        ))}
      </div>
      <div className="complaint-actions">
        <button
          disabled={!query.data?.previous}
          onClick={() => setPage((p) => p - 1)}
        >
          Previous
        </button>
        <span>
          Page {page} | {query.data?.count || 0} reports
        </span>
        <button
          disabled={!query.data?.next}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </button>
      </div>
      </section>
    </div>
  );
}
function EvidenceCard({ evidence }: { evidence: Evidence }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  if (evidence.message.content !== undefined)
    return (
      <blockquote className="complaint-card">
        <strong>Selected message from {evidence.message.sender_name}</strong>
        <p>{evidence.message.content}</p>
        <small>{evidence.message.created_at}</small>
      </blockquote>
    );
  return (
    <div className="complaint-card">
      <strong>{evidence.name}</strong>
      {evidence.original_download_url && (
        <button
          type="button"
          onClick={async () => {
            try {
              const blob = await complaintApi.blob(
                evidence.original_download_url!,
              );
              const objectUrl = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = objectUrl;
              link.download = evidence.name;
              link.click();
              window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
            } catch (e) {
              setError(getApiErrorMessage(e));
            }
          }}
        >
          Download original (preserved metadata)
        </button>
      )}
      {evidence.original_sha256 && (
        <details>
          <summary>Original evidence SHA-256</summary>
          <code>{evidence.original_sha256}</code>
        </details>
      )}
      <p>
        {Math.ceil(evidence.file_size / 1024)} KB | Secure normalized evidence
      </p>
      {url && evidence.mime_type.startsWith("image/") && (
        <img src={url} alt="Submitted complaint evidence" />
      )}
      {url ? (
        <a href={url} download={evidence.name}>
          Download evidence
        </a>
      ) : (
        <button
          disabled={loading}
          onClick={async () => {
            setLoading(true);
            try {
              setUrl(
                URL.createObjectURL(
                  await complaintApi.blob(evidence.download_url!),
                ),
              );
            } catch (e) {
              setError(getApiErrorMessage(e));
            } finally {
              setLoading(false);
            }
          }}
        >
          {loading ? "Loading..." : "View / download evidence"}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
export function ComplaintDetailPage() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const admin = user?.role === "platform_admin";
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["complaint", id],
    queryFn: () => complaintApi.get(id),
  });
  const r = query.data;
  const submissionKey = useRef(crypto.randomUUID());
  const [action, setAction] = useState(admin ? "status" : "respond");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("normal");
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const [success, setSuccess] = useState("");
  const base = admin
    ? r?.target === "user"
      ? "/admin/user-reports"
      : "/admin/shelter-reports"
    : user?.role === "shelter_admin"
      ? "/shelter/complaints"
      : "/complaints";
  const sensitive = [
    "suspend",
    "restore",
    "restrict_user",
    "restore_user",
    "warning",
    "share_summary",
    "withdraw",
    "status",
  ].includes(action);
  async function save() {
    if (busy) return;
    setBusy(true);
    setError("");
    setSuccess("");
    const data = new FormData();
    data.set("client_id", submissionKey.current);
    data.set("action", action);
    data.set("text", text);
    data.set("status", status);
    data.set("priority", priority);
    data.set("confirmed", "true");
    files.forEach((f) => data.append("evidence", f));
    try {
      const saved = await complaintApi.action(id, data);
      client.setQueryData(["complaint", id], saved);
      await client.invalidateQueries({ queryKey: ["complaints"] });
      await client.invalidateQueries({ queryKey: ["complaint-stats"] });
      setText("");
      setStatus("");
      setSuccess("Investigation update saved successfully.");
      setFiles([]);
      setConfirmation(false);
      submissionKey.current = crypto.randomUUID();
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="complaint-page">
      <Link to={base}>
        Back to{" "}
        {admin
          ? r?.target === "user"
            ? "User Reports"
            : "Shelter Reports"
          : "My Reports"}
      </Link>
      {query.isLoading && <p>Loading investigation...</p>}
      {query.error && <p role="alert">{getApiErrorMessage(query.error)}</p>}
      {r && (
        <>
          <header>
            <span className="complaint-eyebrow">PRIVATE INVESTIGATION</span><h1>{r.target === "user" ? "User Report" : "Shelter Report"}</h1><div className="complaint-reference"><code>{r.reference}</code></div>
            <span className="complaint-badge">{label(r.status)}</span>
            <p>
              {r.target === "user"
                ? r.reported_user_name || "Account investigation"
                : r.shelter_name}{" "}
              | {label(r.priority)} priority
            </p>
          </header>
          {r.historical && (
            <p className="complaint-notice">
              Historical report preserved from the existing reporting system.
              Missing information and accuracy confirmation have not been
              invented.
            </p>
          )}
          {r.withdrawn_at && (
            <p className="complaint-notice">
              Reporter withdrew on {new Date(r.withdrawn_at).toLocaleString()}.
              Investigation status: {label(r.status)}. Evidence is retained for
              legitimate review.
            </p>
          )}
          <div className="complaint-detail-grid">
          <section className="complaint-card">
            <h2>Report Overview</h2>
            <p>
              Submitted {new Date(r.created_at).toLocaleString()} | Updated{" "}
              {new Date(r.updated_at).toLocaleString()}
            </p>
            <p>
              {r.reason} {r.source && `| ${label(r.source)}`}
            </p>
            {r.incident_date && <p>Incident: {r.incident_date}</p>}
            <h3>Complaint Description</h3><p>{r.details}</p>
            {r.shared_summary && (
              <>
                <h3>Authorized investigation summary</h3>
                <p>{r.shared_summary}</p>
              </>
            )}
            {r.related_pet && <p>Animal: {r.related_pet}</p>}
            {r.related_inquiry && <p>Application: {r.related_inquiry}</p>}
          </section>
          {admin && (
            <>
              <section className="complaint-card">
                <h2>Reporter</h2>
                <p>{r.reporter_name}</p>
                <p>{r.reporter_email}</p>
              </section>
              <section className="complaint-card">
                <h2>{r.target === "user" ? "Reported User" : "Reported Shelter"}</h2>
                {r.target === "user" && <p>{r.reported_user_name}</p>}
                <p>
                  {r.shelter_name} | {r.shelter_status}
                </p>
                <p>{r.shelter_administrators?.join(", ")}</p>
                {r.shelter_id && <Link to={`/admin/shelters/${r.shelter_id}/edit`}>View Shelter Management</Link>}
                {r.shelter_id && (
                  <Link to={`/admin/messages?shelter=${r.shelter_id}`}>
                    Contact Shelter Administrator
                  </Link>
                )}
                <h3>Relevant complaint history</h3>
                <p>
                  Potential related or duplicate allegations:{" "}
                  {r.potential_duplicate_count || 0}. Review independently;
                  counts do not establish wrongdoing.
                </p>
                {r.related_complaints?.map((other) => (
                  <p key={other.id}>
                    <Link to={`${base}/${other.id}`}>
                      {other.reference} | {label(other.status)}
                    </Link>
                  </p>
                ))}
              </section>
            </>
          )}
          <section className="complaint-card">
            <h2>Supporting evidence</h2>
            <p>
              Only authorized evidence is shown. Access is audited. Images may
              be converted for safe viewing.
            </p>
            <div className="complaint-evidence-grid">
              {r.evidence?.map((e) => (
                <EvidenceCard key={e.id} evidence={e} />
              ))}
            </div>
            {!r.evidence?.length && <p>No evidence shared with you.</p>}
          </section>
          <section className="complaint-card">
            <h2>Investigation timeline</h2>
            <ol className="complaint-timeline">
              {!r.events?.some(e => e.action === "complaint_submitted") && <li>
                <strong>Submitted</strong>
                <small>{new Date(r.created_at).toLocaleString()}</small>
              </li>}
              {r.events?.map((e) => (
                <li key={e.id}>
                  <strong>
                    {label(e.action)} | {label(e.status)}
                  </strong>
                  <small>
                    {e.actor} | {new Date(e.created_at).toLocaleString()}
                    {admin ? ` | ${e.visibility}` : ""}
                  </small>
                  <p>{e.text}</p>
                </li>
              ))}
            </ol>
          </section>
          <form
            className="complaint-card complaint-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (sensitive) setConfirmation(true);
              else void save();
            }}
          >
            <h2>
              {admin ? "Investigation Status" : "Respond to investigation"}
            </h2>
            <p>Current status: <span className={`complaint-badge complaint-badge--${r.status}`}>{label(r.status)}</span></p>
            {success && <p role="status" className="complaint-notice">{success}</p>}
            <label>
              Investigation action
              <select
                value={action}
                onChange={(e) => {
                  setAction(e.target.value);
                  setConfirmation(false);
                }}
              >
                {admin ? (
                  <>
                    <option value="note">Private investigation note</option>
                    <option value="status">
                      Change investigation status / request information
                    </option>
                    <option value="priority">Set priority</option>
                    <option value="share_summary">
                      Share redacted summary / ask reported party to respond
                    </option>
                    <optgroup label="Moderation - requires confirmation">
                    <option value="warning">Issue formal warning</option>
                    {r.target === "shelter" ? (
                      <>
                        <option value="suspend">Suspend shelter</option>
                        <option value="restore">Restore shelter</option>
                      </>
                    ) : (
                      <>
                        <option value="restrict_user">
                          Restrict reported user account
                        </option>
                        <option value="restore_user">
                          Restore reported user account
                        </option>
                      </>
                    )}
                    </optgroup>
                  </>
                ) : (
                  <>
                    <option value="respond">
                      Submit response / additional evidence
                    </option>
                    {r.is_reporter &&
                      !r.withdrawn_at &&
                      !["resolved", "dismissed"].includes(r.status) && (
                        <option value="withdraw">Withdraw complaint</option>
                      )}
                  </>
                )}
              </select>
            </label>
            {action === "status" && (
              <label>
                New status
                <select
                  required
                  value={status}
                  onChange={(e) => { setStatus(e.target.value); setConfirmation(false); setSuccess(""); }}
                >
                  <option value="">Choose valid transition</option>
                  {r.allowed_transitions.map((s) => (
                    <option key={s} value={s}>
                      {label(s)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {action === "priority" && (
              <label>
                Priority
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  {["normal", "high", "urgent"].map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
            )}
            <label>
              {admin ? "Reason / investigation response" : "Your response"}
              <textarea
                required
                minLength={3}
                maxLength={5000}
                rows={5}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setConfirmation(false);
                }}
              />
            </label>
            <p className="complaint-notice">
              {action === "note"
                ? "Private: only the Platform Administrator can see this note."
                : [
                      "share_summary",
                      "warning",
                      "suspend",
                      "restore",
                      "restrict_user",
                      "restore_user",
                    ].includes(action)
                  ? "This text is shown to the reported party. Remove reporter identity, contact information, unrelated messages and confidential evidence."
                  : "Updates are visible only to the authorized investigation participants. Do not include unnecessary personal information."}
            </p>
            {action === "respond" && (
              <EvidenceInput files={files} onChange={setFiles} />
            )}
            <button type="submit" disabled={busy}>
              {busy ? "Saving..." : action === "status" ? "Update Status" : action === "note" ? "Save Private Note" : action === "respond" ? "Submit Response" : "Continue"}
            </button>
            {error && <p role="alert">{error}</p>}
            {confirmation && (
              <ConfirmComplaintAction
                title={action === "status" ? `Update status to ${label(status)}?` : `Confirm ${label(action)}`}
                text={text}
                busy={busy}
                onConfirm={() => void save()}
                onCancel={() => setConfirmation(false)}
              />
            )}
          </form>
          </div>
        </>
      )}
    </div>
  );
}
