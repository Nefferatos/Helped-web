import { useState, useEffect } from "react";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
type Prior = { refCode: string; employer: { name: string }; agency?: { caseReferenceNumber?: string } };
export default function EmployerPicker({
  choose,
}: {
  choose: (
    details: Record<string, unknown>,
    ref: string,
    spouse: Record<string, unknown>,
    members: Record<string, unknown>[],
  ) => void;
}) {
  const [term, setTerm] = useState(""),
    [matches, setMatches] = useState<Prior[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setMatches([]);
    setError("");
    if (term.trim().length < 2) return;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          "/api/employers/list?pageSize=8&search=" + encodeURIComponent(term.trim()),
          { headers: getAgencyAdminAuthHeaders(), signal: controller.signal },
        );
        if (!response.ok) throw Error();
        const data = await response.json();
        if (controller.signal.aborted) return;
        setMatches(data.employers);
        if (!data.employers.length) setError("No matching employer.");
      } catch {
        if (!controller.signal.aborted) setError("Employer search unavailable.");
      }
    }, 300);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [term]);
  async function select(row: Prior) {
    setBusy(true);
    try {
      const res = await fetch("/api/employers/" + encodeURIComponent(row.refCode), {
        headers: getAgencyAdminAuthHeaders(),
        cache: "no-store",
      });
      if (!res.ok) throw Error();
      const source = (await res.json()).employer;
      if (!source?.employer?.name || String(source.refCode) !== row.refCode) throw Error();
      const members = Array.isArray(source.familyMembers)
        ? source.familyMembers.filter((item: unknown) => item && typeof item === "object")
        : [];
      choose(source.employer, row.refCode, source.spouse ?? {}, members);
      setTerm("");
    } catch {
      setError("Could not verify the previous employer record.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mb-4 rounded border bg-slate-50 p-3 text-sm">
      <label className="font-semibold">
        Reuse employer details
        <input
          disabled={busy}
          className="mt-1 block w-full rounded border p-2"
          value={term}
          placeholder="Search name or previous case"
          onChange={(e) => setTerm(e.target.value)}
        />
      </label>
      {error && <p role="status">{error}</p>}
      {matches.map((row) => (
        <button
          key={row.refCode}
          disabled={busy}
          type="button"
          className="block w-full border-b p-2 text-left hover:bg-white"
          onClick={() => select(row)}
        >
          {row.employer.name} · Case {row.agency?.caseReferenceNumber || row.refCode} · Ref {row.refCode}
        </button>
      ))}
    </div>
  );
}
