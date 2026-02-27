export const MOCK_DOCS = [
  {
    doc_id: "doc1",
    title: "Remote Work Policy 2025",
    category: "HR",
    department: "Human Resources",
    tags: ["remote work", "hybrid", "WFH"],
    summary_short:
      "Employees may work remotely up to 3 days per week. International remote work allowed up to 60 days annually.",
    file_type: "pdf",
    version_number: 1,
    relevance_score: 0.94,
    match_type: "hybrid",
    matching_chunk:
      "Employees may work remotely from another country for up to 60 days with prior approval",
    created_at: new Date(Date.now() - 86400000).toISOString(),
    visibility: "public",
    status: "processed"
  },
  {
    doc_id: "doc2",
    title: "AWS Integration Guide v2",
    category: "Engineering",
    department: "Engineering",
    tags: ["AWS", "IAM", "S3", "API"],
    summary_short:
      "Guide for AWS integration including IAM roles, S3 configuration, and Lambda deployment.",
    file_type: "pdf",
    version_number: 2,
    relevance_score: 0.87,
    match_type: "semantic",
    matching_chunk: "Use OAuth2 client credentials with X-Client-Id header",
    created_at: new Date(Date.now() - 172800000).toISOString(),
    visibility: "public",
    status: "processed"
  },
  {
    doc_id: "doc3",
    title: "GDPR Compliance Checklist",
    category: "Legal",
    department: "Legal",
    tags: ["GDPR", "privacy", "EU", "compliance"],
    summary_short:
      "Covers GDPR requirements, data subject rights, retention schedules, and breach notification.",
    file_type: "docx",
    version_number: 3,
    relevance_score: 0.81,
    match_type: "keyword",
    matching_chunk:
      "EU customer data retention: 7 years financial, 3 years support logs",
    created_at: new Date(Date.now() - 259200000).toISOString(),
    visibility: "public",
    status: "processed"
  },
  {
    doc_id: "doc4",
    title: "Travel Reimbursement SOP",
    category: "Operations",
    department: "Operations",
    tags: ["travel", "reimbursement", "expenses"],
    summary_short:
      "Claim reimbursement for business travel including flights, local transport up to approved limits.",
    file_type: "pdf",
    version_number: 1,
    relevance_score: 0.76,
    match_type: "hybrid",
    matching_chunk:
      "Local transportation including Uber may be claimed up to $50 per day",
    created_at: new Date(Date.now() - 345600000).toISOString(),
    visibility: "public",
    status: "processed"
  },
  {
    doc_id: "doc5",
    title: "Payments API Reference v3",
    category: "Engineering",
    department: "Engineering",
    tags: ["API", "payments", "OAuth2", "authentication"],
    summary_short:
      "Full API reference for Payments Service with OAuth2 auth, endpoints, and webhooks.",
    file_type: "pdf",
    version_number: 3,
    relevance_score: 0.72,
    match_type: "semantic",
    matching_chunk:
      "Authentication requires OAuth2 bearer token in Authorization header",
    created_at: new Date(Date.now() - 432000000).toISOString(),
    visibility: "public",
    status: "processed"
  },
  {
    doc_id: "doc6",
    title: "Employee Code of Conduct",
    category: "HR",
    department: "Human Resources",
    tags: ["conduct", "ethics", "policy"],
    summary_short:
      "Sets expectations for professional behavior, ethics, and disciplinary procedures.",
    file_type: "pdf",
    version_number: 1,
    relevance_score: 0.68,
    match_type: "keyword",
    matching_chunk:
      "All employees must adhere to professional standards at all times",
    created_at: new Date(Date.now() - 518400000).toISOString(),
    visibility: "public",
    status: "processed"
  },
  {
    doc_id: "doc7",
    title: "Q4 2024 Financial Report",
    category: "Finance",
    department: "Finance",
    tags: ["revenue", "Q4", "budget", "forecast"],
    summary_short:
      "Q4 revenue $4.2M exceeding targets by 12%. Operating costs reduced 8%.",
    file_type: "pdf",
    version_number: 1,
    relevance_score: 0.65,
    match_type: "hybrid",
    matching_chunk: "Q4 revenue $4.2M, 12% above annual target",
    created_at: new Date(Date.now() - 604800000).toISOString(),
    visibility: "restricted",
    status: "processed"
  },
  {
    doc_id: "doc8",
    title: "Board Meeting Minutes Jan 2025",
    category: "Management",
    department: "Executive",
    tags: ["board", "strategy", "Q1"],
    summary_short:
      "January board covering 2025 strategic priorities and budget approvals.",
    file_type: "docx",
    version_number: 1,
    relevance_score: 0.61,
    match_type: "semantic",
    matching_chunk:
      "2025 strategic priorities approved with $12M budget allocation",
    created_at: new Date(Date.now() - 691200000).toISOString(),
    visibility: "restricted",
    status: "processed"
  }
];

export const MOCK_STATS = {
  total_docs: 8,
  searches_today: 24,
  processing: 1,
  summaries: 8
};

export const MOCK_ANALYTICS = {
  daily: [
    { date: "Mon", count: 12 },
    { date: "Tue", count: 18 },
    { date: "Wed", count: 15 },
    { date: "Thu", count: 24 },
    { date: "Fri", count: 20 },
    { date: "Sat", count: 8 },
    { date: "Sun", count: 6 }
  ],
  total_searches: 103,
  avg_latency: 187,
  zero_result_count: 4,
  modes: [
    { name: "Hybrid", value: 40, color: "#06b6d4" },
    { name: "Semantic", value: 35, color: "#6366f1" },
    { name: "Keyword", value: 25, color: "#f59e0b" }
  ],
  top_queries: [
    { query: "remote work policy", count: 18 },
    { query: "travel reimbursement", count: 14 },
    { query: "AWS IAM setup", count: 11 },
    { query: "GDPR compliance", count: 9 },
    { query: "API authentication", count: 8 },
    { query: "leave policy", count: 7 },
    { query: "code of conduct", count: 6 },
    { query: "Q4 financial", count: 5 }
  ],
  zero_queries: [
    { query: "parental leave", count: 5 },
    { query: "mental health benefits", count: 3 },
    { query: "stock options", count: 2 }
  ]
};
