import type {
  AiSuggestionOut,
  AiSuggestionReviewCreate,
  AiSuggestionReviewResult,
  AlcoaGapCreate,
  AlcoaGapOut,
  AuditEntry,
  CapaCreate,
  CapaOut,
  CaseCreate,
  CaseOut,
  EvidenceCreate,
  EvidenceOut,
  Summary,
} from "./types";

let cases: CaseOut[] = [
  {
    id: 1,
    case_ref: "DI-2026-001",
    title: "Shared generic login observed on chromatography workstation",
    system: "Empower-CDS-Demo",
    signal_type: "user_access_anomaly",
    status: "investigating",
    opened_by: "qa.investigator",
    opened_at: "2026-11-10T10:00:00Z",
    closed_at: null,
  },
  {
    id: 2,
    case_ref: "DI-2026-002",
    title: "Missing audit-trail timestamp synchronization after server reboot",
    system: "LIMS-Archive-Demo",
    signal_type: "audit_finding",
    status: "open",
    opened_by: "di.lead",
    opened_at: "2026-11-15T14:30:00Z",
    closed_at: null,
  },
];

let gaps: AlcoaGapOut[] = [
  { id: 1, case_id: 1, attribute: "Attributable", gap_found: true, observation: "Two analysts shared operator account during shift handover.", assessed_by: "qa.investigator", assessed_at: "2026-11-11T09:15:00Z" },
  { id: 2, case_id: 1, attribute: "Contemporaneous", gap_found: false, observation: "Raw chromatographic run timestamps intact.", assessed_by: "qa.investigator", assessed_at: "2026-11-11T09:20:00Z" },
  { id: 3, case_id: 2, attribute: "Contemporaneous", gap_found: true, observation: "NTP drift of 4 minutes logged during reboot window.", assessed_by: "di.lead", assessed_at: "2026-11-16T11:00:00Z" },
];

let evidence: EvidenceOut[] = [
  { id: 1, case_id: 1, evidence_type: "access_log", description: "Exported workstation login history showing generic operator session.", recorded_by: "qa.investigator", recorded_at: "2026-11-11T10:05:00Z" },
  { id: 2, case_id: 2, evidence_type: "audit_trail_review", description: "System clock offset snapshot from NTP monitor.", recorded_by: "di.lead", recorded_at: "2026-11-16T11:30:00Z" },
];

let capas: CapaOut[] = [
  { id: 1, case_id: 1, capa_ref: "CAPA-DI-001", action_type: "preventive", description: "Disable shared workstation accounts and enforce named AD logins.", owner: "it.security", due_date: "2026-12-15", status: "open", created_at: "2026-11-12T08:45:00Z" },
];

let suggestions: AiSuggestionOut[] = [
  {
    id: 1,
    case_id: 1,
    model_name: "llama3.2:3b",
    model_provider: "ollama-synthetic-demo",
    prompt_version: "alcoa-v1",
    generated_at: "2026-11-11T09:00:00Z",
    summary: "Shared operator credentials impair Attribution and Audit Trail traceability; verify individual session logs.",
    disclaimer: "Advisory AI triage only — requires human QA verification.",
    suggestions: [
      { attribute: "Attributable", risk_level: "high", rationale: "Shared credentials prevent unambiguous identification of the individual performing actions.", recommended_check: "Cross-check badge entry logs against acquisition timestamps.", review_status: "accepted" },
      { attribute: "Accurate", risk_level: "medium", rationale: "Confirm no manual peak re-integrations occurred during the shared session.", recommended_check: "Inspect audit trail for reprocessing events.", review_status: "pending" },
    ],
  } as unknown as AiSuggestionOut,
];

let audit: AuditEntry[] = [
  { id: 1, case_id: 1, actor: "qa.investigator", action: "capa_created", detail: "CAPA-DI-001 opened", created_at: "2026-11-12T08:45:00Z" },
  { id: 2, case_id: 1, actor: "qa.investigator", action: "evidence_added", detail: "access_log attached", created_at: "2026-11-11T10:05:00Z" },
];

