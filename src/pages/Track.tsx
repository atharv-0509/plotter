import { useNavigate, useParams } from "react-router-dom";
import { useIssues } from "../store";
import { useAuth } from "../lib/auth";
import IssueCard from "../components/IssueCard";
import IssueDetail from "../components/IssueDetail";

export default function Track() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { issues, getIssue } = useIssues();
  const { reporterName } = useAuth();

  if (id) {
    const issue = getIssue(id);
    return (
      <div className="space-y-4">
        <button onClick={() => navigate("/track")} className="text-sm font-semibold text-brand-600">
          ← Back to my reports
        </button>
        {issue ? <IssueDetail issue={issue} /> : <p className="text-muted">Issue not found.</p>}
      </div>
    );
  }

  const mine = issues.filter((i) => i.reportedBy === reporterName);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold tracking-tight text-ink">My reports</h1>
        <p className="text-sm text-muted">{mine.length} reports · {mine.filter((i) => i.status === "Resolved").length} resolved</p>
      </div>
      <div className="stagger space-y-3">
        {mine.map((i) => (
          <IssueCard key={i.id} issue={i} onClick={() => navigate(`/track/${i.id}`)} />
        ))}
        {mine.length === 0 && (
          <div className="card text-center text-sm text-muted">No reports yet — file one from the Report tab.</div>
        )}
      </div>
    </div>
  );
}