export const demoApi = {
  health: async () => ({ status: "ok", data_boundary: "Synthetic static GitHub Pages demo" }),
  summary: async (): Promise<Summary> => ({
    total_cases: cases.length,
    open_cases: cases.filter((c) => c.status !== "closed").length,
    closed_cases: cases.filter((c) => c.status === "closed").length,
    total_gaps_found: gaps.filter((g) => g.gap_found).length,
    total_capas: capas.length,
    open_capas: capas.filter((c) => c.status !== "closed").length,
    data_boundary: "Synthetic data only — static demo mode",
  }),
  listCases: async (status?: string) => (status ? cases.filter((c) => c.status === status) : [...cases]),
  getCase: async (id: number) => cases.find((c) => c.id === id) ?? cases[0],
  createCase: async (body: CaseCreate, actor: string): Promise<CaseOut> => {
    const id = cases.length + 1;
    const item: CaseOut = { id, case_ref: `DI-2026-00${id}`, status: "open", opened_at: new Date().toISOString(), closed_at: null, ...body };
    cases = [item, ...cases];
    audit = [{ id: audit.length + 1, case_id: id, actor, action: "case_created", detail: item.case_ref, created_at: item.opened_at }, ...audit];
    return item;
  },
  listGaps: async (caseId: number) => gaps.filter((g) => g.case_id === caseId),
  addGap: async (caseId: number, body: AlcoaGapCreate, actor: string): Promise<AlcoaGapOut> => {
    const item: AlcoaGapOut = { id: gaps.length + 1, case_id: caseId, attribute: body.attribute, gap_found: body.gap_found, observation: body.observation ?? null, assessed_by: body.assessed_by || actor, assessed_at: new Date().toISOString() };
    gaps = [...gaps, item];
    return item;
  },
  listEvidence: async (caseId: number) => evidence.filter((e) => e.case_id === caseId),
  addEvidence: async (caseId: number, body: EvidenceCreate, actor: string): Promise<EvidenceOut> => {
    const item: EvidenceOut = { id: evidence.length + 1, case_id: caseId, evidence_type: body.evidence_type, description: body.description, recorded_by: body.recorded_by || actor, recorded_at: new Date().toISOString() };
    evidence = [...evidence, item];
    return item;
  },
  listCapas: async (caseId: number) => capas.filter((c) => c.case_id === caseId),
  addCapa: async (caseId: number, body: CapaCreate, actor: string): Promise<CapaOut> => {
    const id = capas.length + 1;
    const item: CapaOut = { id, case_id: caseId, capa_ref: `CAPA-DI-00${id}`, action_type: body.action_type, description: body.description, owner: body.owner, due_date: body.due_date, status: "open", created_at: new Date().toISOString() };
    capas = [...capas, item];
    audit = [{ id: audit.length + 1, case_id: caseId, actor, action: "capa_created", detail: item.capa_ref, created_at: item.created_at }, ...audit];
    return item;
  },
  auditLog: async (caseId?: number) => (caseId ? audit.filter((a) => a.case_id === caseId) : [...audit]),
  generateAiSuggestions: async (caseId: number): Promise<AiSuggestionOut> => {
    const item = {
      id: suggestions.length + 1,
      case_id: caseId,
      model_name: "llama3.2:3b",
      model_provider: "ollama-synthetic-demo",
      prompt_version: "alcoa-v1",
      generated_at: new Date().toISOString(),
      summary: "Synthetic AI triage recommends verifying audit-trail completeness and operator attribution.",
      disclaimer: "Advisory only — human review required.",
      suggestions: [
        { attribute: "Complete", risk_level: "medium", rationale: "Ensure all supporting metadata attachments are linked.", recommended_check: "Review electronic record export completeness.", review_status: "pending" },
      ],
    } as unknown as AiSuggestionOut;
    suggestions = [item, ...suggestions];
    return item;
  },
  listAiSuggestions: async (caseId: number) => suggestions.filter((s) => s.case_id === caseId),
  reviewAiSuggestion: async (suggestionId: number, body: AiSuggestionReviewCreate, actor: string): Promise<AiSuggestionReviewResult> => ({
    suggestion_id: suggestionId,
    reviewed_by: actor,
    status: (body as unknown as { decision?: string }).decision ?? "accepted",
  } as unknown as AiSuggestionReviewResult),
};
